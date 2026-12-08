import * as THREE from 'three'
import { INK } from './config'
import { disposeSceneResources } from './materials'
import { createRing } from './ring'
import { createLights, updateLights } from './lights'
import {
  createArenaState, createMotion, recordBurst, setAuraTarget, setTargetLevel, smoothState, sinceBurst,
  type Player,
} from './state'

import { createFighters, updateFighters } from './fighter'

export interface Arena {
  resize(w: number, h: number): void
  dispose(): void
  setLevel(level: number): void
  setAura(player: Player, v: number): void
  burst(player: Player): void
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
  scene.fog = new THREE.Fog(INK, 24, 48)

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(0, 4.6, 10)
  camera.lookAt(0, 1.6, 0)

  const lights = createLights(scene)
  createRing(scene)
  const fighters = createFighters(scene)
  const clock = new THREE.Clock()
  const state = createArenaState()
  const motion = createMotion(reducedMotion)

  let raf = 0
  function frame() {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(clock.getDelta(), MAX_DT)
    smoothState(state, dt)
    const t = clock.elapsedTime
    updateFighters(fighters, state, t, sinceBurst(state, t), motion)
    updateLights(lights, state.level, motion)
    renderer.render(scene, camera)
  }
  frame()

  return {
    setLevel(l) { setTargetLevel(state, l) },
    setAura(p, a) { setAuraTarget(state, p, a) },
    burst(p) { recordBurst(state, p, clock.elapsedTime) },
    resize(w, h) {
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    },
    dispose() {
      cancelAnimationFrame(raf)
      disposeSceneResources(scene)
      renderer.dispose()
    },
  }
}
