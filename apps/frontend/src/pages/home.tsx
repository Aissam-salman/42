import { useRef, type PointerEvent } from 'react'
import { CardFace } from '@components/game/card-face'
import { Button } from '@components/ui/button'
import { useNavigate } from 'react-router'
import LegalFooter from '@components/legal-footer'
import { FloatingSuits } from '@components/floating-suits'
import { useUserStore } from '@stores/auth-store'

const QUEEN_OF_HEARTS = { id: 'home-queen', suit: 'coeur', rank: 12 } as const
const KING_OF_SPADES = { id: 'home-king', suit: 'pique', rank: 13 } as const
const HOME_CARD =
  'aspect-[3/5] h-29 xs:h-40 sm:h-54 md:h-72 xl:h-86 rounded-[4%] overflow-hidden shadow-[8px_8px_0_#000] motion-safe:animate-float'

function Home() {
  const navigate = useNavigate()
  const isConnected = useUserStore((state) => state.status === 'connected' && state.user !== null)
  const main = useRef<HTMLElement>(null)

  // Cards lean toward the pointer: -1..1 on each axis, read by the CSS of the card wrappers
  function tilt(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    main.current?.style.setProperty(
      '--tilt-x',
      String(((e.clientX - box.left) / box.width) * 2 - 1)
    )
    main.current?.style.setProperty(
      '--tilt-y',
      String(((e.clientY - box.top) / box.height) * 2 - 1)
    )
  }

  return (
    <main
      ref={main}
      onPointerMove={tilt}
      className="flex flex-col flex-1 justify-between overflow-hidden relative isolate"
    >
      <section className="flex flex-col items-center gap-4 mb-8">
        <div className="h-8 sm:h-24 xl:h-12"></div>
        <div className="flex flex-row align-middle items-center justify-between mb-4 sm:mb-6 xl:mb-8 gap-2 xs:gap-4 sm:gap-6 md:gap-10 xl:gap-14">
          <div className="motion-safe:animate-slide-in-left">
            <div className="transition-transform duration-300 ease-out motion-safe:[transform:perspective(900px)_rotateY(calc(var(--tilt-x,0)*14deg))_rotateX(calc(var(--tilt-y,0)*-10deg))]">
              <div role="img" aria-label="Dame de cœur" className={`${HOME_CARD} -rotate-6`}>
                <CardFace card={QUEEN_OF_HEARTS} />
              </div>
            </div>
          </div>
          <div className="relative">
            <div aria-hidden="true" className="background_split motion-safe:animate-sweep" />
            <span className="inline-block text-4xl sm:text-5xl md:text-8xl xl:text-9xl font-bold shadow_custom text-yellow-custom motion-safe:animate-pop-in [animation-delay:500ms]">
              VS
            </span>
          </div>
          <div className="motion-safe:animate-slide-in-right [animation-delay:150ms]">
            <div className="transition-transform duration-300 ease-out motion-safe:[transform:perspective(900px)_rotateY(calc(var(--tilt-x,0)*14deg))_rotateX(calc(var(--tilt-y,0)*-10deg))]">
              <div
                role="img"
                aria-label="Roi de pique"
                className={`${HOME_CARD} rotate-6 [animation-delay:-2s]`}
              >
                <CardFace card={KING_OF_SPADES} />
              </div>
            </div>
          </div>
        </div>
        <h1 className="text-white text-4xl sm:text-6xl xl:text-8xl text-center shadow_custom uppercase motion-safe:animate-fade-up [animation-delay:700ms]">
          Qui a le plus d'aura ?
        </h1>
        <p className="text-white text-center xl:text-xl motion-safe:animate-fade-up [animation-delay:850ms]">
          Montre tes cartes, fais monter ton aura. Le plus chaud remporte la battle.
        </p>
        <div className="flex flex-col items-center gap-4 motion-safe:animate-fade-up [animation-delay:1000ms]">
          <Button
            variant="alternative"
            size="home"
            onClick={() => navigate(isConnected ? '/user-home' : '/login')}
            className="xl:text-4xl xl:py-4"
          >
            Jouer
          </Button>
          <Button
            variant="alternative"
            size="home"
            onClick={() => navigate('/rules')}
            className="mb-5 xl:text-4xl xl:py-4"
          >
            Regles du jeu
          </Button>
        </div>
      </section>
      <FloatingSuits />
      <LegalFooter />
    </main>
  )
}

export default Home
