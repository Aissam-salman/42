// Le spectacle de fin de manche : chaque joueur danse à son tour, l'ordre s'inverse à chaque manche.
// Le serveur et l'arène lisent le même minutage : la manche suivante attend la fin des danses.
import { scoreHand } from './score.ts'
import type { Card, HandId, MatchState, PlayerId } from './types.ts'

export const DANCE_IDS = [
  'quinte_flush_royale',
  'quinte_flush',
  'carre',
  'full',
  'flush',
  'quinte',
  'brelan',
  'deux_paires',
  'paire',
  'carte_haute',
] as const

export type DanceId = (typeof DANCE_IDS)[number]

/** Durée de chaque clip de `all_dances.glb`, en secondes (une boucle). */
export const DANCE_SECONDS: Record<DanceId, number> = {
  quinte_flush_royale: 4.33,
  quinte_flush: 4.33,
  carre: 4.83,
  full: 6.57,
  flush: 5.37,
  quinte: 5.73,
  brelan: 7.3,
  deux_paires: 5.33,
  paire: 4.67,
  carte_haute: 5.03,
}

/** Pause après chaque danse : entre les deux, puis avant la manche suivante. */
export const SHOW_GAP_SECONDS = 1

const HAND_DANCE: Record<HandId, DanceId> = {
  straight_flush: 'quinte_flush',
  four: 'carre',
  full_house: 'full',
  flush: 'flush',
  straight: 'quinte',
  three: 'brelan',
  two_pair: 'deux_paires',
  pair: 'paire',
  high_card: 'carte_haute',
}

function isRoyal(cards: readonly Card[]): boolean {
  return (
    cards
      .map((c) => c.rank)
      .sort((a, b) => a - b)
      .join(',') === '10,11,12,13,14'
  )
}

export function danceFor(hand: HandId | null, cards: readonly Card[]): DanceId | null {
  if (!hand) return null
  if (hand === 'straight_flush' && isRoyal(cards)) return 'quinte_flush_royale'
  return HAND_DANCE[hand]
}

export interface ShowStep {
  player: PlayerId
  dance: DanceId | null
  /** Départ de l'étape, en ms après la fin de la manche. */
  startMs: number
}

export interface RoundShow {
  steps: ShowStep[]
  totalMs: number
}

/** Qui danse en premier : le même ordre que celui du jeu, inversé à chaque manche. */
export function showOrder(round: number): [PlayerId, PlayerId] {
  return round % 2 ? [1, 0] : [0, 1]
}

/** Les étapes du spectacle de la manche en cours (une main vide ne danse pas : 0 s). */
export function roundShow(match: MatchState): RoundShow {
  let t = 0
  const steps = showOrder(match.round).map((player): ShowStep => {
    const cards = match.players[player].playedCards ?? []
    const dance = danceFor(scoreHand(cards).hand, cards)
    const step = { player, dance, startMs: t }
    t += ((dance ? DANCE_SECONDS[dance] : 0) + SHOW_GAP_SECONDS) * 1000
    return step
  })
  return { steps, totalMs: Math.round(t) }
}

export function roundShowMs(match: MatchState): number {
  return roundShow(match).totalMs
}
