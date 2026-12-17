import { useEffect, useRef } from 'react'
import { DANCE_SECONDS, type DanceId } from '@components/arena/dances'
import type { ArenaInputs } from '@components/arena/use-arena'
import { useSoundStore } from '@stores/sound-store'

// One artist for all tracks, so the ambiance and the dances share a style (public/audio/CREDITS.md).
const AMBIANCE_URL = '/audio/ambiance.m4a'
const AMBIANCE_VOLUME = 0.4
/** Ambiance volume while a dance plays: the dance track takes over. */
const AMBIANCE_DUCKED = 0.15

type Tier = 'low' | 'mid' | 'high'

const DANCE_TIER: Record<DanceId, Tier> = {
  carte_haute: 'low',
  paire: 'low',
  deux_paires: 'low',
  brelan: 'mid',
  quinte: 'mid',
  flush: 'mid',
  full: 'high',
  carre: 'high',
  quinte_flush: 'high',
  quinte_flush_royale: 'high',
  six_seven: 'high',
}

/** Files are leveled: the dance stays a bit above the ambiance, not a jump in volume. */
const TIER_VOLUME: Record<Tier, number> = { low: 0.5, mid: 0.55, high: 0.6 }

const FADE_MS = 400

/** Moves `audio.volume` to `to` in small steps, then calls `done`. Returns a cancel function. */
function fade(audio: HTMLAudioElement, to: number, done?: () => void) {
  const from = audio.volume
  const start = performance.now()
  const timer = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / FADE_MS)
    audio.volume = from + (to - from) * k
    if (k === 1) {
      clearInterval(timer)
      done?.()
    }
  }, 30)
  return () => clearInterval(timer)
}

/** Plays a sound, ignoring the error a browser raises before the first user gesture. */
function play(audio: HTMLAudioElement) {
  audio.play().catch(() => {})
}

/**
 * Game sound: an ambiance loop for the whole match, and one track per dance at the end of a round
 * (3 tiers, from weak to strong hands). Follows the same cues as the 3D arena.
 */
export function useGameAudio({ showKey, show }: ArenaInputs) {
  const muted = useSoundStore((state) => state.muted)
  const ambiance = useRef<HTMLAudioElement | null>(null)
  const dances = useRef<Record<Tier, HTMLAudioElement> | null>(null)

  // Created once: the browser keeps the files cached for the whole match.
  useEffect(() => {
    const loop = new Audio(AMBIANCE_URL)
    loop.loop = true
    loop.volume = AMBIANCE_VOLUME
    ambiance.current = loop
    dances.current = {
      low: new Audio('/audio/dance-low.m4a'),
      mid: new Audio('/audio/dance-mid.m4a'),
      high: new Audio('/audio/dance-high.m4a'),
    }
    for (const audio of Object.values(dances.current)) audio.preload = 'auto'
    return () => {
      loop.pause()
      for (const audio of Object.values(dances.current ?? {})) audio.pause()
      ambiance.current = null
      dances.current = null
    }
  }, [])

  // Ambiance: on unless muted. Without a user gesture yet (page reloaded), wait for the first tap.
  useEffect(() => {
    const loop = ambiance.current
    if (!loop) return
    if (muted) {
      loop.pause()
      for (const audio of Object.values(dances.current ?? {})) audio.pause()
      return
    }
    play(loop)
    const retry = () => play(loop)
    document.addEventListener('pointerdown', retry, { once: true })
    return () => document.removeEventListener('pointerdown', retry)
  }, [muted])

  // Dances: one track per cue, started at the cue time and faded out at the end of the clip.
  useEffect(() => {
    if (showKey === 0 || muted) return
    const timers: ReturnType<typeof setTimeout>[] = []
    const cancels: (() => void)[] = []
    for (const cue of show) {
      if (!cue.dance) continue
      const dance = cue.dance
      timers.push(
        setTimeout(() => {
          const track = dances.current?.[DANCE_TIER[dance]]
          const loop = ambiance.current
          if (!track || !loop) return
          track.currentTime = 0
          // Fade in, so the dance takes over from the ambiance instead of cutting in
          track.volume = 0
          play(track)
          cancels.push(fade(track, TIER_VOLUME[DANCE_TIER[dance]]))
          cancels.push(fade(loop, AMBIANCE_DUCKED))
          timers.push(
            setTimeout(
              () => {
                cancels.push(fade(track, 0, () => track.pause()))
                cancels.push(fade(loop, AMBIANCE_VOLUME))
              },
              DANCE_SECONDS[dance] * 1000 - FADE_MS
            )
          )
        }, cue.startMs)
      )
    }
    return () => {
      for (const t of timers) clearTimeout(t)
      for (const cancel of cancels) cancel()
      for (const audio of Object.values(dances.current ?? {})) audio.pause()
      if (ambiance.current) ambiance.current.volume = AMBIANCE_VOLUME
    }
  }, [showKey]) // eslint-disable-line react-hooks/exhaustive-deps
}
