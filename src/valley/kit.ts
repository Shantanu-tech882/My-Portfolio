import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Parent = T.Object3D
type Paint = string | T.Material
export const xyz = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  parent.add(node)
  node.position.set(x, y, z)
  return node
}
export function mesh(parent: Parent, shape: T.BufferGeometry, color: Paint, x = 0, y = 0, z = 0) {
  const mat = typeof color === 'string' ? new T.MeshStandardMaterial({ color, roughness: 0.81 }) : color
  const node = new T.Mesh(shape, mat)
  node.position.set(x, y, z)
  parent.add(node)
  node.castShadow = !mat.transparent
  node.receiveShadow = true
  return node
}
export function box(
  p: Parent,
  c: Paint,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function orb(
  p: Parent,
  c: Paint,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const o = mesh(p, new T.SphereGeometry(1, 16, 12), c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cylinder(
  p: Parent,
  c: Paint,
  r: number,
  r2: number,
  h: number,
  x: number,
  y: number,
  z: number,
  n = 14,
) {
  return mesh(p, new T.CylinderGeometry(r, r2, h, n), c, x, y, z)
}
export function hoop(p: Parent, c: Paint, r: number, tube: number, x: number, y: number, z: number) {
  return mesh(p, new T.TorusGeometry(r, tube, 8, 30), c, x, y, z)
}
export function beam(p: Parent, c: Paint, r: number, a: number[], b: number[], r2 = r, n = 10) {
  const v = xyz(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const part = cylinder(p, c, r2, r, v.length(), a[0] + v.x / 2, a[1] + v.y / 2, a[2] + v.z / 2, n)
  part.quaternion.setFromUnitVectors(xyz(0, 1, 0), v.normalize())
  return part
}
export function rope(p: Parent, c: Paint, points: number[][], radius: number) {
  const line = new T.CatmullRomCurve3(points.map(([x, y, z]) => xyz(x, y, z)))
  return mesh(p, new T.TubeGeometry(line, points.length * 4, radius, 6), c)
}
// Collapse rigid coloured parts into a single draw. Preserve pivots by batching
// each moving joint separately before it is attached to its parent.
export function bake(p: T.Group, shadows = true) {
  const pieces: T.BufferGeometry[] = []
  p.updateWorldMatrix(true, true)
  const inverse = p.matrixWorld.clone().invert()
  const remove: T.Mesh[] = []
  p.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      Array.isArray(o.material) ||
      !(o.material instanceof T.MeshStandardMaterial) ||
      o.material.map ||
      o.material.transparent ||
      o.material.vertexColors ||
      o.material.emissive.getHex()
    )
      return
    if (o.userData.flexible) return
    const g: T.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
    g.deleteAttribute('uv')
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) o.material.color.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(g)
    remove.push(o)
  })
  if (!pieces.length) return
  const geo = mergeGeometries(pieces, false)
  for (const part of remove) {
    part.removeFromParent()
    part.geometry.dispose()
    ;(part.material as T.Material).dispose()
  }
  const obj = mesh(
    p,
    geo,
    new T.MeshStandardMaterial({ roughness: 0.79, vertexColors: true, side: T.DoubleSide }),
  )
  obj.castShadow = shadows
  pieces.forEach((g) => g.dispose())
  return obj
}
export function bitmap(w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function softTexture() {
  return bitmap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'white')
    g.addColorStop(0.38, 'rgba(255,255,255,.6)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function contact(parent: Parent, map: T.Texture, w: number, h: number, alpha: number, y = 0) {
  const shade = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      color: 0x0e181c,
      map,
      transparent: true,
      depthWrite: false,
      opacity: alpha,
    }),
    0,
    y,
    0,
  )
  shade.rotation.x = -Math.PI / 2
  return shade
}
