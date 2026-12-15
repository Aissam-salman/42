import { useReducer } from 'react'
import { matchReducer, newMatch } from '@api-starter-kit/engine'
import { arenaInputs } from '@components/arena/arena-inputs'
import { GameStage } from './game-stage'
import { MatchTable } from './match-table'
import type { LocalMatchProps } from './models'
import { Button } from '@components/ui/button'

// Partie locale : deux joueurs sur le même écran, sans serveur.

/** Un seed tiré au hasard : il fixe toutes les donnes du match (même seed → mêmes mains). */
const randomSeed = () => Math.floor(Math.random() * 0x7fffffff)

/** La partie locale, lancée depuis l'écran d'accueil de /game. */
export function LocalMatch({ onQuit }: LocalMatchProps) {
  // La page tient l'état du match ; le moteur (matchReducer) dit comment il évolue.
  const [match, dispatch] = useReducer(matchReducer, undefined, () => newMatch(randomSeed()))
  const startNewMatch = () => dispatch({ type: 'newMatch', seed: randomSeed() })

  return (
    <GameStage arena={arenaInputs(match)}>
      {(stageButtons) => (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8 short:py-1">
          <div className="mb-2 flex justify-end gap-2 short:mb-0">
            {stageButtons}
            <Button variant="game" size="game" onClick={onQuit}>
              Menu
            </Button>
          </div>
          {/* Un nouveau seed = un nouveau match : la clé remonte la table et remet son état local
          (chrono, écran « Prêt ? ») à zéro. */}
          <MatchTable
            key={match.seed}
            match={match}
            dispatch={dispatch}
            onNewMatch={startNewMatch}
          />
        </main>
      )}
    </GameStage>
  )
}
