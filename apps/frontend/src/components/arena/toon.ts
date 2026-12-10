import * as THREE from 'three'
import { OUTLINE_COLOR, OUTLINE_WIDTH, TOON_STEPS } from './config'

let gradient: THREE.DataTexture | undefined

function toonGradient(): THREE.DataTexture {
  if (gradient) return gradient
  const data = new Uint8Array(TOON_STEPS.flatMap((v) => [v, v, v, 255]))
  gradient = new THREE.DataTexture(data, TOON_STEPS.length, 1, THREE.RGBAFormat)
  gradient.minFilter = THREE.NearestFilter
  gradient.magFilter = THREE.NearestFilter
  gradient.generateMipmaps = false
  gradient.needsUpdate = true
  return gradient
}

export function toToon(src: THREE.MeshStandardMaterial): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    name: src.name,
    color: src.color,
    map: src.map,
    emissive: src.emissive,
    emissiveMap: src.emissiveMap,
    gradientMap: toonGradient(),
    side: src.side,
    transparent: src.transparent,
    opacity: src.opacity,
  })
}

let outline: THREE.MeshBasicMaterial | undefined

function outlineMaterial(): THREE.MeshBasicMaterial {
  if (outline) return outline
  const mat = new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR, side: THREE.BackSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutline = { value: OUTLINE_WIDTH }
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uOutline;\nvoid main() {')
      .replace(
        '#include <skinning_vertex>',
        `#include <skinning_vertex>
        float camDist = -(modelViewMatrix * vec4(transformed, 1.0)).z;
        transformed += normalize(objectNormal) * uOutline * camDist / length(modelMatrix[0].xyz);`,
      )
  }
  outline = mat
  return mat
}

export function addOutlines(model: THREE.Object3D): void {
  const meshes: THREE.SkinnedMesh[] = []
  model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh
    if (mesh.isSkinnedMesh) meshes.push(mesh)
  })
  for (const mesh of meshes) {
    const hull = new THREE.SkinnedMesh(mesh.geometry, outlineMaterial())
    hull.position.copy(mesh.position)
    hull.quaternion.copy(mesh.quaternion)
    hull.scale.copy(mesh.scale)
    hull.bind(mesh.skeleton, mesh.bindMatrix)
    hull.frustumCulled = false
    mesh.parent?.add(hull)
  }
}
