import { describe, expect, it } from 'vitest'
import { danceFor } from './dances.ts'
import { parseCards } from './test-cards.ts'

const danceOf = (text: string) => danceFor(parseCards(text))

describe('danceFor', () => {
  it('royale = 10-V-D-R-A de même couleur, sinon quinte flush', () => {
    expect(danceOf('10c Vc Dc Rc Ac')).toBe('quinte_flush_royale')
    expect(danceOf('9c 10c Vc Dc Rc')).toBe('quinte_flush')
  })

  it('six_seven : exactement un 6 et un 7', () => {
    expect(danceOf('6c 7p')).toBe('six_seven')
    expect(danceOf('6c 7p 2c')).not.toBe('six_seven')
    expect(danceOf('6c 6p')).toBe('paire')
  })

  it('aucune carte, aucune danse', () => {
    expect(danceFor([])).toBeNull()
  })
})
