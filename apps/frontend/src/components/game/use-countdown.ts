import { useEffect, useEffectEvent, useState } from 'react'

/**
 * Le temps restant jusqu'à `deadline` (un Date.now() en ms), mis à jour toutes les 200 ms ; `onExpire`
 * est appelé à chaque tick une fois à zéro. L'heure se lit dans l'effet, jamais pendant le rendu.
 * Tant qu'aucun tick n'a eu lieu pour cette échéance, on affiche `fullMs` (sinon la dernière valeur).
 */
export function useCountdown(deadline: number | null, onExpire: () => void, fullMs?: number) {
  const [tick, setTick] = useState({ deadline: null as number | null, remainingMs: 0 })
  // Lu par l'intervalle sans le relancer à chaque rendu : il voit toujours la dernière version.
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    if (deadline === null) return
    const intervalId = window.setInterval(() => {
      const remainingMs = Math.max(0, deadline - Date.now())
      setTick({ deadline, remainingMs })
      if (remainingMs === 0) expire()
    }, 200)
    return () => window.clearInterval(intervalId)
  }, [deadline])

  return tick.deadline === deadline ? tick.remainingMs : (fullMs ?? tick.remainingMs)
}
