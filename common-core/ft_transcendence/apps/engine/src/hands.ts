import { HAND_IDS, type Card, type HandId } from './types.ts'

/** Un détecteur renvoie les cartes qui « comptent » pour la main, ou null si la main n'est pas là. */
type HandDetector = (cards: readonly Card[]) => readonly Card[] | null

/** Cartes regroupées par rang : les groupes les plus gros d'abord, puis les plus hauts. */
function rankGroups(cards: readonly Card[]): Card[][] {
  const groups = new Map<number, Card[]>()
  for (const card of cards) groups.set(card.rank, [...(groups.get(card.rank) ?? []), card])
  return [...groups.values()].sort((a, b) => b.length - a.length || b[0].rank - a[0].rank)
}

/** Motif de rangs : `rankPattern(3, 2)` = un groupe d'au moins 3, puis un autre d'au moins 2. */
function rankPattern(...sizes: number[]): HandDetector {
  return (cards) => {
    const groups = rankGroups(cards)
    if (sizes.some((size, i) => (groups[i]?.length ?? 0) < size)) return null
    return sizes.flatMap((size, i) => groups[i].slice(0, size))
  }
}

function isFlush(cards: readonly Card[]): boolean {
  return cards.length === 5 && cards.every((card) => card.suit === cards[0].suit)
}

function isStraight(cards: readonly Card[]): boolean {
  const ranks = [...new Set(cards.map((card) => card.rank))].sort((a, b) => a - b)
  if (cards.length !== 5 || ranks.length !== 5) return false
  // As bas : A-2-3-4-5
  return ranks[4] - ranks[0] === 4 || ranks.join(',') === '2,3,4,5,14'
}

/** Quinte flush du 10 à l'As : une main de score ordinaire, mais qui a sa propre danse. */
export function isRoyalFlush(cards: readonly Card[]): boolean {
  return isFlush(cards) && isStraight(cards) && cards.every((card) => card.rank >= 10)
}

const HAND_DETECTORS: Record<HandId, HandDetector> = {
  straight_flush: (cards) => (isFlush(cards) && isStraight(cards) ? cards : null),
  four: rankPattern(4),
  full_house: rankPattern(3, 2),
  flush: (cards) => (isFlush(cards) ? cards : null),
  straight: (cards) => (isStraight(cards) ? cards : null),
  three: rankPattern(3),
  two_pair: rankPattern(2, 2),
  pair: rankPattern(2),

  high_card: (cards) => {
    const [highest] = cards.toSorted((a, b) => b.rank - a.rank)
    return highest ? [highest] : null
  },
}

/** Meilleure main reconnue, de la quinte flush à la carte haute. */
export function detectHand(
  cards: readonly Card[]
): { hand: HandId; scoring: readonly Card[] } | null {
  for (const hand of HAND_IDS.toReversed()) {
    const scoring = HAND_DETECTORS[hand](cards)
    if (scoring) return { hand, scoring }
  }
  return null
}
