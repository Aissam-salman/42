import { GAME, canDiscard, canPlay, discardsLeft } from '@api-starter-kit/engine'
import { Button } from '@components/ui/button'
import { BigButton } from './big-button'
import { Card } from './card'
import { PLAYER_NAMES } from './players'
import { SMALL_BUTTON_CLASS } from './styles'
import type { HandWithActionsProps } from './models'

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
        className="flex min-h-[104px] justify-center gap-2.5 pt-[18px] max-sm:gap-0 max-sm:-space-x-1.5 sm:min-h-[158px] short:min-h-[102px] short:gap-1.5 short:pt-2.5"
        aria-label={`Main de ${PLAYER_NAMES[playerId]}`}
      >
        {player.hand.map((card) => (
          <Card
            key={card.id}
            card={card}
            selected={player.selectedIds.includes(card.id)}
            // ///// BALISE ECHANGE INFOS JEU + game:action (toggleCard) /////
            // À envoyer aussi : « play » et « discard » prennent les cartes sélectionnées dans l'état.
            onClick={() => dispatch({ type: 'toggleCard', player: playerId, cardId: card.id })}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 short:gap-1.5">
        {sortButtons.map(({ by, label }) => (
          <button
            key={by}
            type="button"
            className={SMALL_BUTTON_CLASS}
            onClick={() => dispatch({ type: 'sortHand', player: playerId, by })}
          >
            {label}
          </button>
        ))}
        <span className="w-6 max-sm:hidden short:w-2" />
        <span
          className={`min-w-[52px] rounded-md border-3 bg-dark-custom px-2.5 py-1.5 text-center font-display text-xl leading-none tabular-nums shadow-[0_5px_0_#000] short:py-1 short:text-base ${discardsRemaining === 0 ? 'border-red-custom text-red-custom' : 'border-blue-custom text-white'}`}
          aria-label={`${discardsRemaining} défausses restantes sur ${maxDiscards}`}
        >
          {discardsRemaining}/{maxDiscards}
        </span>
        <Button
          variant="secondary"
          size="lg"
          className="font-display tracking-wider uppercase short:h-9 short:px-3 short:text-base"
          disabled={!canDiscard(player)}
          // ///// BALISE ECHANGE INFOS JEU + game:action (discard) /////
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
