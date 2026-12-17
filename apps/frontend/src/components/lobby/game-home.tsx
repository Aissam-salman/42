import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '@components/ui/button'
import { FloatingSuits } from '@components/floating-suits'
import {
  createPrivateGame,
  getActiveGame,
  lobbyErrorMessage,
  quickGame,
} from '@components/game/games-api'
import type { GameHomeProps, HomeView, LobbyGame } from '@components/game/models'
import { JoinForm } from './join-form'
import { WaitingRoom } from './waiting-room'
import { Alert } from '@components/ui/alert'

/**
 * L'écran d'accueil du jeu : créer une partie (on reçoit un code à partager) ou en rejoindre une
 * avec un code. Le lien d'invitation /game?code=XXXX ouvre directement « Rejoindre », code rempli.
 */
export function GameHome({ onPlayLocal }: GameHomeProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const invitedCode = searchParams.get('code')?.toUpperCase() ?? ''
  const [view, setView] = useState<HomeView>(invitedCode ? 'join' : 'menu')
  const [game, setGame] = useState<LobbyGame | null>(null)
  // La partie où l'on est déjà (en attente) : le back refuse d'en créer ou rejoindre une autre.
  const [activeGame, setActiveGame] = useState<LobbyGame | null>(null)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (view !== 'menu') return
    getActiveGame().then(([response]) => setActiveGame(response?.data.game ?? null))
  }, [view])

  function openWaitingRoom(lobby: LobbyGame) {
    setGame(lobby)
    setError('')
    setView('waiting')
  }

  async function hostGame() {
    setIsBusy(true)
    const [response, requestError] = await createPrivateGame()
    setIsBusy(false)
    if (requestError) return setError(lobbyErrorMessage(requestError))
    openWaitingRoom(response.data)
  }

  /** Un adversaire au hasard : rejoint un lobby public ouvert, ou en crée un. */
  async function findGame() {
    setIsBusy(true)
    const [response, requestError] = await quickGame()
    setIsBusy(false)
    if (requestError) return setError(lobbyErrorMessage(requestError))
    openWaitingRoom(response.data)
  }

  /** En attente : la salle d'attente ; lancée : la table de jeu. */
  function resume(lobby: LobbyGame) {
    if (lobby.status === 'IN_PROGRESS') return navigate(`/game/${lobby.id}`)
    openWaitingRoom(lobby)
  }

  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center gap-8 overflow-hidden p-6">
      <div aria-hidden="true" className="background_split" />
      <FloatingSuits />
      <h1 className="text-center text-6xl text-white uppercase shadow_custom sm:text-8xl">Jouer</h1>

      {view === 'menu' && (
        <section className="stagger flex w-full max-w-sm flex-col items-center gap-4">
          {activeGame ? (
            <Button
              variant="alternative"
              size="home"
              className="w-full xl:text-3xl"
              onClick={() => resume(activeGame)}
            >
              Reprendre ma partie
            </Button>
          ) : (
            <>
              <Button
                variant="alternative"
                size="home"
                className="w-full xl:text-3xl"
                disabled={isBusy}
                onClick={hostGame}
              >
                Creer une partie
              </Button>
              <Button
                variant="alternative"
                size="home"
                className="w-full xl:text-3xl"
                onClick={() => setView('join')}
              >
                Rejoindre une partie
              </Button>
              <Button
                variant="alternative"
                size="home"
                className="w-full xl:text-3xl"
                disabled={isBusy}
                onClick={findGame}
              >
                Partie rapide
              </Button>
              <Button
                variant="alternative"
                size="home"
                className="w-full xl:text-3xl"
                onClick={() => navigate('/user-home')}
              >
                Back
              </Button>
            </>
          )}
          {activeGame?.status === 'IN_PROGRESS' && (
            <p className="text-center text-white">Une partie en ligne est en cours pour toi.</p>
          )}
          {error && (
            <Alert tone="error-on-color" className="text-center">
              {error}
            </Alert>
          )}
          <button type="button" className="text-link" onClick={onPlayLocal}>
            Partie locale (deux joueurs, même écran)
          </button>
        </section>
      )}

      {view === 'join' && (
        <JoinForm
          initialCode={invitedCode}
          onJoined={openWaitingRoom}
          onBack={() => setView('menu')}
        />
      )}

      {view === 'waiting' && game && <WaitingRoom game={game} onLeft={() => setView('menu')} />}
    </main>
  )
}
