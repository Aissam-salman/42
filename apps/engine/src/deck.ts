import { RANKS, SUIT_IDS, type Card, type SortBy } from './types.ts'

/** Générateur pseudo-aléatoire déterministe (mulberry32) : même seed → même donne. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createDeck(): Card[] {
  return SUIT_IDS.flatMap((suit) => RANKS.map((rank) => ({ id: `${suit}-${rank}`, suit, rank })))
}

/** Mélange de Fisher-Yates, sans modifier le tableau reçu. */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const shuffled = items.slice()
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/** Main triée par rang (du plus fort au plus faible) ou par famille, l'autre critère départageant. */
export function sortHand(hand: readonly Card[], by: SortBy): Card[] {
  const byRank = (a: Card, b: Card) => b.rank - a.rank
  const bySuit = (a: Card, b: Card) => SUIT_IDS.indexOf(a.suit) - SUIT_IDS.indexOf(b.suit)
  const [first, then] = by === 'rank' ? [byRank, bySuit] : [bySuit, byRank]
  return hand.toSorted((a, b) => first(a, b) || then(a, b))
}
