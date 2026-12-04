import { useState, type Dispatch, type ReactNode } from 'react'
import {
  GAME,
  getWinner,
  isMatchOver,
  scoreHand,
  selectedCards,
  totalScore,
} from '@api-starter-kit/engine'
import type { MatchAction, MatchState, PlayerId } from '@api-starter-kit/engine'
import { BigButton } from './big-button'
import { formatPoints } from './format'
import { HandWithActions } from './hand-with-actions'
import { Hud } from './hud'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { RoundScoresTable, RoundSummary } from './round-results'
import { ScorePanel } from './score-panel'
import { PANEL_CLASS, SMALL_BUTTON_CLASS } from './styles'
import { useTurnTimer } from './use-turn-timer'

type Screen = 'waitingForPlayer' | 'playing' | 'showingPlay' | 'roundSummary'

interface MatchTableProps {
  match: MatchState
  dispatch: Dispatch<MatchAction>
  onNewMatch: () => void
}

/**
 * Un seul écran pour deux joueurs : on joue à tour de rôle, avec un écran « Prêt ? » entre les deux
 * pour ne pas voir la main de l'autre. Le moteur, lui, laisse chaque joueur jouer indépendamment
 * (en réseau, les deux joueront en même temps sur leur appareil).
 */
export function MatchTable({ match, dispatch, onNewMatch }: MatchTableProps) {
  const { turnSeconds } = GAME
  // Le joueur dont le chrono tourne ; null entre deux tours.
  const timer = useTurnTimer(turnSeconds, (player) => playSelection(player, 'timeout'))
  const activePlayerId = timer.player
  const isPlaying = activePlayerId !== null
  // Joueur dont on montre la main qui vient d'être posée.
  const [revealedPlayer, setRevealedPlayer] = useState<PlayerId | null>(null)
  // Le récap des scores par manche, caché tant qu'on ne le demande pas.
  const [showScores, setShowScores] = useState(false)

  // Qui commence alterne à chaque manche ; le prochain à jouer est le premier qui n'a pas posé.
  const playOrder: PlayerId[] = match.round % 2 ? [1, 0] : [0, 1]
  const nextPlayerId = playOrder.find((id) => match.players[id].playedCards === null) ?? null

  // L'écran se déduit de l'état : rien à garder en double.
  const screen: Screen = isPlaying
    ? 'playing'
    : revealedPlayer !== null
      ? 'showingPlay'
      : nextPlayerId === null
        ? 'roundSummary'
        : 'waitingForPlayer'

  function playSelection(player: PlayerId, type: 'play' | 'timeout') {
    dispatch({ type, player })
    timer.stop()
    setRevealedPlayer(player)
  }

  // Le tapis montre le calcul de la sélection en cours, ou de la main qui vient d'être posée.
  const shownCards =
    activePlayerId !== null
      ? selectedCards(match.players[activePlayerId])
      : (revealedPlayer !== null && match.players[revealedPlayer].playedCards) || []
  const result = scoreHand(shownCards)

  const winner = getWinner(match)
  const [firstTotal, secondTotal] = match.players.map(totalScore).map(formatPoints)

  return (
    <div className="flex flex-1 flex-col gap-5 text-white">
      <Hud match={match} activePlayerId={activePlayerId} remainingMs={timer.remainingMs} />

      <button
        type="button"
        className={`${SMALL_BUTTON_CLASS} self-center`}
        aria-expanded={showScores}
        onClick={() => setShowScores((shown) => !shown)}
      >
        {showScores ? 'Cacher les scores' : 'Voir les scores'}
      </button>

      {showScores && (
        <section className={`${PANEL_CLASS} mx-auto w-full max-w-2xl border-white p-3.5`}>
          <RoundScoresTable match={match} />
        </section>
      )}

      {/* ─── Le tapis : le calcul de la main (en cours ou posée), ou le bilan de la manche ─── */}
      {screen !== 'waitingForPlayer' && (
        <section className={`${PANEL_CLASS} mx-auto w-full max-w-2xl border-white p-3.5`}>
          {screen === 'roundSummary' ? (
            <RoundSummary match={match} />
          ) : (
            <ScorePanel result={result} isPreview={isPlaying} />
          )}
        </section>
      )}

      {/* ─── En bas : la main du joueur actif, ou l'écran entre deux tours ─── */}
      <section className="mx-auto mt-auto flex w-full max-w-5xl flex-col gap-3 pb-4">
        {activePlayerId !== null ? (
          <HandWithActions
            match={match}
            playerId={activePlayerId}
            dispatch={dispatch}
            onPlay={() => playSelection(activePlayerId, 'play')}
          />
        ) : (
          <div className="mx-auto flex max-w-xl flex-col items-center">
            {screen === 'waitingForPlayer' && nextPlayerId !== null && (
              <Announcement
                title={`Manche ${match.round + 1} · ${PLAYER_NAMES[nextPlayerId]}`}
                borderClass={PLAYER_STYLES[nextPlayerId].border}
                titleClass={PLAYER_STYLES[nextPlayerId].text}
              >
                <p className="text-sm text-white/80">
                  {turnSeconds} secondes pour choisir, défausser et poser. L'autre joueur regarde
                  ailleurs !
                </p>
                <BigButton onClick={() => timer.start(nextPlayerId)} autoFocus>
                  C'est parti
                </BigButton>
              </Announcement>
            )}

            {screen === 'showingPlay' && (
              <BigButton onClick={() => setRevealedPlayer(null)} autoFocus>
                {nextPlayerId === null
                  ? 'Bilan de la manche'
                  : `Au tour de ${PLAYER_NAMES[nextPlayerId]}`}
              </BigButton>
            )}

            {screen === 'roundSummary' && !isMatchOver(match) && (
              <BigButton onClick={() => dispatch({ type: 'nextRound' })} autoFocus>
                Manche {match.round + 2}
              </BigButton>
            )}

            {screen === 'roundSummary' && isMatchOver(match) && (
              <Announcement
                title={`${winner === null ? 'Égalité !' : `${PLAYER_NAMES[winner]} gagne !`} ${firstTotal} – ${secondTotal}`}
                borderClass="border-white"
                titleClass={winner === null ? '' : PLAYER_STYLES[winner].text}
              >
                <BigButton onClick={onNewMatch} autoFocus>
                  Nouveau match
                </BigButton>
              </Announcement>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/** Panneau centré entre deux tours : un titre, puis un texte ou un bouton. */
interface AnnouncementProps {
  title: string
  borderClass: string
  titleClass?: string
  children: ReactNode
}

function Announcement({ title, borderClass, titleClass = '', children }: AnnouncementProps) {
  return (
    <div
      className={`${PANEL_CLASS} ${borderClass} flex flex-col items-center gap-2.5 px-7 py-4.5 text-center`}
    >
      <div className={`font-display text-3xl leading-none uppercase sm:text-4xl ${titleClass}`}>
        {title}
      </div>
      {children}
    </div>
  )
}
