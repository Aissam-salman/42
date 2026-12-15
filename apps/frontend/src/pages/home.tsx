import { useRef, type PointerEvent } from 'react'
import card1 from '@assets/card_home1.png'
import card2 from '@assets/card_home2.png'
import { Button } from '@components/ui/button'
import { useNavigate } from 'react-router'
import LegalFooter from '@components/legal-footer'
import { FloatingSuits } from '@components/floating-suits'
import { useUserStore } from '@stores/auth-store'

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
        <div className="h-2 sm:h-20 xl:h-4"></div>
        <div className="flex flex-row align-middle items-center justify-between">
          <div className="motion-safe:animate-slide-in-left">
            <div className="transition-transform duration-300 ease-out motion-safe:[transform:perspective(900px)_rotateY(calc(var(--tilt-x,0)*14deg))_rotateX(calc(var(--tilt-y,0)*-10deg))]">
              <img
                className="h-40 xs:h-56 sm:h-72 md:h-96 xl:h-110 motion-safe:animate-float"
                src={card1.toString()}
                alt="carte illustration 1"
              />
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
              <img
                className="h-40 xs:h-56 sm:h-72 md:h-96 xl:h-110 motion-safe:animate-float [animation-delay:-2s]"
                src={card2.toString()}
                alt="carte illustration 2"
              />
            </div>
          </div>
        </div>
        <h1 className="text-white text-4xl sm:text-6xl xl:text-8xl text-center shadow_custom uppercase motion-safe:animate-fade-up [animation-delay:700ms]">
          Qui a le plus d'aura ?
        </h1>
        <p className="text-white text-center xl:text-xl motion-safe:animate-fade-up [animation-delay:850ms]">
          Le poker en mode battle d'aura. Un seul repart avec la table.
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
