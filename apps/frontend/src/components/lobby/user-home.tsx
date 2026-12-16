import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '@components/ui/button'
import { FloatingSuits } from '@components/floating-suits'
import { getActiveGame } from '@components/game/games-api'
import type { GameHomeProps, HomeView, LobbyGame } from '@components/game/models'
import { JoinForm } from './join-form'
import { WaitingRoom } from './waiting-room'
import LegalFooter from '@components/legal-footer'

/**
 * L'écran d'accueil du jeu : créer une partie (on reçoit un code à partager) ou en rejoindre une
 * avec un code. Le lien d'invitation /user-home?code=XXXX ouvre directement « Rejoindre », code rempli.
 */
export function UserHome({ onPlayLocal }: GameHomeProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const invitedCode = searchParams.get('code')?.toUpperCase() ?? ''
  const [view, setView] = useState<HomeView>(invitedCode ? 'join' : 'menu')
  const [game, setGame] = useState<LobbyGame | null>(null)
  // La partie où l'on est déjà (en attente) : le back refuse d'en créer ou rejoindre une autre.
  const [activeGame, setActiveGame] = useState<LobbyGame | null>(null)

  useEffect(() => {
    if (view !== 'menu') return
    getActiveGame().then(([response]) => setActiveGame(response?.data.game ?? null))
  }, [view])

  function openWaitingRoom(lobby: LobbyGame) {
    setGame(lobby)
    setView('waiting')
  }

  return (
    <main className="relative isolate flex flex-1 flex-col overflow-hidden p-6">
      <div aria-hidden="true" className="background_split" />
      <FloatingSuits />
      <section className="flex flex-1 flex-col items-center justify-center gap-8">
        <h1 className="text-center text-6xl text-white uppercase shadow_custom motion-safe:animate-fade-up sm:text-8xl">
          Pret pour ta battle d'aura ?
        </h1>

        {view === 'menu' && (
          <section className="stagger flex w-full max-w-sm flex-col items-center gap-4">
            {activeGame?.status === 'WAITING' && (
              <Button
                variant="alternative"
                size="home"
                className="w-full xl:text-3xl"
                onClick={() => openWaitingRoom(activeGame)}
              >
                Reprendre ma partie
              </Button>
            )}
            <Button
              variant="alternative"
              size="home"
              className="w-full xl:text-3xl"
              onClick={() => navigate('/game')}
            >
              Creer une partie
            </Button>
            <Button
              variant="alternative"
              size="home"
              className="w-full xl:text-3xl"
              onClick={() => navigate('/score')}
            >
              Score
            </Button>
            <Button
              variant="alternative"
              size="home"
              className="w-full xl:text-3xl"
              onClick={() => navigate('/friends')}
            >
              Amis
            </Button>
            <Button
              variant="alternative"
              size="home"
              className="w-full xl:text-3xl"
              onClick={() => navigate('/')}
            >
              Retour accueil
            </Button>
            {activeGame?.status === 'IN_PROGRESS' && (
              <p className="text-center text-white">
                Une partie en ligne est déjà lancée pour toi.
              </p>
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
      </section>
      <LegalFooter />
    </main>
  )
}
