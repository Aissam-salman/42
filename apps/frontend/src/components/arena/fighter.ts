import * as THREE from 'three'
import { seededRandom } from '@api-starter-kit/engine'
import { INK, FIGHTERS, type FighterSpec, AURA_IDLE } from './config'
import { AURA_FADE, std } from './materials'
import type { Motion, ArenaState, Player } from './state'
import { attachDancer, loadDancerModel, updateDancer, type Dancer } from './dancer'

export interface Fighter {
  root: THREE.Group
  body: THREE.Group
  armL: THREE.Mesh
  armR: THREE.Mesh
  shells: THREE.Mesh[]
  particles: THREE.Points
  light: THREE.PointLight
  timeOffset: number
  dancer?: Dancer
}

export type Fighters = readonly [Fighter, Fighter]

function createSilhouette(color: number) {
  const body = new THREE.Group()
  const mat = std(color)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 16), mat)
  torso.position.y = 1.05
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), std(0xf2d0b5))
  head.position.y = 2.1
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.6, 4, 10)
  const legL = new THREE.Mesh(legGeo, std(INK))
  const legR = legL.clone()
  legL.position.set(-0.18, 0.35, 0)
  legR.position.set(0.18, 0.35, 0)
  const armGeo = new THREE.CapsuleGeometry(0.12, 0.65, 4, 10)
  armGeo.translate(0, -0.4, 0)
  const armL = new THREE.Mesh(armGeo, mat)
  const armR = new THREE.Mesh(armGeo, mat)
  armL.position.set(-0.55, 1.55, 0)
  armR.position.set(0.55, 1.55, 0)
  body.add(torso, head, legL, legR, armL, armR)
  body.traverse((o) => { o.castShadow = true })
  return { body, armL, armR }
}

function createShell(color: number, i: number): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.95 + i * 0.25, 0.55 + i * 0.15, 2.8 + i * 0.4, 28, 1, true)
  geo.translate(0, 1.4 + i * 0.2, 0)
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, depthWrite: false, alphaMap: AURA_FADE,
  }))
}

const PARTICLES = 160

function createParticles(color: number, seed: number): THREE.Points {
  const pos = new Float32Array(PARTICLES * 3)
  const rng = seededRandom(seed)
  for (let i = 0; i < PARTICLES; i++) {
    const a = rng() * Math.PI * 2
    const r = 0.5 + rng() * 0.8
    pos.set([Math.cos(a) * r, rng() * 3.5, Math.sin(a) * r], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color, size: 0.09, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }))
}

function createAura(color: number, seed: number) {
  const aura = new THREE.Group()
  const shells = [0, 1, 2].map((i) => createShell(color, i))
  const particles = createParticles(color, seed)
  aura.add(...shells, particles)
  return { aura, shells, particles }
}

function createFighter(spec: FighterSpec, index: number): Fighter {
  const root = new THREE.Group()
  const { body, armL, armR } = createSilhouette(spec.color)
  const { aura, shells, particles } = createAura(spec.auraColor, 11 + index)
  const light = new THREE.PointLight(spec.auraColor, 0, 8, 1.5)
  light.position.y = 1.6
  root.add(body, aura, light)
  root.position.set(...spec.pos)
  root.rotation.y = spec.rotY
  return { root, body, armL, armR, shells, particles, light, timeOffset: spec.timeOffset }
}

export function createFighters(scene: THREE.Scene): Fighters {
  const fighters = [createFighter(FIGHTERS[0], 0), createFighter(FIGHTERS[1], 1)] as const
  scene.add(fighters[0].root, fighters[1].root)
  return fighters
}

export function equipDancers(fighters: Fighters, isDisposed: () => boolean) {
  loadDancerModel((src) => {
    if (isDisposed()) return
    for (const f of fighters) {
      f.dancer = attachDancer(f.body, src, f.root === fighters[0].root ? FIGHTERS[0].color : FIGHTERS[1].color)
      f.dancer.mixer.update(f.timeOffset)
    }
  })
}

export function updateDancers(fighters: Fighters, dt: number) {
  for (const f of fighters) updateDancer(f.dancer, dt)
}

const PARTICLE_TOP = 3.6

function animateSilhouette(f: Fighter, t: number, power: number, jump: number) {
  f.body.position.y = Math.sin(t * 2) * 0.03 + jump
  const lift = THREE.MathUtils.lerp(0.15, 2.7, Math.min(1, power * 1.3))
  f.armL.rotation.z = -lift + Math.sin(t * 3) * 0.05
  f.armR.rotation.z = lift - Math.sin(t * 3) * 0.05
}

function animateShells(shells: THREE.Mesh[], t: number, power: number) {
  shells.forEach((s, i) => {
    const mat = s.material as THREE.MeshBasicMaterial
    mat.opacity = power * (0.22 - i * 0.05) * (0.85 + Math.sin(t * 6 + i) * 0.15)
    s.rotation.y = t * (0.6 + i * 0.4) * (i % 2 ? -1 : 1)
    s.scale.setScalar(0.6 + power * 0.7)
  })
}


function animateParticles(particles: THREE.Points, power: number, motion: Motion) {
  const pm = particles.material as THREE.PointsMaterial
  pm.opacity = Math.min(1, power * 1.4)
  pm.size = 0.06 + power * 0.08
  const pos = particles.geometry.getAttribute('position') as THREE.BufferAttribute
  const speed = (0.01 + power * 0.06) * motion.scale
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + speed
    pos.setY(i, y > PARTICLE_TOP ? 0 : y)
  }
  pos.needsUpdate = true
}

const JUMP_TIME = 0.6

function burstJump(state: ArenaState, since: number, motion: Motion): number {
  if (since >= JUMP_TIME) return 0
  return Math.sin((since / JUMP_TIME) * Math.PI) * 0.6 * (0.4 + state.auraNow[state.burstP]) * motion.scale
}

export function updateFighters(fighters: Fighters, state: ArenaState, t: number, since: number, motion: Motion) {

    const jump = burstJump(state, since, motion)
    fighters.forEach((f, i) => {
    const player = i as Player
    const power = Math.max(AURA_IDLE, state.auraNow[player])

    if (f.dancer)
      f.body.position.y = 0
    else
      animateSilhouette(f, t + f.timeOffset, power, state.burstP === player ? jump : 0)
    animateShells(f.shells, t + f.timeOffset, power)
    animateParticles(f.particles, power, motion)
    f.light.intensity = power * 12
  })
}
