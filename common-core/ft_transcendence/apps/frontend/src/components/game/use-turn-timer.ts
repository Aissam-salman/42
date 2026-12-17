import { useState } from 'react'
import type { PlayerId } from '@api-starter-kit/engine'
import { useCountdown } from './use-countdown'

/**
 * Chrono du tour en partie locale : l'échéance est fixée au lancement du tour (dans le clic, pas
 * pendant le rendu), puis `useCountdown` égrène le temps et appelle `onExpire` à zéro.
 */
export function useTurnTimer(seconds: number, onExpire: (player: PlayerId) => void) {
  const [turn, setTurn] = useState<{ player: PlayerId; deadline: number } | null>(null)
  const remainingMs = useCountdown(
    turn?.deadline ?? null,
    () => turn && onExpire(turn.player),
    seconds * 1000
  )

  return {
    player: turn?.player ?? null,
    remainingMs,
    start: (player: PlayerId) => setTurn({ player, deadline: Date.now() + seconds * 1000 }),
    stop: () => setTurn(null),
  }
}
