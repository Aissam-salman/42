import { REDUCED_MOTION_SCALE } from './config'

export type Player = 0 | 1

export interface ArenaState {
  targetLevel: number
  level: number
  auraTarget: [number, number]
  auraNow: [number, number]
  burstT: number
  burstP: Player
}

export function createArenaState(): ArenaState {
  return { targetLevel: 0, level: 0, auraTarget: [0, 0], auraNow: [0, 0], burstT: -10, burstP: 0 }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function setTargetLevel(state: ArenaState, level: number) {
  state.targetLevel = clamp(level, 0, 4)
}

export function setAuraTarget(state: ArenaState, player: Player, aura: number) {
  state.auraTarget[player] = clamp(aura, 0, 1)
}

export function recordBurst(state: ArenaState, player: Player, t: number) {
  state.burstP = player
  state.burstT = t
}

export function smoothState(state: ArenaState, dt: number) {
  state.level += (state.targetLevel - state.level) * Math.min(1, dt * 3)
  for (const i of [0, 1] as const) {
    state.auraNow[i] += (state.auraTarget[i] - state.auraNow[i]) * Math.min(1, dt * 2.5)
  }
}

export function sinceBurst(state: ArenaState, t: number) {
  return t - state.burstT
}

export interface Motion {
  reduced: boolean
  scale: number
}

export function createMotion(reduced: boolean): Motion {
  return { reduced, scale: reduced ? REDUCED_MOTION_SCALE : 1 }
}
