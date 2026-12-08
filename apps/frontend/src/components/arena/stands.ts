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
