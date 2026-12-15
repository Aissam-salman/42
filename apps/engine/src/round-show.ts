// Le spectacle de fin de manche : chaque joueur danse à son tour, dans l'ordre de jeu de la manche.
// Le serveur et l'arène lisent le même minutage : la manche suivante attend la fin des danses.
import { DANCE_SECONDS, danceFor, type DanceId } from './dances.ts'
import { playOrder } from './match.ts'
import type { MatchState, PlayerId } from './types.ts'

/** Pause après chaque danse : entre les deux, puis avant la manche suivante. */
export const SHOW_GAP_SECONDS = 1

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

/** Les étapes du spectacle de la manche en cours (une main vide ne danse pas : 0 s). */
export function roundShow(match: MatchState): RoundShow {
  let t = 0
  const steps = playOrder(match.round).map((player): ShowStep => {
    const cards = match.players[player].playedCards ?? []
    const dance = danceFor(cards)
    const step = { player, dance, startMs: t }
    t += ((dance ? DANCE_SECONDS[dance] : 0) + SHOW_GAP_SECONDS) * 1000
    return step
  })
  return { steps, totalMs: Math.round(t) }
}

export function roundShowMs(match: MatchState): number {
  return roundShow(match).totalMs
}
