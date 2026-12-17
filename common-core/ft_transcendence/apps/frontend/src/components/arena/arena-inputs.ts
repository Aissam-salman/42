import { isRoundOver, roundShow, type MatchState } from '@api-starter-kit/engine'
import { CROWD_THRESHOLDS } from './config'
import type { ArenaInputs, ShowCue } from './use-arena'

export function crowdLevel(score: number): number {
  return CROWD_THRESHOLDS.filter((t) => score >= t).length
}

/**
 * Rien ne bouge à la pose : tout attend la fin de la manche. Alors chaque joueur, à son tour,
 * danse avec son aura, et le public monte au meilleur score révélé jusque-là.
 */
export function arenaInputs(match: MatchState): ArenaInputs {
  if (!isRoundOver(match)) return { showKey: 0, show: [] }
  const top = CROWD_THRESHOLDS[CROWD_THRESHOLDS.length - 1]
  let best = 0
  const show = roundShow(match).steps.map(({ player, dance, startMs }): ShowCue => {
    const score = match.players[player].roundScores[match.round] ?? 0
    best = Math.max(best, score)
    return { player, dance, startMs, aura: Math.min(1, score / top), level: crowdLevel(best) }
  })
  return { showKey: match.round + 1, show }
}
