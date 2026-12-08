import * as THREE from 'three'
import type { Motion } from './state'
import { BLUE, RED, YELLOW } from './config'

export interface ArenaLights {
  standWash: THREE.SpotLight
  spotBlue: THREE.SpotLight
  spotRed: THREE.SpotLight
  spotTop: THREE.SpotLight
  strobe: THREE.PointLight
}

function createSideSpot(color: number): THREE.SpotLight {
  return new THREE.SpotLight(color, 60, 30, 0.5, 0.6, 1.2)
}

function createTopSpot(): THREE.SpotLight {
  const spot = new THREE.SpotLight(0xffffff, 80, 30, 0.45, 0.5, 1.2)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  return spot
}

type Vec3 = [number, number, number]

function place(spot: THREE.SpotLight, pos: Vec3, target: Vec3) {
  spot.position.set(...pos)
  spot.target.position.set(...target)
}

export function createLights(scene: THREE.Scene): ArenaLights {
  scene.add(new THREE.HemisphereLight(0x8899aa, 0x222222, 1.1))
  const standWash = new THREE.SpotLight(0xfff1d0, 40, 60, 1.0, 0.8, 0.6)
  const spotBlue = createSideSpot(BLUE)
  const spotRed = createSideSpot(RED)
  const spotTop = createTopSpot()
  const strobe = new THREE.PointLight(0xffffff, 0, 40, 1)

  place(standWash, [0, 16, 14], [0, 3, -12])
  place(spotBlue, [-7, 9, 5], [-2, 0, 0])
  place(spotRed, [7, 9, 5], [2, 0, 0])
  place(spotTop, [0, 12, 2], [0, 0, 0])
  strobe.position.set(0, 8, -6)

  for (const spot of [standWash, spotBlue, spotRed, spotTop]) scene.add(spot, spot.target)
  scene.add(strobe)
  return { standWash, spotBlue, spotRed, spotTop, strobe }
}

export function updateLights(lights: ArenaLights, level: number, motion: Motion) {
  lights.spotTop.intensity = 40 + level * 25
  lights.standWash.intensity = 30 + level * 22
  lights.spotTop.color.setHex(level >= 3 ? YELLOW : 0xffffff)
  lights.strobe.intensity = level > 3.5 && !motion.reduced && Math.random() < 0.08 ? 60 : 0
}
