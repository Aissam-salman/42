import * as THREE from 'three'
import { GAP, SEAT_WIDTH, STANDS } from './config'
import { std } from './materials'

const ARC = Math.PI * 2 - GAP * 2

export function createStands(): THREE.Mesh {
  const stands = new THREE.Mesh(
    new THREE.LatheGeometry(standsProfile(), 96, GAP, ARC),
    std(0x121212, { roughness: 1, side: THREE.DoubleSide }),
  )
  stands.position.y = 0.002
  stands.receiveShadow = true
  return stands
}

function standsProfile(): THREE.Vector2[] {
  const { tiers, r0, depth, rise } = STANDS
  const profile: THREE.Vector2[] = [new THREE.Vector2(r0 - depth / 2, 0)]
  for (let k = 0; k < tiers; k++) {
    const inner = r0 + k * depth - depth / 2
    if (k > 0) profile.push(new THREE.Vector2(inner, (k - 1) * rise), new THREE.Vector2(inner, k * rise))
    profile.push(new THREE.Vector2(inner + depth, k * rise))
  }
  const last = profile[profile.length - 1]
  profile.push(new THREE.Vector2(last.x, 0))
  return profile
}

export interface Spectator {
  x: number
  z: number
  y: number
  rot: number
  phase: number
  speed: number
  hype: number
}

export function placeSpectators(rng: () => number): Spectator[] {
  const spectators: Spectator[] = []
  for (let k = 0; k < STANDS.tiers; k++) {
    const R = STANDS.r0 + k * STANDS.depth
    const y = k * STANDS.rise
    const count = Math.floor((ARC * R) / SEAT_WIDTH)
    for (let i = 0; i < count; i++) spectators.push(placeSpectator(rng, R, y, i, count))
  }
  return spectators
}

function placeSpectator(rng: () => number, R: number, y: number, i: number, count: number): Spectator {
  const th = GAP + ((i + 0.5) / count) * ARC + (rng() - 0.5) * 0.02
  const r = R + (rng() - 0.5) * 0.3
  return {
    x: Math.sin(th) * r, z: Math.cos(th) * r, y, rot: th,
    phase: rng() * Math.PI * 2, speed: 0.8 + rng() * 0.5, hype: rng(),
  }
}
