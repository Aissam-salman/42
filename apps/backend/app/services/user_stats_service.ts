import { PLAYER_RESULT, type PlayerResult } from '../constants/game.ts'
import { DEFAULT_AVATAR_URL } from '#services/avatar_storage'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

const MATCH_HISTORY_LIMIT = 3

export type MatchOpponent = {
  id: number
  nickname: string
  initials: string
  avatarUrl: string
}

export type MatchHistoryEntry = {
  gameId: number
  startedAt: string | null
  finishedAt: string | null
  result: PlayerResult
  opponent: MatchOpponent | null
}

export type UserStats = {
  matches: number
  wins: number
  losses: number
  draws: number
  history: MatchHistoryEntry[]
}

export async function recordGameResultsInTrx(
  trx: TransactionClientContract,
  gameId: number,
  winnerId: number | null
): Promise<void> {
  if (winnerId === null) {
    await trx.from('games_users').where('game_id', gameId).update({ result: PLAYER_RESULT.DRAW })
    return
  }

  await trx.rawQuery(
    'UPDATE games_users SET result = CASE WHEN user_id = ? THEN ? ELSE ? END WHERE game_id = ?',
    [winnerId, PLAYER_RESULT.WIN, PLAYER_RESULT.LOSS, gameId]
  )
}

function toIsoString(value: Date | string | null | undefined): string | null {
  if (!value) return null
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

export async function getUserStats(userId: number): Promise<UserStats> {
  const [countsRow, recentMatches] = await Promise.all([
    db
      .from('games_users')
      .where('user_id', userId)
      .whereNotNull('result')
      .select(
        db.raw('COUNT(*)::int AS matches'),
        db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS wins', [PLAYER_RESULT.WIN]),
        db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS losses', [PLAYER_RESULT.LOSS]),
        db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS draws', [PLAYER_RESULT.DRAW])
      )
      .first(),
    db
      .from('games_users')
      .innerJoin('games', 'games.id', 'games_users.game_id')
      .where('games_users.user_id', userId)
      .whereNotNull('games_users.result')
      .orderByRaw('games.finished_at DESC NULLS LAST, games.id DESC')
      .limit(MATCH_HISTORY_LIMIT)
      .select(
        'games.id as gameId',
        'games.started_at as startedAt',
        'games.finished_at as finishedAt',
        'games_users.result as result'
      ),
  ])

  const opponentsByGameId = new Map<number, MatchOpponent>()
  if (recentMatches.length > 0) {
    const gameIds = recentMatches.map((match) => Number(match.gameId))
    const opponentRows = await db
      .from('games_users')
      .innerJoin('users', 'users.id', 'games_users.user_id')
      .whereIn('games_users.game_id', gameIds)
      .whereNot('games_users.user_id', userId)
      .orderBy('games_users.id', 'asc')
      .select(
        'games_users.game_id as gameId',
        'users.id as id',
        'users.nickname as nickname',
        'users.email as email',
        'users.avatar_url as avatarUrl'
      )

    for (const opp of opponentRows) {
      const gameId = Number(opp.gameId)
      if (!opponentsByGameId.has(gameId)) {
        const label: string = opp.nickname || opp.email || ''
        opponentsByGameId.set(gameId, {
          id: Number(opp.id),
          nickname: opp.nickname,
          initials: label.substring(0, 2).toUpperCase(),
          avatarUrl: opp.avatarUrl ?? DEFAULT_AVATAR_URL,
        })
      }
    }
  }

  const history: MatchHistoryEntry[] = recentMatches.map((match) => {
    const gameId = Number(match.gameId)
    return {
      gameId,
      startedAt: toIsoString(match.startedAt),
      finishedAt: toIsoString(match.finishedAt),
      result: match.result as PlayerResult,
      opponent: opponentsByGameId.get(gameId) ?? null,
    }
  })

  return {
    matches: Number(countsRow?.matches ?? 0),
    wins: Number(countsRow?.wins ?? 0),
    losses: Number(countsRow?.losses ?? 0),
    draws: Number(countsRow?.draws ?? 0),
    history,
  }
}
