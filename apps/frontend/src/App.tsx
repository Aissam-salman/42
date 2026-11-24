import card1 from '@assets/card_home1.png'
import card2 from '@assets/card_home2.png'
import { Button } from '@components/ui/button'

function App() {
  return (
    <>
      <section className="h-svh background_home p-2 overflow-hidden">
        <div className="flex flex-col items-center gap-3">
          <div className="h-20"></div>
          <div className="flex flex-col xs:flex-row sm: align-middle items-center justify-between">
            <img className="h-56 sm:h-72" src={card1.toString()} alt="carte illustration 1" />
            <div>
              <span className="text-6xl font-bold shadow_custom text-yellow-custom">VS</span>
            </div>
            <img className="h-56 sm:h-72" src={card2.toString()} alt="carte illustration 2" />
          </div>
          <h1 className="text-white text-5xl text-center shadow_custom uppercase">
            Qui a le plus d'aura ?
          </h1>
          <p className="text-white text-center">
            Le poker en mode battle d'aura. Un seul repart avec la table.
          </p>
          <Button variant="alternative">Regles du jeu</Button>
          {/* <Link to="/ws">WebSocket mini chat</Link> */}
        </div>
      </section>
    </>
  )
}

export default App
