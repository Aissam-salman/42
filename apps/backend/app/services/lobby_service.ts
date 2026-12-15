import {
  ACTIVE_GAME_STATUSES,
  GAME_STATUS,
  LOBBY_LIMITS,
  PLAYER_STATUS,
} from '../constants/game.ts'
import Game from '#models/game'
import GamesUser from '#models/games_user'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import realtime from '#services/realtime'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { randomBytes } from 'node:crypto'

/** The engine plays 1 vs 1 only: quick games are 2-player lobbies. */
const MATCHMAKING_PLAYERS = 2

/** Arbitrary key of the PostgreSQL advisory lock that serializes quick-game searches. */
const MATCHMAKING_LOCK_KEY = 4242

export interface CreateLobbyPayload {
  isPrivate?: boolean
  minPlayers?: number
  maxPlayers?: number
}

export interface LeaveLobbyResult {
  deleted: boolean
  newHostId: number | null
}

export interface MatchmakeResult {
  game: Game
  created: boolean
}

export default class LobbyService {
  async createLobby(userId: number, payload: CreateLobbyPayload = {}): Promise<Game> {
    return db.transaction(async (trx) => {
      await trx.from('users').where('id', userId).forUpdate().first()

      const existingMembership = await this.findActiveMembership(trx, userId)
      if (existingMembership) {
        throw new Exception('You are already in an active game', {
          status: 409,
          code: 'E_ALREADY_IN_ACTIVE_GAME',
        })
      }

      const game = await this.createLobbyInTrx(trx, userId, payload)
      await this.loadLobbyPlayers(game)
      return game
    })
  }

  async matchmake(userId: number): Promise<MatchmakeResult> {
    return db.transaction(async (trx) => {
      // One search at a time: two players clicking together must not each create their own lobby
      // (FOR UPDATE below locks nothing while no lobby exists yet). Released at commit/rollback.
      await trx.rawQuery('SELECT pg_advisory_xact_lock(?)', [MATCHMAKING_LOCK_KEY])
      await trx.from('users').where('id', userId).forUpdate().first()

      const existingMembership = await this.findActiveMembership(trx, userId)
      if (existingMembership) {
        const existingGame = existingMembership.game

        if (existingGame.status === GAME_STATUS.WAITING && !existingGame.isPrivate) {
          const lockedGame = await Game.query({ client: trx })
            .where('id', existingGame.id)
            .forUpdate()
            .first()

          if (lockedGame && lockedGame.status === GAME_STATUS.WAITING) {
            await this.addOrRejoinSlot(trx, lockedGame, userId)
            await this.loadLobbyPlayers(lockedGame)
            return { game: lockedGame, created: false }
          }

          if (lockedGame && lockedGame.status === GAME_STATUS.IN_PROGRESS) {
            throw new Exception('You are already in an active game', {
              status: 409,
              code: 'E_ALREADY_IN_ACTIVE_GAME',
            })
          }
        } else {
          throw new Exception('You are already in an active game', {
            status: 409,
            code: 'E_ALREADY_IN_ACTIVE_GAME',
          })
        }
      }

      const excludedGameIds: number[] = []
      let matchedGame: Game | null = null

      while (!matchedGame) {
        const query = Game.query({ client: trx })
          .where('status', GAME_STATUS.WAITING)
          .where('is_private', false)
          // the engine plays 1 vs 1 only
          .where('max_players', MATCHMAKING_PLAYERS)
          .whereRaw(
            '(SELECT COUNT(*) FROM games_users WHERE games_users.game_id = games.id AND games_users.player_status != ?) < games.max_players',
            [PLAYER_STATUS.LEFT]
          )
          .orderBy('created_at', 'asc')
          .orderBy('id', 'asc')
          .forUpdate()

        if (excludedGameIds.length > 0) {
          query.whereNotIn('id', excludedGameIds)
        }

        const candidate = await query.first()
        if (!candidate) {
          break
        }

        const activePlayersCount = await this.countActivePlayers(trx, candidate.id)
        if (
          candidate.status === GAME_STATUS.WAITING &&
          activePlayersCount < candidate.maxPlayers &&
          (await this.everyoneIsHere(trx, candidate.id))
        ) {
          matchedGame = candidate
        } else {
          excludedGameIds.push(candidate.id)
        }
      }

      if (matchedGame) {
        await this.addOrRejoinSlot(trx, matchedGame, userId)
        await this.loadLobbyPlayers(matchedGame)
        return { game: matchedGame, created: false }
      }

      const newGame = await this.createLobbyInTrx(trx, userId, {
        isPrivate: false,
        minPlayers: MATCHMAKING_PLAYERS,
        maxPlayers: MATCHMAKING_PLAYERS,
      })
      await this.loadLobbyPlayers(newGame)
      return { game: newGame, created: true }
    })
  }

  async joinByInviteCode(userId: number, inviteCode: string): Promise<Game> {
    const normalizedCode = inviteCode.trim().toUpperCase()

    return db.transaction(async (trx) => {
      await trx.from('users').where('id', userId).forUpdate().first()

      const game = await Game.query({ client: trx })
        .where('invite_code', normalizedCode)
        .forUpdate()
        .first()

      if (!game) {
        throw new Exception('Invalid invite code', {
          status: 404,
          code: 'E_INVITE_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.WAITING) {
        throw new Exception('This lobby is no longer accepting players', {
          status: 409,
          code: 'E_GAME_NOT_WAITING',
        })
      }

      if (game.inviteExpiresAt && game.inviteExpiresAt <= DateTime.now()) {
        throw new Exception('This invite code has expired', {
          status: 410,
          code: 'E_INVITE_EXPIRED',
        })
      }

      const existingOtherMembership = await this.findActiveMembership(trx, userId, game.id)
      if (existingOtherMembership) {
        throw new Exception('You are already in an active game', {
          status: 409,
          code: 'E_ALREADY_IN_ACTIVE_GAME',
        })
      }

      await this.addOrRejoinSlot(trx, game, userId)
      await this.loadLobbyPlayers(game)
      return game
    })
  }

  async listPublicLobbies(): Promise<Game[]> {
    return Game.query()
      .where('status', GAME_STATUS.WAITING)
      .where('is_private', false)
      .withCount('players', (playersQuery) => {
        playersQuery.whereNot('player_status', PLAYER_STATUS.LEFT).as('players_count')
      })
      .whereRaw(
        '(SELECT COUNT(*) FROM games_users WHERE games_users.game_id = games.id AND games_users.player_status != ?) < games.max_players',
        [PLAYER_STATUS.LEFT]
      )
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
  }

  async getLobby(gameId: number, requesterId: number): Promise<Game> {
    const game = await Game.query()
      .where('id', gameId)
      .preload('players', (playersQuery) => {
        playersQuery
          .whereNot('player_status', PLAYER_STATUS.LEFT)
          .preload('user')
          .orderBy('id', 'asc')
      })
      .first()

    if (!game) {
      throw new Exception('Game not found', {
        status: 404,
        code: 'E_GAME_NOT_FOUND',
      })
    }

    const isMember = game.players.some((player) => player.userId === requesterId)

    if (game.isPrivate && !isMember) {
      throw new Exception('You do not have access to this private game', {
        status: 403,
        code: 'E_PRIVATE_GAME_FORBIDDEN',
      })
    }
    return game
  }

  async leaveLobby(gameId: number, userId: number): Promise<LeaveLobbyResult> {
    return db.transaction(async (trx) => {
      await trx.from('users').where('id', userId).forUpdate().first()

      //avoid double leave miss
      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.WAITING) {
        throw new Exception('You can only leave a lobby before the game starts', {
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

      await membership.useTransaction(trx).delete()

      const nextHost = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .orderBy('id', 'asc')
        .first()

      if (!nextHost) {
        await game.useTransaction(trx).delete()
        return { deleted: true, newHostId: null }
      }

      if (game.hostId === userId) {
        game.hostId = nextHost.userId
        await game.useTransaction(trx).save()
      }

      return { deleted: false, newHostId: game.hostId }
    })
  }

  private async addOrRejoinSlot(
    trx: TransactionClientContract,
    game: Game,
    userId: number
  ): Promise<GamesUser> {
    if (game.status !== GAME_STATUS.WAITING) {
      throw new Exception('This lobby is no longer accepting players', {
        status: 409,
        code: 'E_GAME_NOT_WAITING',
      })
    }

    const existingSlot = await GamesUser.query({ client: trx })
      .where('game_id', game.id)
      .where('user_id', userId)
      .first()

    if (existingSlot && existingSlot.playerStatus !== PLAYER_STATUS.LEFT) {
      if (existingSlot.playerStatus === PLAYER_STATUS.DISCONNECTED) {
        existingSlot.playerStatus = PLAYER_STATUS.JOINED
        existingSlot.disconnectedAt = null
        await existingSlot.useTransaction(trx).save()
      }
      return existingSlot
    }

    const activePlayersCount = await this.countActivePlayers(trx, game.id)
    if (activePlayersCount >= game.maxPlayers) {
      throw new Exception('Lobby is full', {
        status: 409,
        code: 'E_LOBBY_FULL',
      })
    }

    if (existingSlot) {
      existingSlot.playerStatus = PLAYER_STATUS.JOINED
      existingSlot.disconnectedAt = null
      existingSlot.score = 0
      existingSlot.turnOrder = null
      await existingSlot.useTransaction(trx).save()
      return existingSlot
    }

    return GamesUser.create(
      {
        gameId: game.id,
        userId,
        score: 0,
        playerStatus: PLAYER_STATUS.JOINED,
      },
      { client: trx }
    )
  }

  private async createLobbyInTrx(
    trx: TransactionClientContract,
    userId: number,
    payload: CreateLobbyPayload = {}
  ): Promise<Game> {
    const isPrivate = payload.isPrivate ?? false
    const minPlayers = payload.minPlayers ?? LOBBY_LIMITS.MIN_PLAYERS
    const maxPlayers = payload.maxPlayers ?? LOBBY_LIMITS.MAX_PLAYERS

    const inviteCode = isPrivate ? this.generateInviteCode() : null
    const inviteExpiresAt = isPrivate
      ? DateTime.now().plus({ hours: LOBBY_LIMITS.INVITE_TTL_HOURS })
      : null

    const game = await Game.create(
      {
        status: GAME_STATUS.WAITING,
        hostId: userId,
        isPrivate,
        minPlayers,
        maxPlayers,
        inviteCode,
        inviteExpiresAt,
        stateVersion: 0,
      },
      { client: trx }
    )

    await this.addOrRejoinSlot(trx, game, userId)
    return game
  }

  private async findActiveMembership(
    trx: TransactionClientContract,
    userId: number,
    excludeGameId?: number
  ): Promise<GamesUser | null> {
    const query = GamesUser.query({ client: trx })
      .where('user_id', userId)
      .whereNot('player_status', PLAYER_STATUS.LEFT)
      .whereHas('game', (gameQuery) => {
        gameQuery.whereIn('status', ACTIVE_GAME_STATUSES)
      })
      .preload('game')

    if (excludeGameId !== undefined) {
      query.whereNot('game_id', excludeGameId)
    }

    return query.first()
  }

  /** A ghost lobby (tab closed, or left over from before a restart) must not catch a quick game. */
  private async everyoneIsHere(trx: TransactionClientContract, gameId: number): Promise<boolean> {
    const players = await GamesUser.query({ client: trx })
      .where('game_id', gameId)
      .whereNot('player_status', PLAYER_STATUS.LEFT)
    return players.every(
      (player) =>
        player.playerStatus !== PLAYER_STATUS.DISCONNECTED &&
        player.userId !== null &&
        realtime.isOnline(player.userId)
    )
  }

  private async countActivePlayers(
    trx: TransactionClientContract,
    gameId: number
  ): Promise<number> {
    const countResult = await trx
      .from('games_users')
      .where('game_id', gameId)
      .whereNot('player_status', PLAYER_STATUS.LEFT)
      .count('* as total')
      .first()

    return Number(countResult?.total ?? 0)
  }

  private async loadLobbyPlayers(game: Game): Promise<void> {
    await game.load('players', (playersQuery) => {
      playersQuery
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .preload('user')
        .orderBy('id', 'asc')
    })
  }

  private generateInviteCode(): string {
    return randomBytes(6).toString('hex').toUpperCase()
  }
}
