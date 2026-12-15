// Le catalogue des danses : quelle danse pour quelles cartes, et combien de temps elle dure.
// Le minutage du spectacle qui les enchaîne est dans round-show.ts.
import { detectHand, isRoyalFlush } from './hands.ts'
import type { Card, HandId } from './types.ts'

/**
 * Une entrée par danse : sa durée (une boucle de `all_dances.glb`, en secondes) et la main qui la déclenche.
 * Pas de `hand` = danse spéciale, choisie dans `danceFor` (royale, six_seven).
 * `clip` = nom du clip de `all_dances.glb` quand il diffère de l'id (six_seven rejoue la royale).
 */
const DANCES = {
  quinte_flush_royale: { seconds: 4.33 },
  quinte_flush: { seconds: 4.33, hand: 'straight_flush' },
  carre: { seconds: 4.83, hand: 'four' },
  full: { seconds: 6.57, hand: 'full_house' },
  flush: { seconds: 5.37, hand: 'flush' },
  quinte: { seconds: 5.73, hand: 'straight' },
  brelan: { seconds: 7.3, hand: 'three' },
  deux_paires: { seconds: 5.33, hand: 'two_pair' },
  paire: { seconds: 4.67, hand: 'pair' },
  carte_haute: { seconds: 5.03, hand: 'high_card' },
  six_seven: { seconds: 4.33, clip: 'quinte_flush_royale' },
} as const satisfies Record<string, { seconds: number; hand?: HandId; clip?: string }>

export type DanceId = keyof typeof DANCES

export const DANCE_IDS = Object.keys(DANCES) as DanceId[]

/** Durée de chaque clip, en secondes (une boucle). */
export const DANCE_SECONDS = Object.fromEntries(
  DANCE_IDS.map((id) => [id, DANCES[id].seconds])
) as Record<DanceId, number>

/** Le clip de `all_dances.glb` à jouer pour chaque danse (son id, sauf mention `clip`). */
export const DANCE_CLIP = Object.fromEntries(
  DANCE_IDS.map((id) => [id, 'clip' in DANCES[id] ? DANCES[id].clip : id])
) as Record<DanceId, string>

/** La danse ordinaire de chaque main, lue dans la table `DANCES`. */
const HAND_DANCE = Object.fromEntries(
  DANCE_IDS.flatMap((id) => ('hand' in DANCES[id] ? [[DANCES[id].hand, id]] : []))
) as Record<HandId, DanceId>

/** Easter egg : exactement deux cartes jouées, un 6 et un 7. */
function isSixSeven(cards: readonly Card[]): boolean {
  return cards.length === 2 && cards.some((card) => card.rank === 6) && cards.some((card) => card.rank === 7)
}

/** La danse des cartes posées : les cas spéciaux d'abord, puis celle de la meilleure main. */
export function danceFor(cards: readonly Card[]): DanceId | null {
  if (isSixSeven(cards)) return 'six_seven'
  const detected = detectHand(cards)
  if (!detected) return null
  if (detected.hand === 'straight_flush' && isRoyalFlush(cards)) return 'quinte_flush_royale'
  return HAND_DANCE[detected.hand]
}
