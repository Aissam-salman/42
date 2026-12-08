import { describe, expect, it } from 'vitest'
import { GAME } from './rules.ts'
import { getWinner, isMatchOver, isRoundOver, matchReducer, newMatch, totalScore } from './match.ts'
import type { MatchState, PlayerId } from './match.ts'
import { scoreHand } from './score.ts'
import { sortHand } from './deck.ts'

function selectFirstCards(match: MatchState, player: PlayerId, count: number): MatchState {
  for (const card of match.players[player].hand.slice(0, count)) {
    match = matchReducer(match, { type: 'toggleCard', player, cardId: card.id })
  }
  return match
}

function discardOneCard(match: MatchState, player: PlayerId): MatchState {
  return matchReducer(selectFirstCards(match, player, 1), { type: 'discard', player })
}

function bothPlayOneCard(match: MatchState): MatchState {
  for (const player of [0, 1] as const) {
    match = matchReducer(selectFirstCards(match, player, 1), { type: 'play', player })
  }
  return match
}

describe('match', () => {
  it('valeurs par défaut : 5 manches, 45 s, 5 défausses par match', () => {
    expect(GAME).toMatchObject({ rounds: 5, turnSeconds: 45, maxDiscards: 5 })
  })

  it('même seed → mêmes mains ; les deux joueurs ont des mains différentes', () => {
    const first = newMatch(42)
    const second = newMatch(42)
    expect(first.players[0].hand).toEqual(second.players[0].hand)
    expect(first.players[0].hand).not.toEqual(first.players[1].hand)
  })

  it('les défausses sont un budget pour tout le match, pas par manche', () => {
    let match = newMatch(1)
    for (let i = 0; i < 3; i++) match = discardOneCard(match, 0)
    match = matchReducer(bothPlayOneCard(match), { type: 'nextRound' })
    expect(match.players[0].discardsUsed).toBe(3)
    for (let i = 0; i < 3; i++) match = discardOneCard(match, 0) // la 6e est refusée
    expect(match.players[0].discardsUsed).toBe(5)
    expect(match.players[1].discardsUsed).toBe(0)
  })

  it('le tri choisi est gardé après une défausse et à la manche suivante', () => {
    let match = matchReducer(newMatch(3), { type: 'sortHand', player: 0, by: 'suit' })
    match = discardOneCard(match, 0)
    expect(match.players[0].hand).toEqual(sortHand(match.players[0].hand, 'suit'))
    match = matchReducer(match, { type: 'sortHand', player: 0, by: 'rank' })
    match = matchReducer(bothPlayOneCard(match), { type: 'nextRound' })
    expect(match.players[0].hand).toEqual(sortHand(match.players[0].hand, 'rank'))
  })

  it('manche suivante : on garde les cartes non posées et on complète la main', () => {
    let match = selectFirstCards(newMatch(7), 0, 2)
    const keptCards = match.players[0].hand.slice(2)
    match = matchReducer(match, { type: 'play', player: 0 })
    expect(match.players[0].hand).toEqual(keptCards)
    match = matchReducer(selectFirstCards(match, 1, 1), { type: 'play', player: 1 })
    const drawPile = match.players[0].drawPile
    match = matchReducer(match, { type: 'nextRound' })
    expect(match.players[0].hand).toEqual([...keptCards, ...drawPile.slice(0, 2)])
    expect(match.players[0].hand).toHaveLength(GAME.handSize)
    expect(match.players[0].drawPile).toEqual(drawPile.slice(2))
    expect(match.players[0].playedCards).toBeNull()
  })

  it('pioche vide : on ne tire plus, la main reste plus courte', () => {
    let match = newMatch(11)
    const [first, second] = match.players
    match = { ...match, players: [{ ...first, drawPile: first.drawPile.slice(0, 1) }, second] }
    match = matchReducer(selectFirstCards(match, 0, 3), { type: 'play', player: 0 })
    match = matchReducer(selectFirstCards(match, 1, 1), { type: 'play', player: 1 })
    match = matchReducer(match, { type: 'nextRound' })
    expect(match.players[0].hand).toHaveLength(GAME.handSize - 3 + 1)
    expect(match.players[0].drawPile).toEqual([])
  })

  it('les cartes posées suivent l’ordre de la main, pas celui du clic', () => {
    let match = newMatch(4)
    const [firstCard, , thirdCard] = match.players[0].hand
    for (const card of [thirdCard, firstCard]) {
      match = matchReducer(match, { type: 'toggleCard', player: 0, cardId: card.id })
    }
    match = matchReducer(match, { type: 'play', player: 0 })
    expect(match.players[0].playedCards).toEqual([firstCard, thirdCard])
  })

  it('chrono écoulé : la sélection est posée et comptée', () => {
    let match = selectFirstCards(newMatch(3), 0, 2)
    const cards = match.players[0].hand.slice(0, 2)
    match = matchReducer(match, { type: 'timeout', player: 0 })
    expect(match.players[0].playedCards).toEqual(cards)
    expect(match.players[0].timedOut).toBe(true)
    expect(match.players[0].roundScores[0]).toBe(scoreHand(cards).score)
  })

  it('chrono écoulé sans sélection : la manche vaut 0', () => {
    const match = matchReducer(newMatch(3), { type: 'timeout', player: 1 })
    expect(match.players[1].playedCards).toEqual([])
    expect(match.players[1].roundScores[0]).toBe(0)
  })

  it('un joueur qui a posé ne peut plus agir dans la manche', () => {
    let match = matchReducer(selectFirstCards(newMatch(5), 0, 1), {
      type: 'play',
      player: 0,
    })
    expect(discardOneCard(match, 0)).toBe(match)
    match = matchReducer(match, { type: 'nextRound' })
    expect(match.round).toBe(0) // l'autre n'a pas encore posé
  })

  it('5 manches, puis le score cumulé désigne le vainqueur', () => {
    let match = newMatch(9)
    for (let round = 0; round < 5; round++) {
      expect(isRoundOver(match)).toBe(false)
      match = bothPlayOneCard(match)
      expect(isRoundOver(match)).toBe(true)
      if (round < 4) match = matchReducer(match, { type: 'nextRound' })
    }
    expect(match.round).toBe(4)
    expect(isMatchOver(match)).toBe(true)
    expect(matchReducer(match, { type: 'nextRound' })).toBe(match)
    const [first, second] = match.players.map(totalScore)
    expect(match.players[0].roundScores).toHaveLength(5)
    expect(getWinner(match)).toBe(first === second ? null : first > second ? 0 : 1)
  })

  describe('actions avec cardIds (en ligne)', () => {
    it('play avec cardIds pose ces cartes, sans sélection préalable', () => {
      const match = newMatch(7)
      const ids = match.players[0].hand.slice(0, 2).map((card) => card.id)
      const next = matchReducer(match, { type: 'play', player: 0, cardIds: ids })
      expect(next.players[0].playedCards?.map((card) => card.id)).toEqual(ids)
      expect(next.players[0].hand).toHaveLength(GAME.handSize - 2)
    })

    it('discard avec cardIds remplace ces cartes et compte une défausse', () => {
      const match = newMatch(7)
      const id = match.players[1].hand[0].id
      const next = matchReducer(match, { type: 'discard', player: 1, cardIds: [id] })
      expect(next.players[1].hand.some((card) => card.id === id)).toBe(false)
      expect(next.players[1].hand).toHaveLength(GAME.handSize)
      expect(next.players[1].discardsUsed).toBe(1)
    })

    it('refuse une carte absente de la main, un doublon ou trop de cartes', () => {
      const match = newMatch(7)
      const hand = match.players[0].hand.map((card) => card.id)
      const foreign = match.players[1].hand[0].id
      expect(matchReducer(match, { type: 'play', player: 0, cardIds: [foreign] })).toBe(match)
      expect(matchReducer(match, { type: 'play', player: 0, cardIds: [hand[0], hand[0]] })).toBe(
        match
      )
      expect(
        matchReducer(match, {
          type: 'play',
          player: 0,
          cardIds: hand.slice(0, GAME.maxSelected + 1),
        })
      ).toBe(match)
    })

    it('timeout avec cardIds pose ces cartes en marquant le temps écoulé', () => {
      const match = newMatch(7)
      const ids = [match.players[0].hand[0].id]
      const next = matchReducer(match, { type: 'timeout', player: 0, cardIds: ids })
      expect(next.players[0].playedCards).toHaveLength(1)
      expect(next.players[0].timedOut).toBe(true)
    })
  })
})
