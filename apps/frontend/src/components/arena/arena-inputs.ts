import {scoreHand, type MatchState,type  PlayerId } from '@api-starter-kit/engine'
import { CROWD_THRESHOLDS } from './config'
import type { ArenaInputs } from './use-arena'
import { danceFor } from './dances'

export function crowdLevel(score: number): number {
  return CROWD_THRESHOLDS.filter((t) => score >= t).length
}

export function arenaInputs(match: MatchState, lastBy: PlayerId): ArenaInputs {

  const [p0, p1] = match.players
  const now = [p0.roundScores[match.round] ?? 0, p1.roundScores[match.round] ?? 0]
  const top = CROWD_THRESHOLDS[CROWD_THRESHOLDS.length - 1]
  const cards = match.players[lastBy].playedCards
  return {
    level: crowdLevel(Math.max(now[0], now[1])),
    auras: [Math.min(1, now[0] / top), Math.min(1, now[1] / top)],
    pulse: p0.roundScores.length + p1.roundScores.length,
    pulseBy: lastBy,
    dance: cards ? danceFor(scoreHand(cards).hand, cards) : null,
  }
}

