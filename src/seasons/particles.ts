import { clamp, randomStream, type Blend } from './calendar'
import { W, H, shore, type Pen } from './terrain'
import { pigment, type Cover } from './tree'

type Flake = {
  kind: Cover
  x: number
  y: number
  size: number
  vx: number
  vy: number
  phase: number
  tint: number
  floor: number
  floating: boolean
  age: number
  burst: boolean
  life: number
}
const tau = Math.PI * 2
export function makeWeather(tips: { x: number; y: number }[]) {
  const rand = randomStream(56782)
  const pool: Flake[] = []
  // The continuous fall belongs to PageWeather. Keep only a few distant
  // petals and leaves here to land on the water, plus the tree's bursts.
  const rates = { winter: 0, spring: 1.9, summer: 0.12, autumn: 2.2, crimson: 2.2 }
  const kinds = Object.keys(rates) as Cover[]
  const budget = { winter: 0, spring: 0, summer: 0, autumn: 0, crimson: 0 }
  function add(kind: Cover, init: 'air' | 'water' | 'branch' | 'sky') {
    const depth = 0.22 + 0.78 * rand()
    const size = (kind === 'winter' ? 3.2 : kind === 'spring' ? 6 : 8) * depth
    const tip = tips[Math.floor(rand() * tips.length)]
    const burst = init === 'branch',
      water = init === 'water'
    const x = burst ? tip.x + rand() * 21 - 10 : W * (0.13 + rand() * 0.87)
    let y = burst
      ? tip.y
      : water
        ? shore + 5 + rand() ** 1.45 * 400
        : init === 'air'
          ? rand() * shore
          : -12
    if (!water && !burst && x < 570) y *= 0.8
    pool.push({
      kind,
      x,
      y,
      size,
      vx: burst ? -60 - rand() * 162 : -8 - rand() * 17,
      vy: burst ? -rand() * 45 : 26 + depth * 44,
      phase: rand() * tau,
      tint: 0.23 + rand() * 0.765,
      floor: shore + depth ** 2 * 325,
      floating: water,
      age: water ? rand() * 12 : 0,
      burst,
      life: water ? 42 : 11 + rand() * 10,
    })
  }
  function seed(b: Blend) {
    pool.length = 0
    for (const kind of kinds) {
      const count = Math.round(b[kind] * rates[kind] * 9)
      for (let i = 0; i < count; i++) add(kind, 'air')
      const settled = kind === 'spring' ? 104 : kind === 'autumn' ? 62 : 0
      for (let i = 0; i < settled * b[kind]; i++) add(kind, 'water')
    }
  }
  function release(kind: Cover, count: number) {
    for (let i = 0; i < count; i++) add(kind, 'branch')
    if (pool.length > 365) pool.splice(0, pool.length - 365)
  }

  function draw(p: Pen, b: Blend, dark: number, time: number, dt: number) {
    for (const kind of kinds) {
      budget[kind] += dt * rates[kind] * b[kind]
      while (budget[kind] >= 1) {
        if (pool.length < 360) add(kind, 'sky')
        budget[kind]--
      }
    }
    for (let i = pool.length - 1; i >= 0; i--) {
      const f = pool[i]
      f.age += dt
      const snow = f.kind === 'winter',
        pink = f.kind === 'spring'
      const a = f.phase + time * (snow ? 0.89 : 1.45)
      if (f.floating) {
        f.x += dt * (8 + f.size * 1.2 + Math.sin(a) * 6)
        if (f.x > W) f.x = 250
        f.y += dt * Math.cos(a) * 1.8
      } else {
        f.vx += (-18 - f.vx) * dt * 0.54
        f.vy += ((snow ? 32 : 41) + f.size * 9 + (f.burst ? 58 : 0) - f.vy) * dt * 2
        f.x += dt * (f.vx + Math.sin(a) * (snow ? 12 : 25) + Math.sin(time * 0.88) * 12)
        f.y += dt * (f.vy + Math.cos(a) * 9)
        if (f.y >= f.floor) {
          if (snow || b.ice > 0.94) {
            pool.splice(i, 1)
            continue
          }
          f.floating = true
          f.age = 0
          f.life = pink ? 28 : 19
        }
      }
      const weight = f.burst
        ? Math.max(b[f.kind], clamp((5 - f.age) * 0.74) * (f.floating ? 1 - b.ice : 1))
        : b[f.kind]
      if (f.x < 40 || f.x > W + 20 || f.y > H || f.age > f.life || weight < 0.001) {
        pool.splice(i, 1)
        continue
      }
      const opacity = weight * clamp((f.x - 250) / 470) * clamp(f.life - f.age) * clamp((H - f.y) / 33)
      const r = f.size
      if (snow) {
        p.globalAlpha = opacity * (0.35 + (0.55 * r) / 3.2)
        p.fillStyle = '#ffffff'
        p.beginPath()
        p.arc(f.x, f.y, r * 0.91, 0, tau)
        p.fill()
        if (r > 2.25) {
          p.globalAlpha *= 0.18
          p.beginPath()
          p.arc(f.x, f.y, r * 1.64, 0, tau)
          p.fill()
        }
        continue
      }
      if (f.floating) {
        p.globalAlpha = opacity * 0.24
        p.fillStyle = '#231f29'
        p.beginPath()
        p.ellipse(f.x + 1, f.y + 2, r * 1.3, r * 0.45, 0, 0, tau)
        p.fill()
      }
      const angle = f.floating ? Math.cos(a * 0.55) * 0.29 : a + Math.sin(a) * 0.35
      p.save()
      p.translate(f.x, f.y)
      p.rotate(angle)
      p.scale(r, f.floating ? r * 0.42 : r * (0.15 + 0.85 * Math.abs(Math.cos(a * 1.65))))
      p.globalAlpha = opacity * (1 - dark * 0.24)
      p.fillStyle = pigment(f.kind, f.tint)
      p.beginPath()
      p.moveTo(-1, 0)
      if (pink) {
        p.bezierCurveTo(-0.16, -1.28, 1.5, -0.74, 0.83, -0.02)
        p.bezierCurveTo(1.3, 0.86, -0.46, 0.91, -1, 0)
      } else {
        p.quadraticCurveTo(0.08, -1.08, 1.36, -0.18)
        p.quadraticCurveTo(0.35, 0.95, -1, 0)
      }
      p.fill()
      p.strokeStyle = pink ? '#ffdce4ac' : '#ffdc7d9a'
      p.lineWidth = 0.11
      p.beginPath()
      p.moveTo(-1, 0)
      p.lineTo(0.64, -0.03)
      p.stroke()
      p.restore()
    }
    p.globalAlpha = 1
  }
  const settle = (kind: Cover, n: number) => {
    for (let i = 0; i < n; i++) add(kind, 'water')
  }
  return { draw, seed, release, settle }
}
