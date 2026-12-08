import { useReducer } from 'react'
import { matchReducer, newMatch } from '@api-starter-kit/engine'
import { MatchTable } from './match-table'
import type { LocalMatchProps } from './models'
import { SMALL_BUTTON_CLASS } from './styles'

// Partie locale : deux joueurs sur le même écran, sans serveur ni arène (étapes 8-9).
// Plus tard (étape 10), le seed viendra de la partie créée dans le lobby, via /game/:id.

/** Un seed tiré au hasard : il fixe toutes les donnes du match (même seed → mêmes mains). */
const randomSeed = () => Math.floor(Math.random() * 0x7fffffff)

/** La partie locale, lancée depuis l'écran d'accueil de /game. */
export function LocalMatch({ onQuit }: LocalMatchProps) {
  // La page tient l'état du match ; le moteur (matchReducer) dit comment il évolue.

  //// ESPACE POUR SOCKET ////
  // En ligne, l'état viendra du serveur : le seed de la partie créée dans le lobby, puis les
  // actions de l'adversaire, appliquées avec le même matchReducer.

  const [match, dispatch] = useReducer(matchReducer, undefined, () => newMatch(randomSeed()))
  const startNewMatch = () => dispatch({ type: 'newMatch', seed: randomSeed() })

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
      <button
        type="button"
        className={`${SMALL_BUTTON_CLASS} mb-2 self-end text-white`}
        onClick={onQuit}
      >
        Menu
      </button>
      {/* Un nouveau seed = un nouveau match : la clé remonte la table et remet son état local
          (chrono, écran « Prêt ? ») à zéro. */}
      <MatchTable key={match.seed} match={match} dispatch={dispatch} onNewMatch={startNewMatch} />
    </main>
  )
}
