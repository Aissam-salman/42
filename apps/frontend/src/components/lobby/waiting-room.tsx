import { useEffect, useEffectEvent, useState } from 'react'
import { useNavigate } from 'react-router'
import { socket } from '@lib/socket'
import { useUserStore } from '@stores/auth-store'
import { Button } from '@components/ui/button'
import { getGame, leaveGame, serverMessage, setReady, startGame } from '@components/game/games-api'
import type { WaitingRoomProps } from '@components/game/models'
import { PANEL_CLASS, SMALL_BUTTON_CLASS } from '@components/game/styles'

/**
 * La salle d'attente : le code à partager, les joueurs présents, « Prêt » pour l'invité et
 * « Lancer » pour l'hôte. Le serveur prévient par socket quand quelque chose change.
 */
export function WaitingRoom({ game: initialGame, onLeft }: WaitingRoomProps) {
  const navigate = useNavigate()
  const user = useUserStore((state) => state.user)
  const [game, setGame] = useState(initialGame)
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const gameId = initialGame.id
  const players = game.players ?? []
  const code = game.inviteCode ?? ''

  const isHost = game.hostId === user?.id
  const me = players.find((player) => player.userId === user?.id)
  const isReady = me?.playerStatus === 'READY'
  const guestsReady = players
    .filter((player) => player.userId !== game.hostId)
    .every((player) => player.playerStatus === 'READY')
  const canStart = isHost && players.length >= game.minPlayers && guestsReady

  // Relue à chaque événement : le serveur dit seulement « ça a changé », la page redemande la partie.
  const refresh = useEffectEvent(async () => {
    const [response] = await getGame(gameId)
    if (!response) return
    setGame(response.data)
    if (response.data.status === 'IN_PROGRESS') navigate(`/game/${gameId}`)
  })
  const leaveRoom = useEffectEvent(onLeft)

  useEffect(() => {
    async function subscribe() {
      await socket
        .timeout(5000)
        .emitWithAck('game:subscribe', gameId)
        .catch(() => null)
      // ce qui a pu changer avant l'abonnement
      await refresh()
    }
    const onUpdated = (id: number) => id === gameId && refresh()
    const onClosed = (id: number) => id === gameId && leaveRoom()
    const onStarted = (id: number) => id === gameId && navigate(`/game/${gameId}`)

    socket.on('connect', subscribe)
    socket.on('lobby:updated', onUpdated)
    socket.on('lobby:closed', onClosed)
    socket.on('game:started', onStarted)
    if (socket.connected) subscribe()
    return () => {
      socket.off('connect', subscribe)
      socket.off('lobby:updated', onUpdated)
      socket.off('lobby:closed', onClosed)
      socket.off('game:started', onStarted)
      socket.emit('game:unsubscribe', gameId)
    }
  }, [gameId, navigate])

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
    } catch {
      setCopied('')
    }
  }

  async function run(request: () => Promise<readonly [unknown, { response?: unknown } | null]>) {
    setIsBusy(true)
    setError('')
    const [, requestError] = await request()
    setIsBusy(false)
    if (requestError) setError(serverMessage(requestError))
  }

  async function leave() {
    await leaveGame(game.id)
    onLeft()
  }

  return (
    <section
      className={`${PANEL_CLASS} flex w-full max-w-md flex-col items-center gap-4 border-white p-5 text-white`}
    >
      {code ? (
        <>
          <p className="font-display text-2xl tracking-wide text-white/70 uppercase">
            Code de la partie
          </p>
          <p className="font-mono text-3xl font-bold tracking-[0.2em] text-primary sm:text-4xl">
            {code}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={SMALL_BUTTON_CLASS} onClick={() => copy('code', code)}>
              {copied === 'code' ? 'Code copié !' : 'Copier le code'}
            </button>
            <button
              type="button"
              className={SMALL_BUTTON_CLASS}
              onClick={() => copy('lien', `${window.location.origin}/game?code=${code}`)}
            >
              {copied === 'lien' ? 'Lien copié !' : "Copier le lien d'invitation"}
            </button>
          </div>
        </>
      ) : (
        <p className="font-display text-2xl tracking-wide text-white/70 uppercase">Partie rapide</p>
      )}

      <ul className="flex w-full flex-col gap-2" aria-label="Joueurs">
        {players.map((player) => (
          <li
            key={player.id}
            className="flex items-center gap-3 border-l-4 border-primary bg-white/5 px-3 py-2"
          >
            <span className="grid size-9 place-items-center rounded-full bg-white/15 font-bold">
              {player.user?.initials}
            </span>
            <span className="font-display text-2xl uppercase">{player.user?.nickname}</span>
            <span className="ml-auto text-sm font-bold uppercase">
              {player.userId === game.hostId
                ? 'Hôte'
                : player.playerStatus === 'READY'
                  ? 'Prêt'
                  : 'Pas prêt'}
            </span>
          </li>
        ))}
      </ul>

      <p className="font-display text-xl tracking-wide uppercase">
        {players.length}/{game.maxPlayers} joueurs ·{' '}
        {players.length < game.maxPlayers
          ? "En attente d'un adversaire…"
          : isHost
            ? guestsReady
              ? 'Tu peux lancer !'
              : "En attente que l'adversaire soit prêt…"
            : isReady
              ? "En attente du lancement par l'hôte…"
              : 'Clique sur « Prêt » quand tu es prêt'}
      </p>

      {error && (
        <p role="alert" className="text-center font-bold text-red-custom">
          {error}
        </p>
      )}

      {isHost ? (
        <Button
          variant="alternative"
          size="home"
          disabled={!canStart || isBusy}
          onClick={() => run(() => startGame(gameId))}
        >
          Lancer
        </Button>
      ) : (
        <Button
          variant="alternative"
          size="home"
          disabled={isBusy}
          onClick={() => run(() => setReady(gameId, !isReady))}
        >
          {isReady ? 'Pas prêt' : 'Prêt'}
        </Button>
      )}

      <button type="button" className={SMALL_BUTTON_CLASS} onClick={leave}>
        Quitter
      </button>
    </section>
  )
}
