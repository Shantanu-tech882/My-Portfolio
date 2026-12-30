// All dimensions are in metres. +X is east. North points down the negative Z axis.
export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const mix = (a: number, b: number, f: number) => a + (b - a) * f
export const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const damp = (a: number, b: number, k: number, dt: number) => mix(a, b, 1 - Math.exp(-k * dt))
export const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export type Point = { x: number; z: number }
export const bearing = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const { sin, cos, abs } = Math
export const dockX = -2.45
export const berth = 37.2
export const deck = 0.91
export const atPier = (x: number, z: number) =>
  abs(x - dockX) <= 1.39 && abs(z) >= 34.2 && abs(z) < 48.5
// The two channels meet in a wider pool at the foot of the falls.
export function coast(x: number, side: number) {
  const blend = smooth(6, 38, abs(x))
  const bend = blend * (13 * sin(x * 0.038) + 3.1 * sin(x * 0.119))
  const width = 43 + blend * (6.2 * sin(x * 0.066) + 3.2 * sin(x * 0.154) + 7 * cos(x * 0.022))
  return bend + side * width
}
export const bank = (x: number, z: number) => (z < 0 ? coast(x, -1) - z : z - coast(x, 1))
export const riverY = (x: number, z: number, t: number) =>
  0.054 * sin(0.85 * x + 0.44 * z + t * 1.75) +
  0.035 * sin(0.53 * z - 0.27 * x - t * 1.15) +
  0.014 * cos(2.11 * x + 1.37 * z + t * 2.4)
export const falls = { x: -34, z: coast(-34, -1) }
export const homes = [
  { x: 18, z: -55, yaw: -0.24 },
  { x: 27, z: -55, yaw: 0.32 },
  { x: 23, z: -65, yaw: -0.11 },
  { x: -20, z: -65, yaw: 0.27 },
  { x: 78, z: -127, yaw: 0.2 },
  { x: 90, z: -129, yaw: -0.2 },
  { x: -18, z: 62, yaw: 2.7 },
  { x: 31, z: 78, yaw: 3.1 },
  { x: 40, z: 80, yaw: 2.7 },
  { x: -83, z: -96, yaw: 0.75 },
  { x: 139, z: -112, yaw: 0.5 },
]
export const extent = 192,
  depth = 174,
  stride = 2 * extent + 1
export const pathNodes = [
  [-2.45, -43, 0.46],
  [-2.45, -53, 1.65],
  [-2.45, -62, 2.25],
  [2, -72, 3.4],
  [14, -80, 5.35],
  [29, -84, 7.7],
  [36, -84, 8.05],
  [48, -84, 8.05],
  [59, -87, 9.45],
  [72, -96, 12.2],
  [81, -107, 14.85],
  [94, -111, 17.45],
  [107, -106, 19.8],
  [117, -95, 22.05],
  [119, -84, 24.1],
  [112, -73, 25.7],
  [103, -67, 26.65],
  [97, -65, 26.8],
]
const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * b - a - 3 * c + d)))
export const road = pathNodes
  .slice(0, -1)
  .flatMap((b, i) =>
    Array.from({ length: 18 }, (_, j) => {
      const a = pathNodes[Math.max(0, i - 1)],
        c = pathNodes[i + 1],
        d = pathNodes[Math.min(i + 2, pathNodes.length - 1)]
      const [x, z, y] = b.map((v, k) => cubic(a[k], v, c[k], d[k], j / 18))
      return { x, z, y: x > 35 && x < 49 ? 8.05 : y }
    }),
  )
  .concat([{ x: 97, z: -65, y: 26.8 }])
export const roadLengths = road.map(() => 0)
for (let i = 1; i < road.length; i++) roadLengths[i] = roadLengths[i - 1] + range(road[i], road[i - 1])
export const bridge = (x: number, z: number) => x >= 34.8 && x <= 49.2 && abs(z + 84) < 3.8
export const stops = [
  { name: 'Pine Bridge', i: 6 * 18 + 10 },
  { name: 'High Meadow', i: 11 * 18 },
  { name: 'Sunset Point', i: road.length - 1 },
]
export function nearestRoad(x: number, z: number) {
  let best = Infinity,
    index = 0
  for (let i = 0; i < road.length; i++) {
    const r = road[i],
      ds = (r.x - x) ** 2 + (r.z - z) ** 2
    if (ds < best) {
      best = ds
      index = i
    }
  }
  return { index, dist: Math.sqrt(best) }
}
function natural(x: number, z: number) {
  const d = bank(x, z),
    north = z < 0
  if (d < 0) return Math.max(-5, d * 0.57)
  const noise =
    sin(x * 0.091 + z * 0.127) * cos(z * 0.082 - x * 0.049) +
    0.43 * sin(x * 0.28 + z * 0.18) +
    0.17 * sin(x * 0.73 + z * 0.443) +
    0.08 * cos(x * 1.57 - z)
  let h = 0.128 * d + noise * 0.58 + 0.12
  h += (north ? 1 : 1.3) * smooth(13, 72, d) * (5 + 3.8 * sin(x * 0.048 + z * 0.04) + noise * 1.8)
  h += smooth(0, 29, d) * (5.2 + noise) * smooth(35, 63, abs(x))
  if (north) {
    h += smooth(2, 12, d) * (17 + noise * 1.9) * Math.exp(-(((x + 36) / 13) ** 2))
    h += smooth(0, 20, d) * (4 + noise) * smooth(47, 57, x)
    h += smooth(67, 99, x) * (13 + 1.3 * noise) * smooth(2, 21, d) * smooth(-128, -73, z)
    h += smooth(3, 12, d) * smooth(71, 115, -x) * (7 + noise * 2)
    h -= Math.exp(-(((x - 42) / 3) ** 2)) * smooth(0, 18, d) * 0.9
  }
  const edge = smooth(90, 169, Math.max(abs(z), abs(x) * 0.94))
  h += edge * (15 + 7 * sin(x * 0.079 + z * 0.033) + 3 * noise)
  h = mix(h, 0.16 * d + 0.12, smooth(8, 4, abs(x + 2)) * smooth(18, 6, d))
  return mix(0.28 * d, h, smooth(0, 4, d))
}

export type Barrier = Point & { radius: number; top: number }
export class Terrain {
  readonly heights = new Float32Array(stride * (depth * 2 + 1))
  readonly trail = new Float32Array(this.heights.length).fill(100)
  readonly obstacles: Barrier[] = []
  private cells = new Map<number, Barrier[]>()
  constructor() {
    const levels = new Float32Array(this.heights.length)
    for (const p of road) {
      for (let z = Math.ceil(p.z - 15); z <= p.z + 15; z++)
        for (let x = Math.ceil(p.x - 15); x <= p.x + 15; x++) {
          const i = (z + depth) * stride + x + extent
          const k = Math.hypot(x - p.x, z - p.z)
          if (k < this.trail[i]) {
            this.trail[i] = k
            levels[i] = p.y
          }
        }
    }
    const houses = homes.map((a) => ({ ...a, y: natural(a.x, a.z) }))
    for (let i = 0; i < this.heights.length; i++) {
      const x = (i % stride) - extent,
        z = Math.floor(i / stride) - depth
      let h = natural(x, z)
      if (h > 0) {
        for (const a of houses)
          if (abs(a.x - x) < 10 && abs(a.z - z) < 10)
            h = mix(h, a.y, smooth(9, 4, Math.hypot(a.x - x, a.z - z)))
        const pad = Math.hypot(x - 98, z + 65)
        if (pad < 12) h = mix(h, 26.8, smooth(11, 5, pad))
        if (x > 34 && x < 50 && z < -61 && z > -104) {
          h = mix(
            h,
            1.28 + 0.04 * (-z - 61),
            smooth(8, 4, abs(x - 42)) * smooth(61, 73, -z) * smooth(104, 93, -z),
          )
        } else if (this.trail[i] < 15) {
          h = mix(
            h,
            levels[i] + 0.024 * sin(x * 1.4 + z * 0.78) + 0.022 * sin(z * 2),
            smooth(14, 3.8, this.trail[i]) * smooth(0, 4, bank(x, z)),
          )
        }
        if (bridge(x, z) && abs(x - 42) > 6) h = 8.03
      }
      this.heights[i] = h * (1 - 0.62 * smooth(115, 171, Math.max(abs(z), abs(x) - 21)))
    }
    for (const h of homes) this.add(h.x, h.z, 3.84, 6.4)
    for (const side of [-1, 1]) {
      for (const d of [34.5, 37.8, 41.2, 44.6, 48])
        for (const x of [-3.75, -1.15]) this.add(x, side * d, 0.136, 1.5)
      for (const z of [-87.36, -80.64]) for (let x = 35; x <= 49; x += 1) this.add(x, z, 0.17, 2.8)
    }
  }
  raw(x: number, z: number) {
    const fx = clamp(x + extent, 0, 2 * extent - 0.0001),
      fz = clamp(z + depth, 0, 2 * depth - 0.0001)
    const ix = Math.floor(fx),
      iz = Math.floor(fz),
      s = fx - ix,
      t = fz - iz,
      i = iz * stride + ix,
      h = this.heights
    return s + t <= 1
      ? h[i] * (1 - s - t) + h[i + 1] * s + h[i + stride] * t
      : h[i + stride + 1] * (s + t - 1) + h[i + 1] * (1 - t) + h[i + stride] * (1 - s)
  }
  floor(x: number, z: number) {
    if (bridge(x, z)) return 8.13
    const y = this.raw(x, z)
    return atPier(x, z) ? Math.max(deck, y) : y
  }
  grade(x: number, z: number, r = 0.47) {
    return (
      Math.hypot(
        this.floor(x + r, z) - this.floor(x - r, z),
        this.floor(x, z + r) - this.floor(x, z - r),
      ) /
      (2 * r)
    )
  }
  add(x: number, z: number, radius: number, height: number) {
    const obj = { x, z, radius, top: this.floor(x, z) + height }
    this.obstacles.push(obj)
    const d = radius + 2
    for (let a = Math.floor((x - d) / 8); a <= Math.floor((x + d) / 8); a++)
      for (let b = Math.floor((z - d) / 8); b <= Math.floor((z + d) / 8); b++) {
        const key = a * 1000 + b
        if (!this.cells.has(key)) this.cells.set(key, [])
        this.cells.get(key)!.push(obj)
      }
  }
  obstruction(x: number, z: number, r: number) {
    const cell = this.cells.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8))
    return cell?.find((a) => (x - a.x) ** 2 + (z - a.z) ** 2 < (a.radius + r) ** 2)
  }
  valid(x: number, z: number, r: number) {
    const driving = r > 0.7
    if (abs(x) > 171 || z < -149 || z > 136 || this.obstruction(x, z, r)) return false
    if (atPier(x, z)) return !driving
    if (bridge(x, z)) return abs(z + 84) < 3.3 - r
    if (bank(x, z) < (driving ? 2.25 : 0.28)) return false
    if (x > 35 && x < 49 && z < -78 && z > -90) return false
    return this.grade(x, z, driving ? 1.15 : 0.45) < (driving ? 0.64 : 0.84)
  }
}
