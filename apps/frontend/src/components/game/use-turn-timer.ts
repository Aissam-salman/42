import { useEffect, useEffectEvent, useState } from 'react'
import type { PlayerId } from '@api-starter-kit/engine'

/**
 * Chrono du tour. L'heure se lit dans l'effet, jamais pendant le rendu (qui doit rester pur) :
 * l'échéance est fixée au lancement du tour, puis un tick toutes les 200 ms met à jour le temps restant
 * et appelle `onExpire` quand il tombe à zéro.
 */
export function useTurnTimer(seconds: number, onExpire: (player: PlayerId) => void) {
  const [player, setPlayer] = useState<PlayerId | null>(null)
  const [remainingMs, setRemainingMs] = useState(seconds * 1000)
  // Lu par l'intervalle sans le relancer à chaque rendu : il voit toujours la dernière version.
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    if (player === null) return
    const deadline = Date.now() + seconds * 1000
    const intervalId = window.setInterval(() => {
      const remaining = deadline - Date.now()
      setRemainingMs(Math.max(0, remaining))
      if (remaining <= 0) expire(player)
    }, 200)
    return () => window.clearInterval(intervalId)
  }, [player, seconds])

  const stop = () => {
    setPlayer(null)
    setRemainingMs(seconds * 1000)
  }
  return { player, remainingMs, start: setPlayer, stop }
}
