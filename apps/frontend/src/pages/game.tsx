import { useState } from 'react'
import { LocalMatch } from '@components/game/local-match'
import { GameHome } from '@/components/lobby/game-home'

// /game : l'écran d'accueil du jeu (créer ou rejoindre une partie en ligne), ou la partie locale
// à deux sur le même écran.
const Game = () => {
  const [isLocal, setIsLocal] = useState(false)
  return isLocal ? (
    <LocalMatch onQuit={() => setIsLocal(false)} />
  ) : (
    <GameHome onPlayLocal={() => setIsLocal(true)} />
  )
}

export default Game
