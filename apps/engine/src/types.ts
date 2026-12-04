// Types du moteur. Aucun import React ici : ce dossier doit pouvoir partir tel quel côté serveur.

export type SuitId = 'coeur' | 'carreau' | 'pique' | 'trefle'
export const SUIT_IDS: readonly SuitId[] = ['coeur', 'carreau', 'pique', 'trefle']

/** 2..10, 11 = Valet, 12 = Dame, 13 = Roi, 14 = As */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14
export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]

export interface Card {
  id: string
  suit: SuitId
  rank: Rank
}

/** Du plus faible au plus fort : l'ordre sert à choisir la meilleure main reconnue. */
// prettier-ignore
export const HAND_IDS = [
  'high_card', 'pair', 'two_pair', 'three', 'straight', 'flush', 'full_house', 'four', 'straight_flush',
] as const
export type HandId = (typeof HAND_IDS)[number]

/** Une carte qui compte : les points qu'elle ajoute, et le total après elle. */
export interface ScoreStep {
  card: Card
  points: number
  total: number
}

export interface ScoreResult {
  hand: HandId | null
  /** Les cartes qui comptent, dans l'ordre de la main posée. */
  steps: ScoreStep[]
  /** Points de base de la main reconnue. */
  base: number
  /** Points des cartes qui comptent, selon leur rang. */
  cardPoints: number
  /** score = base + cardPoints. Pas de multiplicateur. */
  score: number
}
