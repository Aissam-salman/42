import {
  ACTIVE_GAME_STATUSES,
  GAME_STATUS,
  type GameStatus,
  PLAYER_STATUS,
} from '../constants/game.ts'
import Game from '#models/game'
import GamesUser from '#models/games_user'
import { recordGameResultsInTrx } from '#services/user_stats_service'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { randomInt } from 'node:crypto'

export default class GameLifecycleService {
  //returns user active game status
  async getActiveGame(userId: number): Promise<Game | null> {
    return Game.query()
      .whereIn('status', ACTIVE_GAME_STATUSES)
      .whereHas('players', (playersQuery) => {
        playersQuery.where('user_id', userId).whereNot('player_status', PLAYER_STATUS.LEFT)
      })
      .preload('players', (playersQuery) => {
        playersQuery
          .whereNot('player_status', PLAYER_STATUS.LEFT)
          .preload('user')
          .orderByRaw('turn_order ASC NULLS LAST, id ASC')
      })
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .first()
  }

  async setPlayerReady(gameId: number, userId: number, ready: boolean): Promise<Game> {
    return db.transaction(async (trx) => {
      await trx.from('users').where('id', userId).forUpdate().first()

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.WAITING) {
        throw new Exception('You can only change ready status before game start', {
          status: 409,
          code: 'E_GAME_NOT_WAITING',
        })
      }

      const membership = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('user_id', userId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .first()

      if (!membership) {
        throw new Exception('You are not a member of this lobby', {
          status: 403,
          code: 'E_NOT_LOBBY_MEMBER',
        })
      }

      membership.playerStatus = ready ? PLAYER_STATUS.READY : PLAYER_STATUS.JOINED
      membership.disconnectedAt = null
      await membership.useTransaction(trx).save()

      await game.load('players', (playersQuery) => {
        playersQuery
          .whereNot('player_status', PLAYER_STATUS.LEFT)
          .preload('user')
          .orderBy('id', 'asc')
      })

      return game
    })
  }

  //start lobby as host / set all players to PLAYING state
  async startGame(gameId: number, requesterId: number): Promise<Game> {
    return db.transaction(async (trx) => {
      await trx.from('users').where('id', requesterId).forUpdate().first()

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.WAITING) {
        throw new Exception('Game has already started or ended', {
          status: 409,
          code: 'E_GAME_NOT_WAITING',
        })
      }

      if (game.hostId !== requesterId) {
        throw new Exception('Only lobby host can start the game', {
          status: 403,
          code: 'E_NOT_LOBBY_HOST',
        })
      }

      const activePlayers = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .orderBy('id', 'asc')

      if (activePlayers.length < game.minPlayers) {
        throw new Exception('Not enough players to start the game', {
          status: 409,
          code: 'E_NOT_ENOUGH_PLAYERS',
        })
      }

      const hasUnreadyPlayer = activePlayers.some(
        (player) => player.userId !== game.hostId && player.playerStatus !== PLAYER_STATUS.READY
      )

      if (hasUnreadyPlayer) {
        throw new Exception('All players must be ready before starting the game', {
          status: 409,
          code: 'E_PLAYERS_NOT_READY',
        })
      }

      const shuffledPlayers = this.shufflePlayers(activePlayers)

      for (const [index, player] of shuffledPlayers.entries()) {
        player.turnOrder = index + 1
        player.playerStatus = PLAYER_STATUS.PLAYING
        player.disconnectedAt = null
        await player.useTransaction(trx).save()
      }

      game.status = GAME_STATUS.IN_PROGRESS
      // engine seed: every client rebuilds the same cards from it
      game.seed = randomInt(0x7fffffff)
      game.startedAt = DateTime.now()
      game.currentTurnUserId = shuffledPlayers[0].userId
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()

      await this.loadActivePlayersOrdered(game)
      return game
    })
  }

  async advanceTurn(
    gameId: number,
    expectedStateVersion: number,
    expectedCurrentTurnUserId?: number
  ): Promise<Game> {
    return db.transaction(async (trx) => {
      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        throw new Exception('Game not in progress', {
          status: 409,
          code: 'E_GAME_NOT_IN_PROGRESS',
        })
      }

      if (game.stateVersion !== expectedStateVersion) {
        throw new Exception('Game state version conflict', {
          status: 409,
          code: 'E_STATE_VERSION_CONFLICT',
        })
      }

      if (
        expectedCurrentTurnUserId !== undefined &&
        game.currentTurnUserId !== expectedCurrentTurnUserId
      ) {
        throw new Exception('It is not this player turn', {
          status: 409,
          code: 'E_NOT_PLAYER_TURN',
        })
      }

      const eligiblePlayers = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('player_status', PLAYER_STATUS.PLAYING)
        .whereNotNull('turn_order')
        .orderBy('turn_order', 'asc')
        .orderBy('id', 'asc')

      if (eligiblePlayers.length === 0) {
        throw new Exception('No eligible players to take the next turn', {
          status: 409,
          code: 'E_NO_ELIGIBLE_PLAYERS',
        })
      }

      const currentIndex = eligiblePlayers.findIndex(
        (player) => player.userId === game.currentTurnUserId
      )
      const nextPlayer =
        currentIndex === -1
          ? eligiblePlayers[0]
          : eligiblePlayers[(currentIndex + 1) % eligiblePlayers.length]

      game.currentTurnUserId = nextPlayer.userId
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()

      await this.loadActivePlayersOrdered(game)
      return game
    })
  }

  async finishGame(
    gameId: number,
    winnerId: number | null,
    expectedStateVersion?: number
  ): Promise<Game> {
    return db.transaction(async (trx) => {
      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        throw new Exception('Game not in progress', {
          status: 409,
          code: 'E_GAME_NOT_IN_PROGRESS',
        })
      }

      if (expectedStateVersion !== undefined && game.stateVersion !== expectedStateVersion) {
        throw new Exception('Game state version conflict', {
          status: 409,
          code: 'E_STATE_VERSION_CONFLICT',
        })
      }

      if (winnerId !== null) {
        const winnerMembership = await GamesUser.query({ client: trx })
          .where('game_id', gameId)
          .where('user_id', winnerId)
          .first()

        if (!winnerMembership) {
          throw new Exception('Winner must be a participant of this game', {
            status: 400,
            code: 'E_INVALID_WINNER',
          })
        }
      }

      game.status = GAME_STATUS.FINISHED
      game.winnerId = winnerId
      game.currentTurnUserId = null
      game.finishedAt = DateTime.now()
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()
      await recordGameResultsInTrx(trx, game.id, winnerId)

      await this.loadActivePlayersOrdered(game)
      return game
    })
  }

  async cancelGame(gameId: number, expectedStateVersion?: number): Promise<Game> {
    return db.transaction(async (trx) => {
      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (!ACTIVE_GAME_STATUSES.includes(game.status as GameStatus)) {
        throw new Exception('Game already ended', {
          status: 409,
          code: 'E_GAME_ALREADY_ENDED',
        })
      }

      if (expectedStateVersion !== undefined && game.stateVersion !== expectedStateVersion) {
        throw new Exception('Game state version conflict', {
          status: 409,
          code: 'E_STATE_VERSION_CONFLICT',
        })
      }

      game.status = GAME_STATUS.CANCELLED
      game.currentTurnUserId = null
      game.finishedAt = DateTime.now()
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()

      await this.loadActivePlayersOrdered(game)
      return game
    })
  }

  private shufflePlayers(players: GamesUser[]): GamesUser[] {
    const shuffled = [...players]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(i + 1)
      const temp = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = temp
    }
    return shuffled
  }

  private async loadActivePlayersOrdered(game: Game): Promise<void> {
    await game.load('players', (playersQuery) => {
      playersQuery
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .preload('user')
        .orderByRaw('turn_order ASC NULLS LAST, id ASC')
    })
  }
}
