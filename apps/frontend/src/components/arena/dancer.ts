import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { CLIPS_URL, DANCE_REPEAT, IDLE_CLIP, MODEL_SCALE, FADE } from './config'
import { DANCE_CLIP, DANCE_IDS, DANCE_SECONDS, type DanceId } from './dances'
import { addOutlines, toToon } from './toon'

export type DancerSource = Pick<GLTF, 'scene' | 'animations'>

const PLAYER_TINTED = ['volt_blue', 'volt_led', 'toon_accent']

// Un corps par joueur, mais les clips sont partagés : même squelette mixamo, on ne les charge qu'une fois.
export function loadDancerModels(urls: readonly string[], onLoad: (index: number, src: DancerSource) => void): void {
  const loader = new GLTFLoader()
  const clips = loader.loadAsync(CLIPS_URL)
  urls.forEach((url, i) => {
    Promise.all([loader.loadAsync(url), clips])
      .then(([body, c]) => onLoad(i, { scene: body.scene, animations: c.animations }))
      // Model failed to load: keep the silhouette, without noise in the console
      .catch(() => {})
  })
}

function cloneModel(scene: THREE.Object3D, color: number): THREE.Object3D {
  const model = SkeletonUtils.clone(scene)
  model.scale.setScalar(MODEL_SCALE)
  model.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const mat = toToon(mesh.material as THREE.MeshStandardMaterial)

    if (PLAYER_TINTED.includes(mat.name)) {
      mat.color.setHex(color)
      if (mat.name === 'volt_led') mat.emissive.setHex(color)
    }
    mesh.material = mat
    mesh.castShadow = true
    mesh.frustumCulled = false
  })
  addOutlines(model)
  return model
}

export interface Dancer {
  mixer: THREE.AnimationMixer
  idle: THREE.AnimationAction
  dances: Map<DanceId, THREE.AnimationAction>
  current: THREE.AnimationAction | null
}

export function attachDancer(body: THREE.Group, src: DancerSource, color: number): Dancer {
  const model = cloneModel(src.scene, color)
  body.children.forEach((c) => { c.visible = false })
  body.add(model)
  return createDancer(model, src.animations)
}

function createDancer(model: THREE.Object3D, clips: THREE.AnimationClip[]): Dancer {

  const mixer = new THREE.AnimationMixer(model)
  const idle = mixer.clipAction(findClip(clips, IDLE_CLIP))
  const dances = new Map<DanceId, THREE.AnimationAction>()

  for (const id of DANCE_IDS) {
    const clip = findClip(clips, DANCE_CLIP[id])
    // Le serveur attend DANCE_SECONDS avant la manche suivante : un clip plus long serait coupé.
    if (import.meta.env.DEV && Math.abs(clip.duration - DANCE_SECONDS[id]) > 0.1)
      console.warn(`[arena] « ${DANCE_CLIP[id]} » dure ${clip.duration.toFixed(2)} s, DANCE_SECONDS dit ${DANCE_SECONDS[id]} s`)
    const action = mixer.clipAction(clip)
    action.setLoop(THREE.LoopRepeat, DANCE_REPEAT)
    action.clampWhenFinished = true
    dances.set(id, action)
  }
  idle.play()

  const dancer: Dancer = { mixer, idle, dances, current: null }
  mixer.addEventListener('finished', (e) => {
    if (e.action === dancer.current) returnToIdle(dancer)
  })
  return dancer
}

function findClip(clips: THREE.AnimationClip[], name: string): THREE.AnimationClip {
  const clip = THREE.AnimationClip.findByName(clips, name)
  if (!clip) throw new Error(`clip « ${name} » absent`)
  return clip
}

function returnToIdle(d: Dancer): void {
  d.idle.reset().fadeIn(FADE * 2).play()
  d.current?.fadeOut(FADE * 2)
  d.current = null
}

export function startDance(d: Dancer | undefined, id: DanceId): boolean {
  const next = d?.dances.get(id)
  if (!d || !next) return false
  const prev = d.current
  next.reset().setEffectiveWeight(1).fadeIn(FADE).play()
  if (prev && prev !== next) prev.fadeOut(FADE)
  d.idle.fadeOut(FADE)
  d.current = next
  return true
}

export function updateDancer(d: Dancer | undefined, dt: number): void {
  d?.mixer.update(dt)
}

export function stopDancer(d: Dancer | undefined): void {
  d?.mixer.stopAllAction()
}
