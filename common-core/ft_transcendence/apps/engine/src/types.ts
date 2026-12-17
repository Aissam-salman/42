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

/** Tri de la main choisi par le joueur. */
export type SortBy = 'rank' | 'suit'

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

// ─── Match à 2 joueurs (utilisés par match.ts) ───

export type PlayerId = 0 | 1
export const PLAYER_IDS: readonly PlayerId[] = [0, 1]

export interface PlayerState {
  /** Gardée d'une manche à l'autre : les cartes posées en sortent, la pioche la complète. */
  hand: Card[]
  /** Le reste du paquet du joueur, tiré par le dessus. */
  drawPile: Card[]
  selectedIds: string[]
  /** Cumulé sur tout le match. */
  discardsUsed: number
  /** Cartes posées dans la manche en cours ; null tant que le joueur n'a pas posé. */
  playedCards: Card[] | null
  /** Vrai si la pose vient de la fin du chrono. */
  timedOut: boolean
  /** Score de chaque manche jouée (index = manche). */
  roundScores: number[]
  /** Dernier tri choisi ; réappliqué quand de nouvelles cartes arrivent en main (défausse, manche suivante). */
  sortBy: SortBy | null
}

export interface MatchState {
  seed: number
  /** Manche en cours, à partir de 0. */
  round: number
  players: [PlayerState, PlayerState]
}

export type MatchAction =
  | { type: 'newMatch'; seed: number }
  | { type: 'nextRound' }
  | { type: 'toggleCard'; player: PlayerId; cardId: string }
  | { type: 'sortHand'; player: PlayerId; by: SortBy }
  /**
   * `cardIds` (online): the cards to use, instead of the selection kept in the state.
   * The server never sees the selection, so every action it relays carries its cards.
   */
  | { type: 'discard' | 'play' | 'timeout'; player: PlayerId; cardIds?: string[] }
