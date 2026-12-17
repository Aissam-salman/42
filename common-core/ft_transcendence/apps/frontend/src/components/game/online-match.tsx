import { useEffect, useEffectEvent, useRef, useState } from 'react'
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
  SyncState,
} from '@api-starter-kit/types/ws_type'
import { arenaInputs } from '@components/arena/arena-inputs'
import { socket } from '@lib/socket'
import { useUserStore } from '@stores/auth-store'
import { GameStage } from './game-stage'
import { forfeitGame, getGame, reconnectGame, serverMessage } from './games-api'
import { HandWithActions } from './hand-with-actions'
import { MatchBoard } from './match-board'
import type { MatchAction, MatchState, OnlineMatchProps, PlayerId } from './models'
import { PLAYER_NAMES, PLAYER_STYLES } from './players'
import { RoundSummary } from './round-results'
import { Confetti } from './confetti'
import { orNull, withAck } from './socket-ack'
import { useCountdown } from './use-countdown'
import ChatIn from './chat-in'
import { Button } from '@components/ui/button'
import { Alert } from '@components/ui/alert'
import { Panel } from '@components/ui/panel'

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
    const res: SyncState | null = await orNull(withAck().emitWithAck('game:sync', gameId))
    if (!res) return setError('Le serveur ne répond pas.')
    if (!res.ok) return setError(res.error)
    setError('')
    setMatch(res.actions.reduce(matchReducer, newMatch(res.seed)))
    setPlayers(res.players)
    setRoundEndsAt(res.roundEndsAt)
    versionRef.current = res.version
  })

  const onUpdate = useEffectEvent((id: number, update: GameUpdate) => {
    if (id !== gameId) return
    if (update.version !== versionRef.current + 1) return void resync()
    versionRef.current = update.version
    const { action } = update
    setMatch((current) => current && matchReducer(current, action))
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
      const subscribed: SendState | null = await orNull(
        withAck().emitWithAck('game:subscribe', gameId)
      )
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
    const res: SendState | null = await orNull(
      withAck().emitWithAck('game:action', gameId, { type, cardIds })
    )
    setIsSending(false)
    if (!res) setActionError('Le serveur ne répond pas.')
    else if (!res.ok) setActionError(res.error)
  }

  // Chrono : l'heure de fin vient du serveur. À zéro, on pose la sélection en cours (une fois).
  const mySelection = match && me !== -1 ? match.players[me].selectedIds : []
  const hasPlayed = match && me !== -1 ? match.players[me].playedCards !== null : true
  const remainingMs = useCountdown(roundEndsAt, () => {
    if (!match || hasPlayed || timeoutSentRef.current === match.round) return
    timeoutSentRef.current = match.round
    void sendAction('timeout', mySelection)
  })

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
          <Button variant="alternative" size="big" onClick={() => navigate('/game')} autoFocus>
            Retour au menu
          </Button>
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

  const waitingMessage = roundOver
    ? isMatchOver(match)
      ? 'Calcul du résultat…'
      : 'Manche suivante dans quelques secondes…'
    : opponentPlayed
      ? 'Ton adversaire a posé'
      : `${opponentName || 'Ton adversaire'} réfléchit…`

  function dispatch(action: MatchAction) {
    if (action.type === 'toggleCard' || action.type === 'sortHand') {
      setMatch((current) => current && matchReducer(current, action))
    } else if (action.type === 'discard') {
      void sendAction('discard', mySelection)
    }
  }

  return (
    <GameStage arena={arenaInputs(view)}>
      {(stageButtons) => (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8 short:gap-1 short:py-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-white">
            <p className="font-display text-xl tracking-wide uppercase short:text-sm">
              Tu es <span className={PLAYER_STYLES[me].text}>{PLAYER_NAMES[me]}</span> · contre{' '}
              <span className={PLAYER_STYLES[opponent].text}>{names[opponent]}</span>
            </p>
            <span className="flex gap-2">
              {stageButtons}
              {confirmForfeit ? (
                <span className="flex gap-2">
                  <Button variant="game" size="game" onClick={forfeit}>
                    Confirmer l'abandon
                  </Button>
                  <Button variant="game" size="game" onClick={() => setConfirmForfeit(false)}>
                    Continuer
                  </Button>
                </span>
              ) : (
                <Button variant="game" size="game" onClick={() => setConfirmForfeit(true)}>
                  Abandonner
                </Button>
              )}
            </span>
          </div>

          {opponentStatus === 'disconnected' && (
            <p role="status" className="text-center font-bold text-primary">
              Ton adversaire est déconnecté : il a 60 secondes pour revenir, sinon tu gagnes.
            </p>
          )}

          <MatchBoard
            match={view}
            activePlayerId={!hasPlayed && roundEndsAt !== null ? me : null}
            remainingMs={remainingMs}
            names={names}
            mat={roundOver ? <RoundSummary match={match} /> : null}
            played={!roundOver && hasPlayed ? scoreHand(myPlayedCards) : null}
          >
            <ChatIn gameId={gameId} />

            <section className="mx-auto mt-auto flex w-full max-w-5xl flex-col items-center gap-3 pb-4 short:gap-1.5 short:pb-1">
              {actionError && <Alert>{actionError}</Alert>}
              {!hasPlayed ? (
                <HandWithActions
                  match={view}
                  playerId={me}
                  dispatch={dispatch}
                  onPlay={() => !isSending && sendAction('play', mySelection)}
                />
              ) : (
                <p className="font-display text-2xl tracking-wide uppercase short:text-lg">
                  {waitingMessage}
                </p>
              )}
            </section>
          </MatchBoard>
        </main>
      )}
    </GameStage>
  )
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
      {result.reason !== 'cancelled' && result.winnerId === userId && <Confetti />}
      <Panel className="flex flex-col items-center gap-3 border-white px-8 py-6 text-center motion-safe:animate-pop-in">
        <h1 className="font-display text-5xl uppercase sm:text-6xl">{title}</h1>
        <p className="text-white/80">{FINISH_REASONS[result.reason]}</p>
        {myScore !== undefined && otherScore !== undefined && (
          <p className="font-display text-3xl tabular-nums">
            {myScore} – {otherScore}
          </p>
        )}
        <Button variant="alternative" size="big" onClick={onMenu} autoFocus>
          Retour au menu
        </Button>
      </Panel>
    </main>
  )
}
