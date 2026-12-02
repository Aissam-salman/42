import { useReducer, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { DEFAULT_RULES, matchReducer, newMatch } from '@api-starter-kit/engine'
import { Table } from '@components/game/table'
import { positive } from 'zod'

// Partie locale : deux joueurs sur le même écran, sans serveur ni arène (étapes 8-9).
// Plus tard (étape 10), le seed viendra de la partie créée dans le lobby, via /game/:id.

const rules = DEFAULT_RULES

/** Un seed tiré au hasard : il fixe toutes les donnes du match (même seed → mêmes mains). */
const randomSeed = () => Math.floor(Math.random() * 0x7fffffff)

const Game = () => {
  // La page tient l'état du match ; le moteur (matchReducer) dit comment il évolue.
  const [match, dispatch] = useReducer(matchReducer, undefined, () => newMatch(randomSeed(), rules))

  // Change à chaque nouveau match : la clé remonte <Table>, ce qui remet son état local
  // (chrono, écran « Prêt ? ») à zéro.
  const [matchNo, setMatchNo] = useState(0)

  const newGame = () => {
    dispatch({ type: 'new', seed: randomSeed(), rules })
    setMatchNo((n) => n + 1)
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
      <Table key={matchNo} rules={rules} match={match} dispatch={dispatch} onNewMatch={newGame} />
    </main>
  )
}

export default Game
