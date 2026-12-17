import {
  ACTIVE_GAME_STATUSES,
  GAME_STATUS,
  type GameStatus,
  PLAYER_STATUS,
  RECONNECTION_LIMITS,
} from '../constants/game.ts'
import Game from '#models/game'
import GamesUser from '#models/games_user'
import { recordGameResultsInTrx } from '#services/user_stats_service'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'

export interface ExpirePlayerResult {
  expired: boolean
  deleted: boolean
  game: Game | null
}

type ReconnectTransactionResult = { status: 'reconnected'; game: Game } | { status: 'expired' }

export default class ReconnectionService {
  async markDisconnected(gameId: number, userId: number): Promise<Game> {
    return db.transaction(async (trx) => {
      await this.lockUserInTrx(trx, userId)

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (!ACTIVE_GAME_STATUSES.includes(game.status as GameStatus)) {
        throw new Exception('Game is no longer active', {
          status: 409,
          code: 'E_GAME_NOT_ACTIVE',
        })
      }

      const membership = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('user_id', userId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .first()

      if (!membership) {
        throw new Exception('You are not a member of this game', {
          status: 403,
          code: 'E_NOT_GAME_MEMBER',
        })
      }

      if (membership.playerStatus !== PLAYER_STATUS.DISCONNECTED) {
        membership.playerStatus = PLAYER_STATUS.DISCONNECTED
        membership.disconnectedAt = DateTime.now()
        await membership.useTransaction(trx).save()
      }

      await this.loadActivePlayersOrdered(game, trx)
      return game
    })
  }

  async reconnect(
    gameId: number,
    userId: number,
    gracePeriodSeconds: number = RECONNECTION_LIMITS.GRACE_PERIOD_SECONDS
  ): Promise<Game> {
    const result = await db.transaction<ReconnectTransactionResult>(async (trx) => {
      await this.lockUserInTrx(trx, userId)

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (!ACTIVE_GAME_STATUSES.includes(game.status as GameStatus)) {
        throw new Exception('Game is no longer active', {
          status: 409,
          code: 'E_GAME_NOT_ACTIVE',
        })
      }

      const membership = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('user_id', userId)
        .first()

      if (!membership) {
        throw new Exception('You are not a member of this game', {
          status: 403,
          code: 'E_NOT_GAME_MEMBER',
        })
      }

      if (membership.playerStatus === PLAYER_STATUS.LEFT) {
        throw new Exception('You already left this game', {
          status: 409,
          code: 'E_ALREADY_LEFT',
        })
      }

      const now = DateTime.now()

      if (membership.playerStatus === PLAYER_STATUS.DISCONNECTED) {
        if (this.isGraceExpired(membership.disconnectedAt, gracePeriodSeconds, now)) {
          if (game.status === GAME_STATUS.WAITING) {
            await this.evictWaitingPlayerInTrx(trx, game, membership)
          } else if (game.status === GAME_STATUS.IN_PROGRESS) {
            membership.playerStatus = PLAYER_STATUS.LEFT
            membership.disconnectedAt = null
            await membership.useTransaction(trx).save()
            await this.resolveInProgressExitInTrx(
              trx,
              game,
              membership,
              false,
              gracePeriodSeconds,
              now
            )
          }

          return { status: 'expired' }
        }

        membership.playerStatus =
          game.status === GAME_STATUS.WAITING ? PLAYER_STATUS.JOINED : PLAYER_STATUS.PLAYING
        membership.disconnectedAt = null
        await membership.useTransaction(trx).save()
      }

      if (game.status === GAME_STATUS.IN_PROGRESS) {
        const expiredPeers = await this.expireElapsedPeersInTrx(
          trx,
          game.id,
          gracePeriodSeconds,
          userId,
          now
        )

        const remainingPlayers = await GamesUser.query({ client: trx })
          .where('game_id', game.id)
          .whereNot('player_status', PLAYER_STATUS.LEFT)
          .orderByRaw('turn_order ASC NULLS LAST, id ASC')

        if (remainingPlayers.length === 1 && remainingPlayers[0].userId === userId) {
          game.status = GAME_STATUS.FINISHED
          game.winnerId = userId
          game.currentTurnUserId = null
          game.finishedAt = now
          game.stateVersion = game.stateVersion + 1
          await game.useTransaction(trx).save()
          await recordGameResultsInTrx(trx, game.id, userId)
        } else if (expiredPeers.length > 0 && remainingPlayers.length >= 2) {
          const currentTurnStillActive = remainingPlayers.some(
            (player) => player.userId === game.currentTurnUserId
          )

          if (!currentTurnStillActive) {
            const currentTurnOrder = await this.resolveTurnOrderInTrx(
              trx,
              game.id,
              game.currentTurnUserId,
              null,
              expiredPeers
            )
            const nextPlayer = this.pickNextTurnPlayer(remainingPlayers, currentTurnOrder)
            game.currentTurnUserId = nextPlayer.userId
          }

          game.stateVersion = game.stateVersion + 1
          await game.useTransaction(trx).save()
        }
      }

      await this.loadActivePlayersOrdered(game, trx)
      return { status: 'reconnected', game }
    })

    if (result.status === 'expired') {
      throw new Exception('Reconnect grace period has expired', {
        status: 410,
        code: 'E_RECONNECT_EXPIRED',
      })
    }

    return result.game
  }

  async forfeit(
    gameId: number,
    userId: number,
    gracePeriodSeconds: number = RECONNECTION_LIMITS.GRACE_PERIOD_SECONDS
  ): Promise<Game> {
    return db.transaction(async (trx) => {
      await this.lockUserInTrx(trx, userId)

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game) {
        throw new Exception('Game not found', {
          status: 404,
          code: 'E_GAME_NOT_FOUND',
        })
      }

      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        throw new Exception('Game is not in progress', {
          status: 409,
          code: 'E_GAME_NOT_IN_PROGRESS',
        })
      }

      const membership = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('user_id', userId)
        .first()

      if (!membership) {
        throw new Exception('You are not a member of this game', {
          status: 403,
          code: 'E_NOT_GAME_MEMBER',
        })
      }

      if (membership.playerStatus === PLAYER_STATUS.LEFT) {
        throw new Exception('You already left this game', {
          status: 409,
          code: 'E_ALREADY_LEFT',
        })
      }

      const now = DateTime.now()

      membership.playerStatus = PLAYER_STATUS.LEFT
      membership.disconnectedAt = null
      await membership.useTransaction(trx).save()

      await this.resolveInProgressExitInTrx(trx, game, membership, true, gracePeriodSeconds, now)

      await this.loadActivePlayersOrdered(game, trx)
      return game
    })
  }

  async expireDisconnectedPlayer(
    gameId: number,
    userId: number,
    gracePeriodSeconds: number = RECONNECTION_LIMITS.GRACE_PERIOD_SECONDS
  ): Promise<ExpirePlayerResult> {
    return db.transaction(async (trx) => {
      await this.lockUserInTrx(trx, userId)

      const game = await Game.query({ client: trx }).where('id', gameId).forUpdate().first()

      if (!game || !ACTIVE_GAME_STATUSES.includes(game.status as GameStatus)) {
        return { expired: false, deleted: false, game: game ?? null }
      }

      const membership = await GamesUser.query({ client: trx })
        .where('game_id', gameId)
        .where('user_id', userId)
        .first()

      const now = DateTime.now()

      if (
        !membership ||
        membership.playerStatus !== PLAYER_STATUS.DISCONNECTED ||
        !this.isGraceExpired(membership.disconnectedAt, gracePeriodSeconds, now)
      ) {
        await this.loadActivePlayersOrdered(game, trx)
        return { expired: false, deleted: false, game }
      }

      if (game.status === GAME_STATUS.WAITING) {
        const { deleted } = await this.evictWaitingPlayerInTrx(trx, game, membership)
        if (deleted) {
          return { expired: true, deleted: true, game: null }
        }

        await this.loadActivePlayersOrdered(game, trx)
        return { expired: true, deleted: false, game }
      }

      membership.playerStatus = PLAYER_STATUS.LEFT
      membership.disconnectedAt = null
      await membership.useTransaction(trx).save()

      await this.resolveInProgressExitInTrx(trx, game, membership, false, gracePeriodSeconds, now)

      await this.loadActivePlayersOrdered(game, trx)
      return { expired: true, deleted: false, game }
    })
  }

  private async lockUserInTrx(trx: TransactionClientContract, userId: number): Promise<void> {
    await trx.rawQuery('SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE', [userId])
  }

  private async evictWaitingPlayerInTrx(
    trx: TransactionClientContract,
    game: Game,
    membership: GamesUser
  ): Promise<{ deleted: boolean }> {
    await membership.useTransaction(trx).delete()

    const nextHost = await GamesUser.query({ client: trx })
      .where('game_id', game.id)
      .whereNot('player_status', PLAYER_STATUS.LEFT)
      .orderBy('id', 'asc')
      .first()

    if (!nextHost) {
      await game.useTransaction(trx).delete()
      return { deleted: true }
    }

    if (game.hostId === membership.userId) {
      game.hostId = nextHost.userId
      await game.useTransaction(trx).save()
    }

    return { deleted: false }
  }

  private async resolveInProgressExitInTrx(
    trx: TransactionClientContract,
    game: Game,
    exitedMembership: GamesUser,
    isForfeit: boolean,
    gracePeriodSeconds: number,
    now: DateTime
  ): Promise<void> {
    const expiredPeers = await this.expireElapsedPeersInTrx(
      trx,
      game.id,
      gracePeriodSeconds,
      exitedMembership.userId ?? undefined,
      now
    )

    const remainingPlayers = await GamesUser.query({ client: trx })
      .where('game_id', game.id)
      .whereNot('player_status', PLAYER_STATUS.LEFT)
      .orderByRaw('turn_order ASC NULLS LAST, id ASC')

    if (remainingPlayers.length === 0) {
      game.status = GAME_STATUS.CANCELLED
      game.winnerId = null
      game.currentTurnUserId = null
      game.finishedAt = now
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()
      return
    }

    if (remainingPlayers.length === 1) {
      const sole = remainingPlayers[0]

      if (sole.playerStatus === PLAYER_STATUS.PLAYING || isForfeit) {
        game.status = GAME_STATUS.FINISHED
        game.winnerId = sole.userId
        game.currentTurnUserId = null
        game.finishedAt = now
        game.stateVersion = game.stateVersion + 1
        await game.useTransaction(trx).save()
        await recordGameResultsInTrx(trx, game.id, sole.userId)
        return
      }

      if (game.currentTurnUserId !== sole.userId) {
        game.currentTurnUserId = sole.userId
      }
      game.stateVersion = game.stateVersion + 1
      await game.useTransaction(trx).save()
      return
    }

    const currentTurnStillActive = remainingPlayers.some(
      (player) => player.userId === game.currentTurnUserId
    )

    if (game.currentTurnUserId === exitedMembership.userId || !currentTurnStillActive) {
      const currentTurnOrder = await this.resolveTurnOrderInTrx(
        trx,
        game.id,
        game.currentTurnUserId,
        exitedMembership,
        expiredPeers
      )
      const nextPlayer = this.pickNextTurnPlayer(remainingPlayers, currentTurnOrder)
      game.currentTurnUserId = nextPlayer.userId
    }

    game.stateVersion = game.stateVersion + 1
    await game.useTransaction(trx).save()
  }

  private async expireElapsedPeersInTrx(
    trx: TransactionClientContract,
    gameId: number,
    gracePeriodSeconds: number,
    excludeUserId: number | undefined,
    now: DateTime
  ): Promise<GamesUser[]> {
    const query = GamesUser.query({ client: trx })
      .where('game_id', gameId)
      .where('player_status', PLAYER_STATUS.DISCONNECTED)
      .whereNotNull('disconnected_at')

    if (excludeUserId !== undefined) {
      query.whereNot('user_id', excludeUserId)
    }

    const disconnectedPeers = await query
    const expiredPeers: GamesUser[] = []

    for (const peer of disconnectedPeers) {
      if (this.isGraceExpired(peer.disconnectedAt, gracePeriodSeconds, now)) {
        peer.playerStatus = PLAYER_STATUS.LEFT
        peer.disconnectedAt = null
        await peer.useTransaction(trx).save()
        expiredPeers.push(peer)
      }
    }

    return expiredPeers
  }

  private async resolveTurnOrderInTrx(
    trx: TransactionClientContract,
    gameId: number,
    currentTurnUserId: number | null,
    exitedMembership: GamesUser | null,
    expiredPeers: GamesUser[]
  ): Promise<number | null> {
    if (currentTurnUserId === null) {
      return null
    }

    if (exitedMembership && exitedMembership.userId === currentTurnUserId) {
      return exitedMembership.turnOrder
    }

    const expiredMatch = expiredPeers.find((peer) => peer.userId === currentTurnUserId)
    if (expiredMatch) {
      return expiredMatch.turnOrder
    }

    const row = await GamesUser.query({ client: trx })
      .where('game_id', gameId)
      .where('user_id', currentTurnUserId)
      .first()

    return row?.turnOrder ?? null
  }

  private pickNextTurnPlayer(
    remainingPlayers: GamesUser[],
    currentTurnOrder: number | null
  ): GamesUser {
    const playingPlayers = remainingPlayers.filter(
      (player) => player.playerStatus === PLAYER_STATUS.PLAYING
    )
    const candidates = playingPlayers.length > 0 ? playingPlayers : remainingPlayers

    if (currentTurnOrder !== null) {
      const nextInOrder = candidates.find(
        (player) => player.turnOrder !== null && player.turnOrder > currentTurnOrder
      )
      if (nextInOrder) {
        return nextInOrder
      }
    }

    return candidates[0]
  }

  private isGraceExpired(
    disconnectedAt: DateTime | null,
    gracePeriodSeconds: number,
    now: DateTime
  ): boolean {
    return disconnectedAt !== null && disconnectedAt.plus({ seconds: gracePeriodSeconds }) <= now
  }

  private async loadActivePlayersOrdered(
    game: Game,
    trx: TransactionClientContract
  ): Promise<void> {
    game.useTransaction(trx)
    await game.load('players', (playersQuery) => {
      playersQuery
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .preload('user')
        .orderByRaw('turn_order ASC NULLS LAST, id ASC')
    })
  }
}
