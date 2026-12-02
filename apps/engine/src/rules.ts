import type { HandId, Rank } from './types.ts'

// Règles du jeu, fixes : rien ne se règle pendant une partie. Que des nombres : les noms et
// couleurs affichés sont dans l'interface.

/** Points de base de chaque main, ajoutés aux points des cartes qui comptent. */
export const HAND_POINTS: Record<HandId, number> = {
  high_card: 0,
  pair: 10,
  two_pair: 20,
  three: 30,
  straight: 30,
  flush: 35,
  full_house: 40,
  four: 60,
  straight_flush: 100,
}

// prettier-ignore
export const RANK_POINTS: Record<Rank, number> = {
  2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10,
  11: 10, 12: 10, 13: 10, 14: 11,
}

export const GAME = {
  rounds: 5,
  /** Chrono de chaque joueur, par manche. */
  turnSeconds: 45,
  handSize: 8,
  /** Cartes sélectionnées au plus, pour poser comme pour défausser. */
  maxSelected: 5,
  /** Budget de défausses de chaque joueur pour tout le match. */
  maxDiscards: 10,
} as const
