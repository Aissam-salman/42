import { useEffect, useState } from 'react'
import {
  GAME,
  getWinner,
  isMatchOver,
  isRoundOver,
  playOrder,
  roundShowMs,
  scoreHand,
  totalScore,
} from '@api-starter-kit/engine'
import { formatPoints } from './format'
import { HandWithActions } from './hand-with-actions'
import { MatchBoard } from './match-board'
import type { AnnouncementProps, MatchTableProps, PlayerId, Screen } from './models'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { RoundSummary } from './round-results'
import { Confetti } from './confetti'
import { useTurnTimer } from './use-turn-timer'
import { Button } from '@components/ui/button'
import { Panel } from '@components/ui/panel'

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

  // Qui commence alterne à chaque manche ; le prochain à jouer est le premier qui n'a pas posé.
  const order = playOrder(match.round)
  const nextPlayerId = order.find((id) => match.players[id].playedCards === null) ?? null

  // Fin de manche : l'arène fait danser les deux joueurs l'un après l'autre. La suite (manche
  // suivante ou résultat) n'apparaît qu'une fois le spectacle fini.
  const roundOver = isRoundOver(match)
  const [showDoneRound, setShowDoneRound] = useState(-1)
  useEffect(() => {
    if (!roundOver) return
    const id = setTimeout(() => setShowDoneRound(match.round), roundShowMs(match))
    return () => clearTimeout(id)
  }, [roundOver, match.round]) // eslint-disable-line react-hooks/exhaustive-deps
  const showDone = showDoneRound === match.round

  // L'écran se déduit de l'état : rien à garder en double.
  const screen: Screen = isPlaying
    ? 'playing'
    : revealedPlayer !== null && nextPlayerId !== null
      ? 'showingPlay'
      : nextPlayerId === null
        ? 'roundSummary'
        : 'waitingForPlayer'

  function playSelection(player: PlayerId, type: 'play' | 'timeout') {
    dispatch({ type, player })
    timer.stop()
    setRevealedPlayer(player)
  }

  // Le badge montre la main qui vient d'être posée (l'aperçu de la sélection, c'est MatchBoard).
  const shownCards = (revealedPlayer !== null && match.players[revealedPlayer].playedCards) || []
  const result = scoreHand(shownCards)

  const winner = getWinner(match)
  const [firstTotal, secondTotal] = match.players.map(totalScore).map(formatPoints)

  return (
    <MatchBoard
      match={match}
      activePlayerId={activePlayerId}
      remainingMs={timer.remainingMs}
      // Le tapis : le bilan de la manche ; le badge : les points de la main posée.
      mat={screen === 'roundSummary' ? <RoundSummary match={match} /> : null}
      played={screen === 'showingPlay' ? result : null}
    >
      {/* ─── En bas : la main du joueur actif, ou l'écran entre deux tours ─── */}
      <section className="mx-auto mt-auto flex w-full max-w-5xl flex-col gap-3 pb-4 short:gap-1.5 short:pb-1">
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
                <Button
                  variant="alternative"
                  size="big"
                  onClick={() => timer.start(nextPlayerId)}
                  autoFocus
                >
                  C'est parti
                </Button>
              </Announcement>
            )}

            {screen === 'showingPlay' && (
              <Button
                variant="alternative"
                size="big"
                onClick={() => setRevealedPlayer(null)}
                autoFocus
              >
                {`Au tour de ${PLAYER_NAMES[nextPlayerId!]}`}
              </Button>
            )}

            {screen === 'roundSummary' && showDone && !isMatchOver(match) && (
              <Button
                variant="alternative"
                size="big"
                onClick={() => {
                  setRevealedPlayer(null)
                  dispatch({ type: 'nextRound' })
                }}
                autoFocus
              >
                Manche {match.round + 2}
              </Button>
            )}

            {screen === 'roundSummary' && showDone && isMatchOver(match) && (
              <>
                {winner !== null && <Confetti />}
                <Announcement
                  title={`${winner === null ? 'Égalité !' : `${PLAYER_NAMES[winner]} gagne !`} ${firstTotal} – ${secondTotal}`}
                  borderClass="border-white"
                  titleClass={winner === null ? '' : PLAYER_STYLES[winner].text}
                >
                  <Button variant="alternative" size="big" onClick={onNewMatch} autoFocus>
                    Nouveau match
                  </Button>
                </Announcement>
              </>
            )}
          </div>
        )}
      </section>
    </MatchBoard>
  )
}

/** Panneau centré entre deux tours : un titre, puis un texte ou un bouton. */
function Announcement({ title, borderClass, titleClass = '', children }: AnnouncementProps) {
  return (
    <Panel
      className={`${borderClass} flex flex-col items-center gap-2.5 px-7 py-4.5 text-center motion-safe:animate-pop-in short:gap-1.5 short:px-4 short:py-2`}
    >
      <div
        className={`font-display text-3xl leading-none uppercase sm:text-4xl short:text-2xl ${titleClass}`}
      >
        {title}
      </div>
      {children}
    </Panel>
  )
}
