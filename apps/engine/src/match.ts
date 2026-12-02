// Déroulé d'un match à 2 joueurs, en pur TS : pourra tourner tel quel côté serveur.
//
// Une manche = une donne neuve pour chaque joueur. Chacun choisit, défausse et pose de son côté
// (en réseau, les deux en même temps ; sur un seul écran, l'interface les fait jouer l'un après l'autre).
// La manche est finie quand les deux ont posé. Les défausses sont un budget pour tout le match.
// Le temps n'est pas géré ici : c'est l'appelant qui envoie `timeout` quand le chrono d'un joueur expire.

import { createDeck, seededRandom, shuffle, sortHand } from './deck.ts'
import { GAME } from './rules.ts'
import { scoreHand } from './score.ts'
import type { Card } from './types.ts'

export type PlayerId = 0 | 1
export const PLAYER_IDS: readonly PlayerId[] = [0, 1]

export interface PlayerState {
  hand: Card[]
  drawPile: Card[]
  /** Dans l'ordre de sélection, qui est l'ordre de pose (affiché sur les cartes, sans effet sur le score). */
  selectedIds: string[]
  /** Cumulé sur tout le match. */
  discardsUsed: number
  /** Cartes posées dans la manche en cours ; null tant que le joueur n'a pas posé. */
  playedCards: Card[] | null
  /** Vrai si la pose vient de la fin du chrono. */
  timedOut: boolean
  /** Score de chaque manche jouée (index = manche). */
  roundScores: number[]
}

export interface MatchState {
  seed: number
  /** Manche en cours, à partir de 0. */
  round: number
  players: [PlayerState, PlayerState]
}

export type MatchAction =
  | { type: 'newMatch'; seed: number }
  | { type: 'nextRound' }
  | { type: 'toggleCard'; player: PlayerId; cardId: string }
  | { type: 'sortHand'; player: PlayerId; by: 'rank' | 'suit' }
  | { type: 'discard' | 'play' | 'timeout'; player: PlayerId }

/** Donne reproductible : même seed → mêmes mains, manche par manche et joueur par joueur. */
function dealRound(seed: number, round: number, previous?: MatchState['players']) {
  const dealPlayer = (id: PlayerId): PlayerState => {
    const deck = shuffle(createDeck(), seededRandom((seed * 1009 + round * 31 + id * 7 + 1) >>> 0))
    return {
      hand: deck.slice(0, GAME.handSize),
      drawPile: deck.slice(GAME.handSize),
      selectedIds: [],
      discardsUsed: previous?.[id].discardsUsed ?? 0,
      playedCards: null,
      timedOut: false,
      roundScores: previous?.[id].roundScores ?? [],
    }
  }
  return [dealPlayer(0), dealPlayer(1)] as MatchState['players']
}

export function newMatch(seed: number): MatchState {
  return { seed, round: 0, players: dealRound(seed, 0) }
}

export function totalScore(player: PlayerState): number {
  return player.roundScores.reduce((sum, score) => sum + score, 0)
}

/** La manche en cours est terminée quand les deux joueurs ont posé. */
export function isRoundOver(match: MatchState): boolean {
  return match.players.every((player) => player.playedCards !== null)
}

export function isMatchOver(match: MatchState): boolean {
  return isRoundOver(match) && match.round >= GAME.rounds - 1
}

/** Le joueur qui a le plus de points ; null en cas d'égalité. */
export function leadingPlayer([first, second]: readonly number[]): PlayerId | null {
  return first === second ? null : first > second ? 0 : 1
}

/** Vainqueur au score cumulé ; null en cas d'égalité ou si le match n'est pas fini. */
export function getWinner(match: MatchState): PlayerId | null {
  return isMatchOver(match) ? leadingPlayer(match.players.map(totalScore)) : null
}

/** Les cartes sélectionnées, dans l'ordre de sélection. */
export function selectedCards(player: PlayerState): Card[] {
  return player.selectedIds
    .map((id) => player.hand.find((card) => card.id === id))
    .filter((card) => card !== undefined)
}

export function discardsLeft(player: PlayerState): number {
  return Math.max(0, GAME.maxDiscards - player.discardsUsed)
}

export function canDiscard(player: PlayerState): boolean {
  const count = player.selectedIds.length
  return count > 0 && discardsLeft(player) > 0 && player.drawPile.length >= count
}

export function canPlay(player: PlayerState): boolean {
  return player.selectedIds.length > 0
}

function updatePlayer(match: MatchState, playerId: PlayerId, changes: Partial<PlayerState>) {
  const players: MatchState['players'] = [...match.players]
  players[playerId] = { ...players[playerId], ...changes }
  return { ...match, players }
}

/** Pose la sélection et note le score de la manche. Au chrono, une sélection vide vaut 0. */
function playSelection(match: MatchState, playerId: PlayerId, timedOut: boolean): MatchState {
  const player = match.players[playerId]
  const playedCards = selectedCards(player)
  const roundScores = player.roundScores.slice()
  roundScores[match.round] = scoreHand(playedCards).score
  return updatePlayer(match, playerId, { playedCards, selectedIds: [], timedOut, roundScores })
}

export function matchReducer(match: MatchState, action: MatchAction): MatchState {
  if (action.type === 'newMatch') return newMatch(action.seed)

  if (action.type === 'nextRound') {
    if (!isRoundOver(match) || isMatchOver(match)) return match
    const round = match.round + 1
    return { ...match, round, players: dealRound(match.seed, round, match.players) }
  }

  const player = match.players[action.player]
  if (player.playedCards !== null) return match // ce joueur a déjà posé cette manche
  const update = (changes: Partial<PlayerState>) => updatePlayer(match, action.player, changes)

  switch (action.type) {
    case 'toggleCard': {
      const { selectedIds } = player
      if (selectedIds.includes(action.cardId)) {
        return update({ selectedIds: selectedIds.filter((id) => id !== action.cardId) })
      }
      const isFull = selectedIds.length >= GAME.maxSelected
      return isFull ? match : update({ selectedIds: [...selectedIds, action.cardId] })
    }
    case 'sortHand':
      return update({ hand: sortHand(player.hand, action.by) })
    case 'discard': {
      if (!canDiscard(player)) return match
      const count = player.selectedIds.length
      const keptCards = player.hand.filter((card) => !player.selectedIds.includes(card.id))
      return update({
        hand: [...keptCards, ...player.drawPile.slice(0, count)],
        drawPile: player.drawPile.slice(count),
        selectedIds: [],
        discardsUsed: player.discardsUsed + 1,
      })
    }
    case 'play':
      return canPlay(player) ? playSelection(match, action.player, false) : match
    case 'timeout':
      return playSelection(match, action.player, true)
  }
}
