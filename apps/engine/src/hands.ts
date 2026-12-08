import { HAND_IDS, type Card, type HandId } from './types.ts'

/** Un détecteur renvoie les cartes qui « comptent » pour la main, ou null si la main n'est pas là. */
type HandDetector = (cards: Card[]) => Card[] | null

/** Cartes regroupées par rang : les groupes les plus gros d'abord, puis les plus hauts. */
function rankGroups(cards: Card[]): Card[][] {
  const groups = new Map<number, Card[]>()
  for (const card of cards) groups.set(card.rank, [...(groups.get(card.rank) ?? []), card])
  return [...groups.values()].sort((a, b) => b.length - a.length || b[0].rank - a[0].rank)
}

/** Paire, brelan, carré : au moins `count` cartes de même rang. */
function sameRank(count: number): HandDetector {
  return (cards) => {
    const [largest] = rankGroups(cards)
    return largest?.length >= count ? largest.slice(0, count) : null
  }
}

function isFlush(cards: Card[]): boolean {
  return cards.length === 5 && cards.every((card) => card.suit === cards[0].suit)
}

function isStraight(cards: Card[]): boolean {
  const ranks = [...new Set(cards.map((card) => card.rank))].sort((a, b) => a - b)
  if (cards.length !== 5 || ranks.length !== 5) return false
  // As bas : A-2-3-4-5
  return ranks[4] - ranks[0] === 4 || ranks.join(',') === '2,3,4,5,14'
}

const HAND_DETECTORS: Record<HandId, HandDetector> = {
  straight_flush: (cards) => (isFlush(cards) && isStraight(cards) ? cards : null),
  four: sameRank(4),
  full_house: (cards) => {
    const [three, pair] = rankGroups(cards)
    return three?.length === 3 && pair?.length >= 2 ? [...three, ...pair] : null
  },
  flush: (cards) => (isFlush(cards) ? cards : null),
  straight: (cards) => (isStraight(cards) ? cards : null),
  three: sameRank(3),
  two_pair: (cards) => {
    const [first, second] = rankGroups(cards)
    return first?.length >= 2 && second?.length >= 2
      ? [...first.slice(0, 2), ...second.slice(0, 2)]
      : null
  },
  pair: sameRank(2),
  high_card: (cards) => {
    const [highest] = cards.toSorted((a, b) => b.rank - a.rank)
    return highest ? [highest] : null
  },
}

/** Meilleure main reconnue, de la quinte flush à la carte haute. */
export function detectHand(cards: Card[]): { hand: HandId; scoring: Card[] } | null {
  for (const hand of HAND_IDS.toReversed()) {
    const scoring = HAND_DETECTORS[hand](cards)
    if (scoring) return { hand, scoring }
  }
  return null
}
