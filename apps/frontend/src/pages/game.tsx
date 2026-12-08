import { matchReducer, newMatch } from '@api-starter-kit/engine'
import { MatchTable } from '@components/game/match-table'
import { lazy, Suspense, useReducer, useState } from 'react'
import type { MatchAction, PlayerId } from '@api-starter-kit/engine'
import { arenaInputs } from '@components/arena/arena-inputs'

const Arena3D = lazy(() => import('@components/arena/arena-3d'))
// Partie locale : deux joueurs sur le même écran, sans serveur ni arène (étapes 8-9).
// Plus tard (étape 10), le seed viendra de la partie créée dans le lobby, via /game/:id.

/** Un seed tiré au hasard : il fixe toutes les donnes du match (même seed → mêmes mains). */
const randomSeed = () => Math.floor(Math.random() * 0x7fffffff)

// /game : l'écran d'accueil du jeu (créer ou rejoindre une partie en ligne), ou la partie locale
// à deux sur le même écran.
const Game = () => {
  // La page tient l'état du match ; le moteur (matchReducer) dit comment il évolue.

  ///// BALISE ECHANGE INFOS JEU + game:start (réception) /////
  // Le serveur envoie le seed de la partie créée dans le lobby : il remplace randomSeed().
  //
  //
  ///// BALISE ECHANGE INFOS JEU + game:action (réception) /////
  // useEffect : socket.on('game:action', (action) => { setLastBy si play/timeout ; dispatch(action) }),
  // et socket.off au démontage. Le serveur renvoie aussi nos propres actions : l'ordre est le sien.
  // En ligne, l'état viendra du serveur : le seed de la partie créée dans le lobby, puis les
  // actions de l'adversaire, appliquées avec le même matchReducer.

  const [match, dispatch] = useReducer(matchReducer, undefined, () => newMatch(randomSeed()))
  ///// BALISE ECHANGE INFOS JEU + game:start (envoi) /////
  // « Nouveau match » en ligne : demander un nouveau seed au serveur plutôt que randomSeed().
  const startNewMatch = () => dispatch({ type: 'newMatch', seed: randomSeed() })

  const [lastBy, setLastBy] = useState<PlayerId>(0)
  const play = (action: MatchAction) => {
    ///// BALISE ECHANGE INFOS JEU + game:action (envoi) /////
    // En ligne : socket.emit('game:action', action, ack) au lieu de dispatch ici ; l'état
    // n'avance qu'à la réception (voir plus haut), pareil sur les deux écrans.
    if (action.type === 'play' || action.type === 'timeout') setLastBy(action.player)
    dispatch(action)
  }


  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
      {/* Un nouveau seed = un nouveau match : la clé remonte la table et remet son état local
          (chrono, écran « Prêt ? ») à zéro. */}
      <Suspense fallback={null}>
        <Arena3D {...arenaInputs(match, lastBy)} />
      </Suspense>
      <MatchTable key={match.seed} match={match} dispatch={play} onNewMatch={startNewMatch} />
    </main>
  )
}

export default Game
