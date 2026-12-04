import type { Dispatch } from 'react'
import { GAME, canDiscard, canPlay, discardsLeft } from '@api-starter-kit/engine'
import type { MatchAction, MatchState, PlayerId } from '@api-starter-kit/engine'
import { Button } from '@components/ui/button'
import { BigButton } from './big-button'
import { Card } from './card'
import { PLAYER_NAMES } from './players'

interface HandWithActionsProps {
  match: MatchState
  playerId: PlayerId
  dispatch: Dispatch<MatchAction>
  onPlay: () => void
}

export function HandWithActions({ match, playerId, dispatch, onPlay }: HandWithActionsProps) {
  const { maxDiscards } = GAME
  const player = match.players[playerId]
  const selectedCount = player.selectedIds.length
  const discardsRemaining = discardsLeft(player)
  const sortButtons = [
    { by: 'rank', label: 'Trier rang' },
    { by: 'suit', label: 'Trier famille' },
  ] as const

  return (
    <>
      <div
        className="flex min-h-[104px] justify-center gap-2.5 pt-[18px] max-sm:gap-0 max-sm:-space-x-1.5 sm:min-h-[158px]"
        aria-label={`Main de ${PLAYER_NAMES[playerId]}`}
      >
        {player.hand.map((card) => {
          const selectionIndex = player.selectedIds.indexOf(card.id)
          return (
            <Card
              key={card.id}
              card={card}
              selected={selectionIndex >= 0}
              order={selectionIndex >= 0 ? selectionIndex + 1 : undefined}
              onClick={() => dispatch({ type: 'toggleCard', player: playerId, cardId: card.id })}
            />
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {sortButtons.map(({ by, label }) => (
          <button
            key={by}
            type="button"
            className="cursor-pointer rounded-md border-2 border-white bg-dark-custom/75 px-3 py-1 font-display text-lg tracking-wider uppercase transition hover:-translate-y-px"
            onClick={() => dispatch({ type: 'sortHand', player: playerId, by })}
          >
            {label}
          </button>
        ))}
        <span className="w-6 max-sm:hidden" />
        <span
          className={`min-w-[52px] rounded-md border-3 bg-dark-custom px-2.5 py-1.5 text-center font-display text-xl leading-none tabular-nums shadow-[0_5px_0_#000] ${discardsRemaining === 0 ? 'border-red-custom text-red-custom' : 'border-blue-custom text-white'}`}
          aria-label={`${discardsRemaining} défausses restantes sur ${maxDiscards}`}
        >
          {discardsRemaining}/{maxDiscards}
        </span>
        <Button
          variant="secondary"
          size="lg"
          className="font-display tracking-wider uppercase"
          disabled={!canDiscard(player)}
          onClick={() => dispatch({ type: 'discard', player: playerId })}
        >
          Défausser{selectedCount > 0 ? ` (${selectedCount})` : ''}
        </Button>
        <BigButton disabled={!canPlay(player)} onClick={onPlay}>
          Poser{selectedCount > 0 ? ` (${selectedCount})` : ''}
        </BigButton>
      </div>
    </>
  )
}
