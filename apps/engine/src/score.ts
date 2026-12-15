import { detectHand } from './hands.ts'
import { HAND_POINTS, RANK_POINTS } from './rules.ts'
import type { Card, ScoreResult, ScoreStep } from './types.ts'

export function scoreHand(cards: readonly Card[]): ScoreResult {
  const detected = detectHand(cards)
  if (!detected) return { hand: null, steps: [], base: 0, cardPoints: 0, score: 0 }

  const base = HAND_POINTS[detected.hand]
  let total = base
  const steps: ScoreStep[] = []
  const scoringIds = new Set(detected.scoring.map((card) => card.id))
  for (const card of cards.filter((card) => scoringIds.has(card.id))) {
    total += RANK_POINTS[card.rank]
    steps.push({ card, points: RANK_POINTS[card.rank], total })
  }
  return {
    hand: detected.hand,
    steps,
    base,
    cardPoints: total - base,
    score: total,
  }
}
