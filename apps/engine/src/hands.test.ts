import { describe, expect, it } from 'vitest'
import { detectHand } from './hands.ts'
import { parseCards } from './test-cards.ts'

const detectedHand = (text: string) => detectHand(parseCards(text))?.hand

describe('detectHand', () => {
  it.each([
    ['Ac', 'high_card'],
    ['Ac 3p 7t 9k Vp', 'high_card'],
    ['Ac Ap', 'pair'],
    ['Ac Ap 7t', 'pair'],
    ['Ac Ap 7t 7k', 'two_pair'],
    ['Ac Ap At 2k', 'three'],
    ['2c 3p 4t 5k 6c', 'straight'],
    ['Ac 2p 3t 4k 5c', 'straight'],
    ['10c Vp Dt Rk Ac', 'straight'],
    ['2c 5c 7c 9c Rc', 'flush'],
    ['Ac Ap At 7k 7c', 'full_house'],
    ['7c 7p 7t 7k Ac', 'four'],
    ['5p 6p 7p 8p 9p', 'straight_flush'],
    ['10c Vc Dc Rc Ac', 'straight_flush'],
  ])('%s → %s', (cards, expected) => {
    expect(detectedHand(cards)).toBe(expected)
  })

  it('pas de suite qui boucle (R-A-2-3-4)', () => {
    expect(detectedHand('Rc Ap 2t 3k 4c')).toBe('high_card')
  })

  it('suite et couleur exigent 5 cartes', () => {
    expect(detectedHand('2c 3c 4c 5c')).toBe('high_card')
  })

  it('seules les cartes qui comptent sont retenues', () => {
    const scoringRanks = (text: string) => detectHand(parseCards(text))!.scoring.map((c) => c.rank)
    expect(scoringRanks('Ac Ap 7t')).toEqual([14, 14])
    expect(scoringRanks('3c 9p 7t')).toEqual([9])
  })
})
