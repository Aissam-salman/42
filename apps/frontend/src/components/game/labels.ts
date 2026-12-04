import type { Card, HandId, Rank, SuitId } from '@api-starter-kit/engine'

// Tout ce qui s'affiche sur une carte ou une main. Le moteur ne manipule que des ids et des nombres.

// prettier-ignore
export const RANK_LABEL: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'V', 12: 'D', 13: 'R', 14: 'A',
}

// prettier-ignore
const RANK_NAME: Record<Rank, string> = {
  2: 'Deux', 3: 'Trois', 4: 'Quatre', 5: 'Cinq', 6: 'Six', 7: 'Sept', 8: 'Huit', 9: 'Neuf', 10: 'Dix',
  11: 'Valet', 12: 'Dame', 13: 'Roi', 14: 'As',
}

export const SUITS: Record<SuitId, { name: string; symbol: string; color: string }> = {
  coeur: { name: 'Cœur', symbol: '♥', color: '#E2264D' },
  carreau: { name: 'Carreau', symbol: '♦', color: '#FFD23F' },
  pique: { name: 'Pique', symbol: '♠', color: '#1B8FD6' },
  trefle: { name: 'Trèfle', symbol: '♣', color: '#FFFFFF' },
}

export const HAND_LABELS: Record<HandId, string> = {
  high_card: 'Carte haute',
  pair: 'Paire',
  two_pair: 'Double paire',
  three: 'Brelan',
  straight: 'Suite',
  flush: 'Couleur',
  full_house: 'Full',
  four: 'Carré',
  straight_flush: 'Quinte flush',
}

/** « A♥ ». */
export const shortCardName = (card: Card) => `${RANK_LABEL[card.rank]}${SUITS[card.suit].symbol}`

/** « Dame de Cœur ». */
export const fullCardName = (card: Card) => `${RANK_NAME[card.rank]} de ${SUITS[card.suit].name}`
