import { PLAYER_RESULT } from '../constants/game.ts'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export type UserStats = {
  matches: number
  wins: number
  losses: number
  draws: number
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

export async function getUserStats(userId: number): Promise<UserStats> {
  const row = await db
    .from('games_users')
    .where('user_id', userId)
    .whereNotNull('result')
    .select(
      db.raw('COUNT(*)::int AS matches'),
      db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS wins', [PLAYER_RESULT.WIN]),
      db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS losses', [PLAYER_RESULT.LOSS]),
      db.raw('COUNT(*) FILTER (WHERE result = ?)::int AS draws', [PLAYER_RESULT.DRAW])
    )
    .first()

  return {
    matches: Number(row?.matches ?? 0),
    wins: Number(row?.wins ?? 0),
    losses: Number(row?.losses ?? 0),
    draws: Number(row?.draws ?? 0),
  }
}
