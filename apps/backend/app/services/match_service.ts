import {
  GAME,
  getWinner,
  isMatchOver,
  isRoundOver,
  matchReducer,
  newMatch,
  roundShowMs,
  totalScore,
  type MatchState,
} from '@api-starter-kit/engine'
import type {
  ClientGameAction,
  FinishReason,
  GameResult,
  ServerGameAction,
  SyncState,
} from '@api-starter-kit/types/ws_type'
import { GAME_STATUS, PLAYER_STATUS, RECONNECTION_LIMITS } from '../constants/game.ts'
import Game from '#models/game'
import GamesUser from '#models/games_user'
import GameLifecycleService from '#services/game_lifecycle_service'
import ReconnectionService from '#services/reconnection_service'
import realtime from '#services/realtime'

/** Extra time after the round deadline for a client `timeout` to arrive before the server forces it. */
const ROUND_GRACE_MS = 2000

type ActionResult = { ok: true } | { ok: false; error: string }

/** A running match, kept in memory: the server is the referee, clients replay the same actions. */
interface LiveMatch {
  gameId: number
  seed: number
  /** User ids; the index is the engine PlayerId. */
  players: [number, number]
  state: MatchState
  actions: ServerGameAction[]
  roundEndsAt: number | null
  roundTimer?: NodeJS.Timeout
  nextRoundTimer?: NodeJS.Timeout
  /** Set once the end is being written, so no action slips in meanwhile. */
  finishing: boolean
}

const PLAYER_ACTIONS = new Set(['discard', 'play', 'timeout'])

class MatchService {
  private matches = new Map<number, LiveMatch>()
  /** Reconnection deadlines, keyed by `gameId:userId`. */
  private graceTimers = new Map<string, NodeJS.Timeout>()
  private lifecycle = new GameLifecycleService()
  private reconnection = new ReconnectionService()

  /** Called after POST /games/:id/start: players must be loaded, ordered by turnOrder. */
  async start(game: Game) {
    const players = game.players
      .map((player) => player.userId)
      .filter((userId): userId is number => userId !== null)
    if (game.seed === null || players.length !== 2) {
      // the engine plays 1 vs 1 only
      await this.lifecycle.cancelGame(game.id).catch(() => null)
      this.emitFinished(game.id, { winnerId: null, scores: {}, reason: 'cancelled' })
      return
    }
    const live: LiveMatch = {
      gameId: game.id,
      seed: game.seed,
      players: [players[0], players[1]],
      state: newMatch(game.seed),
      actions: [],
      roundEndsAt: null,
      finishing: false,
    }
    this.matches.set(game.id, live)
    this.startRoundTimer(live)
  }

  /** An action sent by a player: the server picks the PlayerId, never the client. */
  apply(gameId: number, userId: number, action: ClientGameAction): ActionResult {
    const live = this.matches.get(gameId)
    if (!live || live.finishing) return { ok: false, error: 'This game is not running' }

    const player = live.players.indexOf(userId)
    if (player !== 0 && player !== 1) {
      return { ok: false, error: 'You are not a player of this game' }
    }

    if (
      !action ||
      !PLAYER_ACTIONS.has(action.type) ||
      !Array.isArray(action.cardIds) ||
      action.cardIds.length > GAME.handSize ||
      !action.cardIds.every((id) => typeof id === 'string')
    ) {
      return { ok: false, error: 'Invalid action' }
    }

    const applied = this.commit(live, { type: action.type, player, cardIds: action.cardIds })
    return applied ? { ok: true } : { ok: false, error: 'Action refused' }
  }

  /** Everything a client needs to rebuild the match: replay `actions` on newMatch(seed). */
  async sync(gameId: number, userId: number): Promise<SyncState> {
    const live = this.matches.get(gameId)
    if (live) {
      if (!live.players.includes(userId)) {
        return { ok: false, error: 'You are not a player of this game' }
      }
      return {
        ok: true,
        seed: live.seed,
        players: live.players,
        actions: live.actions,
        version: live.actions.length,
        roundEndsAt: live.roundEndsAt,
      }
    }

    // No live state: the server restarted during the match. It cannot be rebuilt, so it is cancelled.
    const game = await Game.find(gameId)
    if (game?.status === GAME_STATUS.IN_PROGRESS) {
      const member = await GamesUser.query()
        .where('game_id', gameId)
        .where('user_id', userId)
        .first()
      if (member) {
        await this.lifecycle.cancelGame(gameId).catch(() => null)
        this.emitFinished(gameId, { winnerId: null, scores: {}, reason: 'cancelled' })
        return { ok: false, error: 'The game was interrupted by a server restart' }
      }
    }
    return { ok: false, error: 'This game is not running' }
  }

  /** The game ended outside the match (forfeit, disconnection): stop it and tell the room. */
  async endFromGame(game: Game, reason: FinishReason) {
    if (game.status === GAME_STATUS.IN_PROGRESS) return
    const live = this.matches.get(game.id)
    const scores = live ? this.scoresOf(live) : {}
    if (live) await this.saveScores(live, scores)
    this.stop(game.id)
    this.emitFinished(game.id, { winnerId: game.winnerId, scores, reason })
  }

  /** Last socket of a user closed: mark them disconnected and start the grace period. */
  async handleDisconnect(userId: number) {
    for (const live of [...this.matches.values()]) {
      if (!live.players.includes(userId) || live.finishing) continue
      const game = await this.reconnection.markDisconnected(live.gameId, userId).catch(() => null)
      if (!game) continue

      const graceMs = RECONNECTION_LIMITS.GRACE_PERIOD_SECONDS * 1000
      realtime
        .toGame(live.gameId)
        ?.emit('game:player-status', live.gameId, userId, 'disconnected', Date.now() + graceMs)

      const key = this.graceKey(live.gameId, userId)
      clearTimeout(this.graceTimers.get(key))
      this.graceTimers.set(
        key,
        // +1 s: the service compares with its own clock, make sure the grace is really over
        setTimeout(() => void this.expire(live.gameId, userId), graceMs + 1000)
      )
    }
    await this.handleLobbyDisconnect(userId)
  }

  /**
   * Last socket closed while in a waiting room: mark the player disconnected, then evict them
   * after a short grace, otherwise the lobby stays forever and quick games keep matching into it.
   */
  private async handleLobbyDisconnect(userId: number) {
    const membership = await this.waitingMembership(
      userId,
      PLAYER_STATUS.JOINED,
      PLAYER_STATUS.READY
    )
    const gameId = membership?.gameId
    if (!gameId) return
    const game = await this.reconnection.markDisconnected(gameId, userId).catch(() => null)
    if (!game) return
    realtime.toGame(gameId)?.emit('lobby:updated', gameId)

    const graceSeconds = RECONNECTION_LIMITS.LOBBY_GRACE_PERIOD_SECONDS
    const key = this.graceKey(gameId, userId)
    clearTimeout(this.graceTimers.get(key))
    this.graceTimers.set(
      key,
      setTimeout(() => void this.expireFromLobby(gameId, userId), (graceSeconds + 1) * 1000)
    )
  }

  private async expireFromLobby(gameId: number, userId: number) {
    this.graceTimers.delete(this.graceKey(gameId, userId))
    const result = await this.reconnection
      .expireDisconnectedPlayer(gameId, userId, RECONNECTION_LIMITS.LOBBY_GRACE_PERIOD_SECONDS)
      .catch(() => null)
    if (!result?.expired) return
    realtime.toGame(gameId)?.emit(result.deleted ? 'lobby:closed' : 'lobby:updated', gameId)
  }

  /** A socket of the user opened: give them back the waiting room they had left by a reload. */
  async handleLobbyReconnect(userId: number) {
    const membership = await this.waitingMembership(userId, PLAYER_STATUS.DISCONNECTED)
    const gameId = membership?.gameId
    if (!gameId) return
    const key = this.graceKey(gameId, userId)
    clearTimeout(this.graceTimers.get(key))
    this.graceTimers.delete(key)
    await this.reconnection
      .reconnect(gameId, userId, RECONNECTION_LIMITS.LOBBY_GRACE_PERIOD_SECONDS)
      .catch(() => null)
    realtime.toGame(gameId)?.emit('lobby:updated', gameId)
  }

  private waitingMembership(userId: number, ...statuses: string[]) {
    return GamesUser.query()
      .where('user_id', userId)
      .whereIn('player_status', statuses)
      .whereHas('game', (gameQuery) => {
        gameQuery.where('status', GAME_STATUS.WAITING)
      })
      .first()
  }

  /** The player is back (POST /games/:id/reconnect succeeded). */
  playerBack(gameId: number, userId: number) {
    const key = this.graceKey(gameId, userId)
    if (!this.graceTimers.has(key)) return
    clearTimeout(this.graceTimers.get(key))
    this.graceTimers.delete(key)
    realtime.toGame(gameId)?.emit('game:player-status', gameId, userId, 'back', null)
  }

  isGameStarted(gameId: number): boolean {
    return this.matches.has(gameId)
  }

  isGameFinished(gameId: number): boolean {
    return this.matches.get(gameId)?.finishing ?? false
  }

  // ---- internals ----

  /** Apply an action, log it and send it to the room. False if the engine refused it. */
  private commit(live: LiveMatch, action: ServerGameAction): boolean {
    const next = matchReducer(live.state, action)
    if (next === live.state) return false
    live.state = next

    const roundOver = action.type !== 'nextRound' && isRoundOver(next)
    if (roundOver) {
      clearTimeout(live.roundTimer)
      live.roundEndsAt = null
    }

    live.actions.push(action)
    realtime.toGame(live.gameId)?.emit('game:action', live.gameId, {
      action,
      version: live.actions.length,
      roundEndsAt: live.roundEndsAt,
    })

    if (roundOver) {
      // Pause on the round summary while both players dance in turn (see roundShowMs in the engine).
      const afterShow = isMatchOver(next)
        ? () => void this.finishByScore(live)
        : () => this.nextRound(live)
      live.nextRoundTimer = setTimeout(afterShow, roundShowMs(next))
    }
    return true
  }

  private nextRound(live: LiveMatch) {
    if (live.finishing) return
    live.roundEndsAt = Date.now() + GAME.turnSeconds * 1000
    this.commit(live, { type: 'nextRound' })
    this.startRoundTimer(live)
  }

  private startRoundTimer(live: LiveMatch) {
    if (live.roundEndsAt === null) live.roundEndsAt = Date.now() + GAME.turnSeconds * 1000
    clearTimeout(live.roundTimer)
    live.roundTimer = setTimeout(
      () => this.forceTimeouts(live),
      live.roundEndsAt - Date.now() + ROUND_GRACE_MS
    )
  }

  /** The round is over for whoever has not played: the server never sees the selection, so 0 points. */
  private forceTimeouts(live: LiveMatch) {
    if (live.finishing) return
    for (const player of [0, 1] as const) {
      if (live.state.players[player].playedCards === null) {
        this.commit(live, { type: 'timeout', player, cardIds: [] })
      }
    }
  }

  private async finishByScore(live: LiveMatch) {
    live.finishing = true
    const winner = getWinner(live.state)
    const winnerId = winner === null ? null : live.players[winner]
    const scores = this.scoresOf(live)
    await this.saveScores(live, scores)
    await this.lifecycle.finishGame(live.gameId, winnerId).catch(() => null)
    this.stop(live.gameId)
    this.emitFinished(live.gameId, { winnerId, scores, reason: 'score' })
  }

  private async expire(gameId: number, userId: number) {
    this.graceTimers.delete(this.graceKey(gameId, userId))
    const result = await this.reconnection
      .expireDisconnectedPlayer(gameId, userId)
      .catch(() => null)
    if (result?.expired && result.game) {
      await this.endFromGame(result.game, 'abandon')
    }
  }

  private scoresOf(live: LiveMatch): Record<number, number> {
    return {
      [live.players[0]]: totalScore(live.state.players[0]),
      [live.players[1]]: totalScore(live.state.players[1]),
    }
  }

  private async saveScores(live: LiveMatch, scores: Record<number, number>) {
    for (const userId of live.players) {
      await GamesUser.query()
        .where('game_id', live.gameId)
        .where('user_id', userId)
        .whereNot('player_status', PLAYER_STATUS.LEFT)
        .update({ score: scores[userId] })
        .catch(() => null)
    }
  }

  private stop(gameId: number) {
    const live = this.matches.get(gameId)
    if (live) {
      live.finishing = true
      clearTimeout(live.roundTimer)
      clearTimeout(live.nextRoundTimer)
      this.matches.delete(gameId)
    }
    for (const [key, timer] of this.graceTimers) {
      if (key.startsWith(`${gameId}:`)) {
        clearTimeout(timer)
        this.graceTimers.delete(key)
      }
    }
  }

  private emitFinished(gameId: number, result: GameResult) {
    realtime.toGame(gameId)?.emit('game:finished', gameId, result)
  }

  private graceKey(gameId: number, userId: number) {
    return `${gameId}:${userId}`
  }
}

export default new MatchService()
