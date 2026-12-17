import * as THREE from 'three'
import { INK ,YELLOW} from './config'
import { disposeSceneResources } from './materials'
import { createRing } from './ring'
import { createLights, updateLights } from './lights'
import {
  createArenaState, createMotion, recordBurst, setAuraTarget, setTargetLevel, smoothState, sinceBurst,
} from './state'

import { createFighters, updateFighters, equipDancers, updateDancers } from './fighter'
import { startDance, stopDancer } from './dancer'
import type { ShowCue } from './use-arena'
import { createCrowd, updateCrowd } from './crowd'

export interface Arena {
  resize(w: number, h: number): void
  dispose(): void
  /** Joue les étapes du spectacle de fin de manche, chacune à son heure. */
  perform(cues: ShowCue[]): void
  /** Nouvelle manche : auras et public retombent, la file est vidée. */
  resetShow(): void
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

  // Les étapes à venir, avec leur heure sur l'horloge de la scène.
  let queue: { at: number; cue: ShowCue }[] = []

  function play({ player, dance, aura, level }: ShowCue) {
    setAuraTarget(state, player, aura)
    setTargetLevel(state, level)
    recordBurst(state, player, clock.elapsedTime)
    if (dance) startDance(fighters[player].dancer, dance)
  }

  let raf = 0
  function frame() {
    raf = requestAnimationFrame(frame)
    const rawDt = clock.getDelta()
    const dt = Math.min(rawDt, MAX_DT)
    while (queue.length && queue[0].at <= clock.elapsedTime) play(queue.shift()!.cue)
    smoothState(state, dt)
    const t = clock.elapsedTime
    updateFighters(fighters, state, t, sinceBurst(state, t), motion)
    // Les danses suivent le temps réel : leur durée doit coller à DANCE_SECONDS (le serveur attend ça).
    updateDancers(fighters, rawDt)
    updateLights(lights, state.level, motion)
    updateCrowd(crowd, t, state.level, motion)
    renderer.render(scene, camera)
  }
  frame()

  return {
    perform(cues) {
      const now = clock.elapsedTime
      queue = cues.map((cue) => ({ at: now + cue.startMs / 1000, cue })).sort((a, b) => a.at - b.at)
    },
    resetShow() {
      queue = []
      setTargetLevel(state, 0)
      setAuraTarget(state, 0, 0)
      setAuraTarget(state, 1, 0)
    },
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
