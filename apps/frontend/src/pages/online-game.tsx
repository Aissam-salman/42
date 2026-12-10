import { Navigate, useParams } from 'react-router'
import { OnlineMatch } from '@components/game/online-match'

// /game/:id : une partie en ligne lancée depuis la salle d'attente.
const OnlineGame = () => {
  const gameId = Number(useParams().id)
  if (!Number.isInteger(gameId) || gameId <= 0) return <Navigate to="/game" replace />
  // key : changer de partie remet tout l'état à zéro
  return <OnlineMatch key={gameId} gameId={gameId} />
}

export default OnlineGame
