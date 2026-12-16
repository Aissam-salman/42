import { describe, expect, it } from 'vitest'
import { DANCE_SECONDS } from './dances.ts'
import { matchReducer, newMatch } from './match.ts'
import { roundShow, SHOW_GAP_SECONDS } from './round-show.ts'

describe('roundShow', () => {
  it('fait danser J1 puis J2, et inverse l’ordre à la manche suivante', () => {
    let match = newMatch(42)
    for (const player of [0, 1] as const) {
      const cardId = match.players[player].hand[0].id
      match = matchReducer(match, { type: 'toggleCard', player, cardId })
      match = matchReducer(match, { type: 'play', player })
    }
    const show = roundShow(match)
    expect(show.steps.map((s) => s.player)).toEqual([0, 1])
    const first = (DANCE_SECONDS[show.steps[0].dance!] + SHOW_GAP_SECONDS) * 1000
    expect(show.steps[1].startMs).toBeCloseTo(first)
    expect(show.totalMs).toBe(
      Math.round(first + (DANCE_SECONDS[show.steps[1].dance!] + SHOW_GAP_SECONDS) * 1000)
    )
    const next = matchReducer(match, { type: 'nextRound' })
    expect(roundShow(next).steps.map((s) => s.player)).toEqual([1, 0])
  })

  it('une main vide ne danse pas : seulement les pauses', () => {
    let match = newMatch(7)
    match = matchReducer(match, { type: 'timeout', player: 0 })
    match = matchReducer(match, { type: 'timeout', player: 1 })
    expect(roundShow(match).totalMs).toBe(2 * SHOW_GAP_SECONDS * 1000)
  })
})
