import { describe, expect, it } from 'vitest'
import { createDeck, seededRandom, shuffle } from './deck.ts'

describe('deck', () => {
  it('52 cartes uniques, mélange reproductible', () => {
    const deck = createDeck()
    expect(new Set(deck.map((card) => card.id)).size).toBe(52)
    expect(shuffle(deck, seededRandom(42))).toEqual(shuffle(deck, seededRandom(42)))
    expect(shuffle(deck, seededRandom(42))).not.toEqual(shuffle(deck, seededRandom(43)))
  })
})
