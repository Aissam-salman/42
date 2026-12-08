import { describe, expect, it } from 'vitest'
import { createDeck, seededRandom, shuffle } from './deck.ts'
import { detectHand } from './hands.ts'
import { scoreHand } from './score.ts'
import type { Card, Rank, SuitId } from './types.ts'

/** Familles : c = cœur, k = carreau, p = pique, t = trèfle. */
const SUIT_BY_LETTER: Record<string, SuitId> = { c: 'coeur', k: 'carreau', p: 'pique', t: 'trefle' }
const RANK_BY_LETTER: Record<string, Rank> = { V: 11, D: 12, R: 13, A: 14 }

/** "Ac 10p 5t" → cartes. */
function parseCards(text: string): Card[] {
  return text.split(' ').map((token) => {
    const suit = SUIT_BY_LETTER[token.slice(-1)]
    const rankText = token.slice(0, -1)
    const rank = (RANK_BY_LETTER[rankText] ?? Number(rankText)) as Rank
    return { id: `${suit}-${rank}`, suit, rank }
  })
}
const detectedHand = (text: string) => detectHand(parseCards(text))?.hand
const scoreOf = (text: string) => scoreHand(parseCards(text)).score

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

describe('scoreHand', () => {
  it('paire d’As : 10 + 11 + 11 = 32', () => {
    const result = scoreHand(parseCards('Ac Ap 7t'))
    expect(result).toMatchObject({ hand: 'pair', base: 10, cardPoints: 22, score: 32 })
  })

  it('couleur : 35 + 2+5+7+9+10 = 68', () => {
    expect(scoreOf('2c 5c 7c 9c Rc')).toBe(68)
  })

  it('carte haute : 0 + la carte qui compte', () => {
    expect(scoreOf('3c 9p 7t')).toBe(9)
  })

  it('le calcul détaille chaque carte qui compte', () => {
    const result = scoreHand(parseCards('Ac Ap 7t'))
    expect(result.base).toBe(10)
    expect(result.steps.map((step) => [step.card.id, step.points, step.total])).toEqual([
      ['coeur-14', 11, 21],
      ['pique-14', 11, 32],
    ])
  })

  it('l’ordre des cartes ne change pas le score', () => {
    expect(scoreOf('Ac Ap 7t')).toBe(scoreOf('7t Ap Ac'))
  })

  it('main vide → 0', () => {
    expect(scoreHand([]).score).toBe(0)
  })
})

describe('deck', () => {
  it('52 cartes uniques, mélange reproductible', () => {
    const deck = createDeck()
    expect(new Set(deck.map((card) => card.id)).size).toBe(52)
    expect(shuffle(deck, seededRandom(42))).toEqual(shuffle(deck, seededRandom(42)))
    expect(shuffle(deck, seededRandom(42))).not.toEqual(shuffle(deck, seededRandom(43)))
  })
})
