import { useEffect, useRef } from 'react'
import { createArena, type Arena } from './scene'
import type { Player } from './state'
import type { DanceId } from './dances'

/** Une étape du spectacle de fin de manche. */
export interface ShowCue {
  player: Player
  dance: DanceId | null
  /** Départ, en ms après la fin de la manche. */
  startMs: number
  aura: number
  /** Niveau du public une fois cette étape lancée. */
  level: number
}

export interface ArenaInputs {
  /** 0 pendant la manche ; une nouvelle valeur à chaque fin de manche lance le spectacle. */
  showKey: number
  show: ShowCue[]
}

export function useArena(enabled: boolean, { showKey, show }: ArenaInputs) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const arena = useRef<Arena | null>(null)
  useEffect(() => {
    if (!enabled || !canvas.current || !wrap.current) return
    const box = wrap.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = createArena(canvas.current, reduced)
    arena.current = a
    const ro = new ResizeObserver(() => a.resize(box.clientWidth, box.clientHeight))
    ro.observe(box)
    a.resize(box.clientWidth, box.clientHeight)
    return () => {
      ro.disconnect()
      a.dispose()
      arena.current = null
    }
  }, [enabled])

  useEffect(() => {
    if (showKey === 0) arena.current?.resetShow()
    else arena.current?.perform(show)
  }, [showKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return { wrap, canvas }
}
