import * as THREE from 'three'
import { INK ,YELLOW} from './config'
import { disposeSceneResources } from './materials'
import { createRing } from './ring'
import { createLights, updateLights } from './lights'
import {
  createArenaState, createMotion, recordBurst, setAuraTarget, setTargetLevel, smoothState, sinceBurst,
  type Player,
} from './state'

import { createFighters, updateFighters, equipDancers, updateDancers } from './fighter'
import { startDance, stopDancer } from './dancer'
import type { DanceId } from './dances'
import { createCrowd, updateCrowd } from './crowd'

export interface Arena {
  resize(w: number, h: number): void
  dispose(): void
  setLevel(level: number): void
  setAura(player: Player, v: number): void
  burst(player: Player): void
  dance(player: Player, id: DanceId): void
}

const MAX_DT = 0.05

function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  return renderer
}

export function createArena(canvas: HTMLCanvasElement, reducedMotion: boolean): Arena {
  const renderer = createRenderer(canvas)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(INK)
  scene.fog = new THREE.Fog(YELLOW, 24, 48)

  const camera = new THREE.PerspectiveCamera(45, 1, 0.6, 100)

  camera.position.set(0, 4.6, 10)
  camera.lookAt(0, 1.6, 0)

  const lights = createLights(scene)
  createRing(scene)
  const crowd = createCrowd(scene)
  const fighters = createFighters(scene)
  const clock = new THREE.Clock()
  const state = createArenaState()
  const motion = createMotion(reducedMotion)
  let disposed = false
  equipDancers(fighters, () => disposed)

  let raf = 0
  function frame() {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(clock.getDelta(), MAX_DT)
    smoothState(state, dt)
    const t = clock.elapsedTime
    updateFighters(fighters, state, t, sinceBurst(state, t), motion)
    updateDancers(fighters, dt)
    updateLights(lights, state.level, motion)
    updateCrowd(crowd, t, state.level, motion)
    renderer.render(scene, camera)
  }
  frame()

  return {
    setLevel(l) { setTargetLevel(state, l) },
    setAura(p, a) { setAuraTarget(state, p, a) },
    burst(p) { recordBurst(state, p, clock.elapsedTime) },
    dance(p, id) { startDance(fighters[p].dancer, id) },
    resize(w, h) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    dispose() {
      cancelAnimationFrame(raf)
      disposed = true
      for (const f of fighters) stopDancer(f.dancer)
      disposeSceneResources(scene)
      renderer.dispose()
    },
  }
}
