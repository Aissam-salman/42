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
import { DateTime } from 'luxon'
import { randomBytes } from 'node:crypto'

export interface CreateLobbyPayload {
  isPrivate?: boolean
  minPlayers?: number
  maxPlayers?: number
}

export interface LeaveLobbyResult {
  deleted: boolean
  newHostId: number | null
}

export default class LobbyService {
  async createLobby(userId: number, payload: CreateLobbyPayload = {}): Promise<Game> {
    const isPrivate = payload.isPrivate ?? false
    const minPlayers = payload.minPlayers ?? LOBBY_LIMITS.MIN_PLAYERS
    const maxPlayers = payload.maxPlayers ?? LOBBY_LIMITS.MAX_PLAYERS

    return db.transaction(async (trx) => {
      await trx.from('users').where('id', userId).forUpdate().first()

      //rejct if already in a game
      const existingMembership = await GamesUser.query({ client: trx })
        .where('user_id', userId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .whereHas('game', (gameQuery) => {
          gameQuery.whereIn('status', ACTIVE_GAME_STATUSES)
        })
        .first()

      if (existingMembership) {
        throw new Exception('You are already in an active game', {
          status: 409,
          code: 'E_ALREADY_IN_ACTIVE_GAME',
        })
      }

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

      await GamesUser.create(
        {
          gameId: game.id,
          userId,
          score: 0,
          playerStatus: PLAYER_STATUS.JOINED,
        },
        { client: trx }
      )

      await game.load('players', (playersQuery) => {
        playersQuery.preload('user').orderBy('id', 'asc')
      })

      return game
    })
  }

  private generateInviteCode(): string {
    return randomBytes(6).toString('hex').toUpperCase()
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
}
