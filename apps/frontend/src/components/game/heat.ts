import { GAME } from '@api-starter-kit/engine'

/** Score visé : une bonne manche (~50 pts) à chaque manche. La barre est pleine à ce score. */
export const SCORE_GOAL = GAME.rounds * 50

/** Part de l'objectif atteinte, de 0 à 1 (plafonnée). */
export const heatOf = (total: number) => Math.min(1, Math.max(0, total / SCORE_GOAL))

/** En dessous, ni vibration ni flammes. */
export const HEAT_MIN = 0.15

/** Une flamme : décalage, durée et délai fixes (dérivés de l'index, pas de hasard au rendu). */
export const flameOf = (index: number) => ({
  dx: `${((index * 7) % 9) - 4}px`,
  dur: `${0.7 + ((index * 3) % 5) * 0.12}s`,
  delay: `${-((index * 0.37) % 1.2)}s`,
  left: `${((index * 5) % 7) - 3}px`,
})
