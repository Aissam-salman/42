import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  isMatchOver,
  isRoundOver,
  matchReducer,
  newMatch,
  scoreHand,
} from '@api-starter-kit/engine'
import type {
  GameResult,
  GameUpdate,
  PlayerConnection,
  SendState,
  ServerGameAction,
  SyncState,
} from '@api-starter-kit/types/ws_type'
import { arenaInputs } from '@components/arena/arena-inputs'
import { socket } from '@lib/socket'
import { useUserStore } from '@stores/auth-store'
import { BigButton } from './big-button'
import { GameStage } from './game-stage'
import { forfeitGame, getGame, reconnectGame, serverMessage } from './games-api'
import { HandWithActions } from './hand-with-actions'
import { Hud } from './hud'
import type { MatchAction, MatchState, OnlineMatchProps, PlayerId } from './models'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { RoundSummary } from './round-results'
import { ScoreDrawer } from './score-drawer'
import { ScorePanel } from './score-panel'
import { PANEL_CLASS, SMALL_BUTTON_CLASS } from './styles'
import ChatIn from './chat-in'

const Arena3D = lazy(() => import('@components/arena/arena-3d'))

const ACK_TIMEOUT_MS = 5000

const FINISH_REASONS: Record<GameResult['reason'], string> = {
  score: 'Fin des 5 manches',
  forfeit: 'Abandon',
  abandon: 'Déconnexion trop longue',
  cancelled: 'Partie annulée',
}

/**
 * Une partie en ligne, un joueur par écran. Le serveur est l'arbitre : il envoie le seed puis chaque
 * action validée, dans le même ordre aux deux joueurs ; ici on les rejoue avec le même matchReducer.
 * Seuls la sélection et le tri des cartes restent locaux (l'adversaire n'a pas à les voir).
 */
export function OnlineMatch({ gameId }: OnlineMatchProps) {
  const navigate = useNavigate()
  const user = useUserStore((state) => state.user)
  const [match, setMatch] = useState<MatchState | null>(null)
  const [players, setPlayers] = useState<[number, number] | null>(null)
  const [opponentName, setOpponentName] = useState('')
  const [roundEndsAt, setRoundEndsAt] = useState<number | null>(null)
  const [remainingMs, setRemainingMs] = useState(0)
  const [lastBy, setLastBy] = useState<PlayerId>(0)
  const [result, setResult] = useState<GameResult | null>(null)
  const [opponentStatus, setOpponentStatus] = useState<PlayerConnection>('back')
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [confirmForfeit, setConfirmForfeit] = useState(false)
  // Dernière version appliquée : un trou veut dire qu'on a raté une action.
  const versionRef = useRef(0)
  // Manche pour laquelle on a déjà envoyé « temps écoulé ».
  const timeoutSentRef = useRef<number | null>(null)

  const me = players && user ? (players.indexOf(user.id) as PlayerId | -1) : -1
  const opponent: PlayerId | null = me === -1 ? null : me === 0 ? 1 : 0

  /** Repart de zéro : le seed et toutes les actions du serveur, rejouées dans l'ordre. */
  const resync = useEffectEvent(async () => {
    const res: SyncState | null = await socket
      .timeout(ACK_TIMEOUT_MS)
      .emitWithAck('game:sync', gameId)
      .catch(() => null)
    if (!res) return setError('Le serveur ne répond pas.')
    if (!res.ok) return setError(res.error)
    setError('')
    setMatch(res.actions.reduce(applyAction, newMatch(res.seed)))
    setPlayers(res.players)
    setRoundEndsAt(res.roundEndsAt)
    versionRef.current = res.version
  })

  const onUpdate = useEffectEvent((id: number, update: GameUpdate) => {
    if (id !== gameId) return
    if (update.version !== versionRef.current + 1) return void resync()
    versionRef.current = update.version
    const { action } = update
    if (action.type === 'play' || action.type === 'timeout') setLastBy(action.player)
    setMatch((current) => current && applyAction(current, action))
    setRoundEndsAt(update.roundEndsAt)
    setActionError('')
  })

  const onFinished = useEffectEvent((id: number, finished: GameResult) => {
    if (id === gameId) setResult(finished)
  })

  const onPlayerStatus = useEffectEvent((id: number, userId: number, status: PlayerConnection) => {
    if (id === gameId && userId !== user?.id) setOpponentStatus(status)
  })

  // Entrer dans la partie : revenir côté serveur, s'abonner à la salle, puis tout récupérer.
  // Refait à chaque reconnexion du socket (coupure réseau, rechargement).
  useEffect(() => {
    async function join() {
      const [, reconnectError] = await reconnectGame(gameId)
      if (reconnectError) {
        return setError(
          reconnectError.status === 410
            ? 'Tu es resté déconnecté trop longtemps : la partie est perdue.'
            : serverMessage(reconnectError)
        )
      }
      const subscribed: SendState | null = await socket
        .timeout(ACK_TIMEOUT_MS)
        .emitWithAck('game:subscribe', gameId)
        .catch(() => null)
      if (!subscribed?.ok) return setError(subscribed?.error ?? 'Le serveur ne répond pas.')
      await resync()
    }

    socket.on('connect', join)
    socket.on('game:action', onUpdate)
    socket.on('game:finished', onFinished)
    socket.on('game:player-status', onPlayerStatus)
    if (socket.connected) join()
    return () => {
      socket.off('connect', join)
      socket.off('game:action', onUpdate)
      socket.off('game:finished', onFinished)
      socket.off('game:player-status', onPlayerStatus)
      socket.emit('game:unsubscribe', gameId)
    }
  }, [gameId])

  // Le pseudo de l'adversaire, pour l'affichage.
  useEffect(() => {
    if (!players || !user) return
    getGame(gameId).then(([response]) => {
      const other = response?.data.players?.find((player) => player.userId !== user.id)
      setOpponentName(other?.user?.nickname ?? '')
    })
  }, [gameId, players, user])

  async function sendAction(type: 'discard' | 'play' | 'timeout', cardIds: string[]) {
    setIsSending(true)
    const res: SendState | null = await socket
      .timeout(ACK_TIMEOUT_MS)
      .emitWithAck('game:action', gameId, { type, cardIds })
      .catch(() => null)
    setIsSending(false)
    if (!res) setActionError('Le serveur ne répond pas.')
    else if (!res.ok) setActionError(res.error)
  }

  // Chrono : l'heure de fin vient du serveur. À zéro, on pose la sélection en cours (une fois).
  const mySelection = match && me !== -1 ? match.players[me].selectedIds : []
  const hasPlayed = match && me !== -1 ? match.players[me].playedCards !== null : true
  const onTick = useEffectEvent(() => {
    if (roundEndsAt === null || !match) return
    const remaining = Math.max(0, roundEndsAt - Date.now())
    setRemainingMs(remaining)
    if (remaining === 0 && !hasPlayed && timeoutSentRef.current !== match.round) {
      timeoutSentRef.current = match.round
      void sendAction('timeout', mySelection)
    }
  })
  useEffect(() => {
    if (roundEndsAt === null) return
    const intervalId = window.setInterval(onTick, 200)
    return () => window.clearInterval(intervalId)
  }, [roundEndsAt])

  async function forfeit() {
    setConfirmForfeit(false)
    const [, forfeitError] = await forfeitGame(gameId)
    if (forfeitError) setActionError(serverMessage(forfeitError))
  }

  if (result && user) {
    return <FinishedBanner result={result} userId={user.id} onMenu={() => navigate('/game')} />
  }

  if (error || !match || me === -1 || opponent === null) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-white">
        <p
          role={error ? 'alert' : undefined}
          className="text-center font-display text-3xl uppercase"
        >
          {error || 'Connexion à la partie…'}
        </p>
        {error && (
          <BigButton onClick={() => navigate('/game')} autoFocus>
            Retour au menu
          </BigButton>
        )}
      </main>
    )
  }

  // Tant que la manche n'est pas finie, on cache ce que l'adversaire a posé (cartes et score).
  const roundOver = isRoundOver(match)
  const view = roundOver ? match : hideOpponentPlay(match, opponent)
  const opponentPlayed = match.players[opponent].playedCards !== null
  const myPlayedCards = match.players[me].playedCards ?? []
  // Les pseudos au-dessus des barres, rangés par PlayerId.
  const names: [string, string] = [PLAYER_NAMES[0], PLAYER_NAMES[1]]
  names[me] = `${user?.nickname ?? PLAYER_NAMES[me]} (toi)`
  names[opponent] = opponentName || PLAYER_NAMES[opponent]

  function dispatch(action: MatchAction) {
    if (action.type === 'toggleCard' || action.type === 'sortHand') {
      setMatch((current) => current && matchReducer(current, action))
    } else if (action.type === 'discard') {
      void sendAction('discard', mySelection)
    }
  }

  return (
    <GameStage
      arena={
        <Suspense fallback={null}>
          <Arena3D className="h-full w-full" {...arenaInputs(view, lastBy)} />
        </Suspense>
      }
    >
      {(fullscreenButton) => (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8 short:gap-1 short:py-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-white">
            <p className="font-display text-xl tracking-wide uppercase short:text-sm">
              Tu es <span className={PLAYER_STYLES[me].text}>{PLAYER_NAMES[me]}</span> · contre{' '}
              <span className={PLAYER_STYLES[opponent].text}>
                {opponentName || PLAYER_NAMES[opponent]}
              </span>
            </p>
            <span className="flex gap-2">
              {fullscreenButton}
              {confirmForfeit ? (
                <span className="flex gap-2">
                  <button type="button" className={SMALL_BUTTON_CLASS} onClick={forfeit}>
                    Confirmer l'abandon
                  </button>
                  <button
                    type="button"
                    className={SMALL_BUTTON_CLASS}
                    onClick={() => setConfirmForfeit(false)}
                  >
                    Continuer
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className={SMALL_BUTTON_CLASS}
                  onClick={() => setConfirmForfeit(true)}
                >
                  Abandonner
                </button>
              )}
            </span>
          </div>

          {opponentStatus === 'disconnected' && (
            <p role="status" className="text-center font-bold text-primary">
              Ton adversaire est déconnecté : il a 60 secondes pour revenir, sinon tu gagnes.
            </p>
          )}

          <div className="flex flex-1 flex-col gap-5 pl-3 text-white short:gap-2">
            <Hud
              match={view}
              activePlayerId={!hasPlayed && roundEndsAt !== null ? me : null}
              remainingMs={remainingMs}
              names={names}
            />
            <ScoreDrawer match={view} />

            {(hasPlayed || roundOver) && (
              <section
                className={`${PANEL_CLASS} mx-auto w-full max-w-2xl border-white p-3.5 short:p-2`}
              >
                {roundOver ? (
                  <RoundSummary match={match} />
                ) : (
                  <ScorePanel result={scoreHand(myPlayedCards)} />
                )}
              </section>
            )}
            <ChatIn gameId={gameId}/>

            <section className="mx-auto mt-auto flex w-full max-w-5xl flex-col items-center gap-3 pb-4 short:gap-1.5 short:pb-1">
              {actionError && (
                <p role="alert" className="font-bold text-red-custom">
                  {actionError}
                </p>
              )}
              {!hasPlayed ? (
                <HandWithActions
                  match={view}
                  playerId={me}
                  dispatch={dispatch}
                  onPlay={() => !isSending && sendAction('play', mySelection)}
                />
              ) : roundOver ? (
                <p className="font-display text-2xl tracking-wide uppercase short:text-lg">
                  {isMatchOver(match)
                    ? 'Calcul du résultat…'
                    : 'Manche suivante dans quelques secondes…'}
                </p>
              ) : (
                <p className="font-display text-2xl tracking-wide uppercase short:text-lg">
                  {opponentPlayed
                    ? 'Ton adversaire a posé'
                    : `${opponentName || 'Ton adversaire'} réfléchit…`}
                </p>
              )}
            </section>
          </div>
        </main>
      )}
    </GameStage>
  )
}

/** Les actions du serveur ont la même forme que celles du moteur. */
function applyAction(match: MatchState, action: ServerGameAction): MatchState {
  return matchReducer(match, action)
}

/** La main posée par l'adversaire dans la manche en cours n'est montrée qu'une fois la manche finie. */
function hideOpponentPlay(match: MatchState, opponent: PlayerId): MatchState {
  const players: MatchState['players'] = [...match.players]
  const player = players[opponent]
  players[opponent] = {
    ...player,
    playedCards: null,
    timedOut: false,
    roundScores: player.roundScores.slice(0, match.round),
  }
  return { ...match, players }
}

interface FinishedBannerProps {
  result: GameResult
  userId: number
  onMenu: () => void
}

function FinishedBanner({ result, userId, onMenu }: FinishedBannerProps) {
  const myScore = result.scores[userId]
  const otherScore = Object.entries(result.scores).find(([id]) => Number(id) !== userId)?.[1]
  const title =
    result.reason === 'cancelled'
      ? 'Partie annulée'
      : result.winnerId === null
        ? 'Égalité !'
        : result.winnerId === userId
          ? 'Victoire !'
          : 'Défaite'
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 text-white">
      <div
        className={`${PANEL_CLASS} flex flex-col items-center gap-3 border-white px-8 py-6 text-center`}
      >
        <h1 className="font-display text-5xl uppercase sm:text-6xl">{title}</h1>
        <p className="text-white/80">{FINISH_REASONS[result.reason]}</p>
        {myScore !== undefined && otherScore !== undefined && (
          <p className="font-display text-3xl tabular-nums">
            {myScore} – {otherScore}
          </p>
        )}
        <BigButton onClick={onMenu} autoFocus>
          Retour au menu
        </BigButton>
      </div>
    </main>
  )
}
