import { describe, expect, it } from 'vitest';
import { cloneRules, DEFAULT_RULES } from './default-rules.ts';
import { createDeck, makeRng, shuffle } from './deck.ts';
import { detectHand } from './hands.ts';
import { crowdLevel, scoreHand } from './score.ts';
import type { Card, Rank, SuitId } from './types.ts';

/** Familles : c = cœur, k = carreau, p = pique, t = trèfle. */
const S: Record<string, SuitId> = { c: 'coeur', k: 'carreau', p: 'pique', t: 'trefle' };
const R: Record<string, Rank> = { V: 11, D: 12, R: 13, A: 14 };
/** "Ac 10p 5t" → cartes. */
function h(s: string): Card[] {
  return s.split(' ').map((t) => {
    const suit = S[t.slice(-1)];
    const r = t.slice(0, -1);
    const rank = (R[r] ?? Number(r)) as Rank;
    return { id: `${suit}-${rank}`, suit, rank };
  });
}
const hand = (s: string) => detectHand(h(s))?.hand;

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
    expect(hand(cards)).toBe(expected);
  });

  it('pas de suite qui boucle (R-A-2-3-4)', () => {
    expect(hand('Rc Ap 2t 3k 4c')).toBe('high_card');
  });

  it('suite et couleur exigent 5 cartes', () => {
    expect(hand('2c 3c 4c 5c')).toBe('high_card');
  });

  it('une main désactivée retombe sur la suivante', () => {
    const r = detectHand(h('2c 5c 7c 9c Rc'), (id) => id !== 'flush');
    expect(r?.hand).toBe('high_card');
    const full = detectHand(h('Ac Ap At 7k 7c'), (id) => id !== 'full_house');
    expect(full?.hand).toBe('three');
  });

  it('seules les cartes qui comptent sont retenues', () => {
    expect(detectHand(h('Ac Ap 7t'))!.scoring.map((c) => c.rank)).toEqual([14, 14]);
    expect(detectHand(h('3c 9p 7t'))!.scoring.map((c) => c.rank)).toEqual([9]);
  });
});

describe('scoreHand', () => {
  it('paire d’As : 10 + 11 + 11 = 32', () => {
    const r = scoreHand(h('Ac Ap 7t'), DEFAULT_RULES);
    expect(r.hand).toBe('pair');
    expect(r.base).toBe(10);
    expect(r.cardPoints).toBe(22);
    expect(r.score).toBe(32);
  });

  it('couleur : 35 + 2+5+7+9+10 = 68', () => {
    expect(scoreHand(h('2c 5c 7c 9c Rc'), DEFAULT_RULES).score).toBe(68);
  });

  it('carte haute : 0 + la carte qui compte', () => {
    expect(scoreHand(h('3c 9p 7t'), DEFAULT_RULES).score).toBe(9);
  });

  it('les familles : +points pour chaque carte qui compte', () => {
    const rules = cloneRules(DEFAULT_RULES);
    rules.suits.coeur = { ...rules.suits.coeur, points: 5 };
    // paire Ac Ap : base 10 ; Ac → +11, +5 (cœur) ; Ap → +11
    const r = scoreHand(h('Ac Ap'), rules);
    expect(r.score).toBe(37);
    expect(r.steps.map((s) => s.kind)).toEqual(['hand', 'card', 'suit', 'card', 'total']);
    expect(r.steps.at(-1)?.points).toBe(37);
  });

  it('l’ordre des cartes ne change pas le score', () => {
    const rules = cloneRules(DEFAULT_RULES);
    rules.suits.coeur = { ...rules.suits.coeur, points: 5 };
    expect(scoreHand(h('Ac Ap 7t'), rules).score).toBe(scoreHand(h('7t Ap Ac'), rules).score);
  });

  it('main vide → 0', () => {
    expect(scoreHand([], DEFAULT_RULES).score).toBe(0);
  });
});

describe('deck & foule', () => {
  it('52 cartes uniques, mélange reproductible', () => {
    const deck = createDeck();
    expect(new Set(deck.map((c) => c.id)).size).toBe(52);
    expect(shuffle(deck, makeRng(42))).toEqual(shuffle(deck, makeRng(42)));
    expect(shuffle(deck, makeRng(42))).not.toEqual(shuffle(deck, makeRng(43)));
  });

  it('paliers de foule : paire, brelan, carré, quinte flush', () => {
    const t = DEFAULT_RULES.crowd;
    const level = (s: string) => crowdLevel(scoreHand(h(s), DEFAULT_RULES).score, t);
    expect(level('Ac')).toBe(0);
    expect(level('2c 2p')).toBe(1);
    expect(level('2c 2p 2t')).toBe(2);
    expect(level('2c 2p 2t 2k')).toBe(3);
    expect(level('2c 3c 4c 5c 6c')).toBe(4);
  });
});
