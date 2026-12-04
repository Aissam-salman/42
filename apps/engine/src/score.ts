import { detectHand } from './hands.ts'
import { HAND_POINTS, RANK_POINTS } from './rules.ts'
import type { Card, ScoreResult, ScoreStep } from './types.ts'

/**
 * Score d'une main : une simple somme.
 *   1. main reconnue → base = points de la main
 *   2. chaque carte qui compte, dans l'ordre de la main posée : + points de son rang (une étape par carte)
 *   3. score = base + points des cartes
 */
export function scoreHand(cards: Card[]): ScoreResult {
  const detected = detectHand(cards)
  if (!detected) return { hand: null, scoringIds: [], steps: [], base: 0, cardPoints: 0, score: 0 }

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
    scoringIds: [...scoringIds],
    steps,
    base,
    cardPoints: total - base,
    score: total,
  }
}
