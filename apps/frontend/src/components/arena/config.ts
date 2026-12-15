export const BLUE = 0x1b8fd6
export const RED = 0xe2264d
export const YELLOW = 0xffd23f
export const INK = 0x111111

export const REDUCED_MOTION_SCALE = 0.25

export const CROWD_THRESHOLDS = [20, 45, 75, 110] as const

const modelUrl = (name: string) => `${import.meta.env.BASE_URL}models/${name}.glb`

export interface FighterSpec {
  model: string
  color: number
  auraColor: number
  pos: [number, number, number]
  rotY: number
  timeOffset: number
}

export const FIGHTERS: readonly [FighterSpec, FighterSpec] = [
  { model: modelUrl('rappeur'), color: BLUE, auraColor: YELLOW, pos: [-2.9, 0.3, 0.5], rotY: Math.PI / 2.4, timeOffset: 0 },
  { model: modelUrl('hackeuse'), color: RED, auraColor: RED, pos: [2.9, 0.3, 0.5], rotY: -Math.PI / 2.4, timeOffset: 1.3 },
]

export const AURA_IDLE = 0.1

export const GAP = 1.05
export const STANDS = { tiers: 6, r0: 8, depth: 1.5, rise: 0.65 } as const
export const SEAT_WIDTH = 0.78

export interface CrowdParams {
  amp: number
  speed: number
  raised: number
}

export const CROWD: readonly CrowdParams[] = [
  { amp: 0.03, speed: 1.2, raised: 0 },
  { amp: 0.08, speed: 2.2, raised: 0.1 },
  { amp: 0.18, speed: 3.2, raised: 0.35 },
  { amp: 0.32, speed: 4.4, raised: 0.7 },
  { amp: 0.5, speed: 5.6, raised: 1 },
]

export const CROWD_SEED = 7

export const CLIPS_URL = modelUrl('all_dances')
export const IDLE_CLIP = 'idle'
export const DANCE_REPEAT = 1
export const MODEL_SCALE = 1.2
export const FADE = 0.25

export const OUTLINE_COLOR = 0x16162f
export const OUTLINE_WIDTH = 0.0022
export const TOON_STEPS = [40, 68, 92] as const
