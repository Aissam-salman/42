import { describe, expect, it } from 'vitest'
import { scoreHand } from './score.ts'
import { parseCards } from './test-cards.ts'

const scoreOf = (text: string) => scoreHand(parseCards(text)).score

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
