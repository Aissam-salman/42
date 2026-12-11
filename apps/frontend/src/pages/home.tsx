import card1 from '@assets/card_home1.png'
import card2 from '@assets/card_home2.png'
import { CardFace } from '@/components/game/card-face'
import { Button } from '@components/ui/button'
import { NavLink, useNavigate } from 'react-router'

function Home() {
  const navigate = useNavigate()
  return (
    <main className="flex flex-col flex-1 justify-between overflow-hidden relative isolate">
      <section className="flex flex-col items-center gap-4 mb-8">
        <div className="h-2 sm:h-20 xl:h-4"></div>
        <div className="flex flex-row align-middle items-center justify-between">

          {/* Afficher les cartes directement a partir des formats sans export PNG */}
          <div className="aspect-[3/5] h-40 xs:h-56 sm:h-72 md:h-96 xl:h-110">
            <CardFace card={{ id: 'home-1', suit: 'coeur', rank: 14 }} />
          </div>

          <img
            className="h-40 xs:h-56 sm:h-72 md:h-96 xl:h-110"
            src={card1.toString()}
            alt="carte illustration 1"
          />
          <div className="relative">
            <div aria-hidden="true" className="background_split" />
            <span className="text-4xl sm:text-5xl md:text-8xl xl:text-9xl font-bold shadow_custom text-yellow-custom">
              VS
            </span>
          </div>
          <img
            className="h-40 xs:h-56 sm:h-72 md:h-96 xl:h-110"
            src={card2.toString()}
            alt="carte illustration 2"
          />
        </div>
        <h1 className="text-white text-4xl sm:text-6xl xl:text-8xl text-center shadow_custom uppercase">
          Qui a le plus d'aura ?
        </h1>
        <p className="text-white text-center xl:text-xl">
          Le poker en mode battle d'aura. Un seul repart avec la table.
        </p>
        <Button
          variant="alternative"
          size="home"
          onClick={() => navigate('/rules')}
          className="mb-5 xl:text-4xl xl:py-4"
        >
          Regles du jeu
        </Button>
      </section>
      <footer className="w-full">
        <div className="flex items-center justify-center gap-6">
          <NavLink
            to="/cgu"
            className="text-white text-xl font-medium hover:cursor-pointer uppercase hover:underline"
          >
            CGU
          </NavLink>
          <NavLink
            to="/contact"
            className="text-white text-xl font-medium hover:cursor-pointer uppercase hover:underline"
          >
            Contact
          </NavLink>
        </div>
      </footer>
    </main>
  )
}

export default Home
