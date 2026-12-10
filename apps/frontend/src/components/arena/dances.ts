import type { Card, HandId } from '@api-starter-kit/engine'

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
  return cards.map((c) => c.rank).sort((a, b) => a - b).join(',') === '10,11,12,13,14'
}

export function danceFor(hand: HandId | null, cards: readonly Card[]): DanceId | null {
  if (!hand) return null
  if (hand === 'straight_flush' && isRoyal(cards)) return 'quinte_flush_royale'
  return HAND_DANCE[hand]
}

