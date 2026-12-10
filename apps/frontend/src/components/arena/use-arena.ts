import { useEffect, useRef } from 'react'
import { createArena, type Arena } from './scene'
import type { Player } from './state'
import type { DanceId } from './dances'


export interface ArenaInputs {
  level: number
  auras: [number, number]
  pulse: number
  pulseBy: Player
  dance: DanceId | null
}

export function useArena(enabled: boolean, { level, auras, pulse, pulseBy, dance }: ArenaInputs) {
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

  useEffect(() => { arena.current?.setLevel(level) }, [level])
  const [a0, a1] = auras
  useEffect(() => { arena.current?.setAura(0, a0); arena.current?.setAura(1, a1) }, [a0, a1])

  useEffect(() => {
    if (pulse === 0) return
    arena.current?.burst(pulseBy)
    if (dance) arena.current?.dance(pulseBy, dance)
  }, [pulse]) // eslint-disable-line react-hooks/exhaustive-deps

  return { wrap, canvas }
}
