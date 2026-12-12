import { useState } from 'react'
import { GAME, getWinner, isMatchOver, scoreHand, totalScore } from '@api-starter-kit/engine'
import { formatPoints } from './format'
import { HandWithActions } from './hand-with-actions'
import { Hud } from './hud'
import type { AnnouncementProps, MatchTableProps, PlayerId, Screen } from './models'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { RoundSummary } from './round-results'
import { ScoreDrawer } from './score-drawer'
import { ScorePanel } from './score-panel'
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
    ///// BALISE ECHANGE INFOS JEU + game:action (play / timeout) /////
    // Envoyer la main posée au serveur, puis récupérer le score de chaque main jouée
    // (la sienne et celle de l'adversaire) au lieu de le calculer ici.

    dispatch({ type, player })
    timer.stop()
    setRevealedPlayer(player)
  }

  // Le tapis montre le calcul de la main qui vient d'être posée (pas d'aperçu pendant la sélection).
  const shownCards = (revealedPlayer !== null && match.players[revealedPlayer].playedCards) || []
  const result = scoreHand(shownCards)

  //// ESPACE POUR SOCKET ////
  // Récupérer le score total de chaque joueur et qui gagne / qui perd, envoyés par le serveur
  // en fin de match, au lieu de les déduire de l'état local.

  const winner = getWinner(match)
  const [firstTotal, secondTotal] = match.players.map(totalScore).map(formatPoints)

  return (
    // pl-3 : la bande des scores (bord gauche) ne doit pas recouvrir la main sur téléphone.
    <div className="flex flex-1 flex-col gap-5 pl-3 text-white short:gap-2">
      <Hud match={match} activePlayerId={activePlayerId} remainingMs={timer.remainingMs} />
      <ScoreDrawer match={match} />

      {/* ─── Le tapis : le calcul de la main posée, ou le bilan de la manche ─── */}
      {(screen === 'showingPlay' || screen === 'roundSummary') && (
        <Panel as="section" className="mx-auto w-full max-w-2xl border-white p-3.5 short:p-2">
          {screen === 'roundSummary' ? (
            <RoundSummary match={match} />
          ) : (
            <ScorePanel result={result} />
          )}
        </Panel>
      )}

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
                {nextPlayerId === null
                  ? 'Bilan de la manche'
                  : `Au tour de ${PLAYER_NAMES[nextPlayerId]}`}
              </Button>
            )}

            {/* ///// BALISE ECHANGE INFOS JEU + game:action (nextRound) ///// */}
            {screen === 'roundSummary' && !isMatchOver(match) && (
              <Button
                variant="alternative"
                size="big"
                onClick={() => dispatch({ type: 'nextRound' })}
                autoFocus
              >
                Manche {match.round + 2}
              </Button>
            )}

            {/*

              ///// BALISE ECHANGE INFOS JEU + game:over (réception) /////
              Fin de match : afficher qui gagne et qui perd (et les totaux) tels que le serveur
              les annonce.

            */}
            {screen === 'roundSummary' && isMatchOver(match) && (
              <Announcement
                title={`${winner === null ? 'Égalité !' : `${PLAYER_NAMES[winner]} gagne !`} ${firstTotal} – ${secondTotal}`}
                borderClass="border-white"
                titleClass={winner === null ? '' : PLAYER_STYLES[winner].text}
              >
                <Button variant="alternative" size="big" onClick={onNewMatch} autoFocus>
                  Nouveau match
                </Button>
              </Announcement>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/** Panneau centré entre deux tours : un titre, puis un texte ou un bouton. */
function Announcement({ title, borderClass, titleClass = '', children }: AnnouncementProps) {
  return (
    <Panel
      className={`${borderClass} flex flex-col items-center gap-2.5 px-7 py-4.5 text-center short:gap-1.5 short:px-4 short:py-2`}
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
