import { randomStream, type Blend, type Season } from './calendar'
import { surface, type Pen } from './terrain'

export type Cover = Season | 'crimson'
const palettes = {
  winter: ['#acc6d9', '#c0d4e3', '#dceaf2', '#eaf5fb', '#f6fcff', '#ffffff'],
  spring: ['#8b4656', '#ad6268', '#dd8894', '#f6adba', '#ffccd2', '#ffe3de', '#fff0e9'],
  summer: ['#273824', '#455924', '#596d2b', '#808e38', '#97a746', '#b1bc51', '#dae288'],
  autumn: ['#81310d', '#ae4210', '#d5560a', '#f28416', '#fb9922', '#ffbd31', '#ffde6c'],
  crimson: ['#5e2117', '#8b2311', '#ae2810', '#d93714', '#e34512', '#fc611a', '#ff972e'],
}
export function pigment(kind: Cover, t: number) {
  const colors = palettes[kind]
  return colors[Math.floor(t * (colors.length - 0.01))]
}

type Tip = { x: number; y: number; angle: number }
const root = 1644,
  base = 515,
  left = 936,
  top = -120,
  width = 918,
  height = 650
const tau = Math.PI * 2
function stroke(p: Pen, x: number, y: number, u: number, v: number, w: number, color: string) {
  p.lineWidth = w
  p.strokeStyle = color
  p.beginPath()
  p.moveTo(x, y)
  p.lineTo(u, v)
  p.stroke()
}

// One deterministic tree skeleton. Thick boughs have a painted centreline,
// with progressively finer lateral shoots and leaf buds at the tips.
function skeleton(p: Pen) {
  const rng = randomStream(6544)
  const tips: Tip[] = []
  const limbs: number[][] = []
  p.lineCap = 'round'
  function limb(x: number, y: number, u: number, v: number, r: number, s: number) {
    const a = Math.atan2(v - y, u - x)
    const nx = Math.sin(a),
      ny = -Math.cos(a)
    const g = p.createLinearGradient(x - nx * r, y - ny * r, x + nx * r, y + ny * r)
    g.addColorStop(0, '#c79c71')
    g.addColorStop(0.12, '#906447')
    g.addColorStop(0.55, '#593a32')
    g.addColorStop(1, '#36282b')
    p.fillStyle = g
    p.beginPath()
    p.moveTo(x - nx * r, y - ny * r)
    p.lineTo(u - nx * s, v - ny * s)
    p.lineTo(u + nx * s, v + ny * s)
    p.lineTo(x + nx * r, y + ny * r)
    p.fill()
    p.beginPath()
    p.arc(u, v, s, 0, tau)
    p.fill()
    for (let k = 0; k < r * 2.3; k++) {
      const t = rng() * 1.85 - 0.92
      const f = rng() * 0.56,
        h = f + rng() * (1 - f),
        tail = t + (rng() - 0.5) * 0.12
      const start = r * (1 - f) + s * f,
        end = r * (1 - h) + s * h
      stroke(
        p,
        x + (u - x) * f + nx * t * start,
        y + (v - y) * f + ny * t * start,
        x + (u - x) * h + nx * tail * end,
        y + (v - y) * h + ny * tail * end,
        0.4 + rng() * 1.5,
        rng() > 0.38 ? '#150e1945' : '#f3c69755',
      )
    }
    limbs.push([x, y, u, v, r])
  }
  function shoot(x: number, y: number, ang: number, len: number, w: number, level: number) {
    for (let j = 0; j < 3; j++) {
      ang += (rng() - 0.5) * 0.43
      const u = x + (Math.cos(ang) * len) / 3,
        v = y + (Math.sin(ang) * len) / 3
      const r = w * (1 - 0.11 * j)
      if (w > 2.6) limb(x, y, u, v, r, r * 0.89)
      else stroke(p, x, y, u, v, Math.max(0.62, r * 1.8), '#523736')
      x = u
      y = v
      if (j === 1 && level > 0)
        shoot(
          x,
          y,
          ang + (rng() > 0.5 ? 1 : -1) * (0.46 + rng() * 0.68),
          len * (0.48 + rng() * 0.26),
          w * 0.49,
          level - 1,
        )
    }
    if (level <= 0) {
      tips.push({ x, y, angle: ang })
      return
    }
    shoot(x, y, ang + 0.13 + rng() * 0.57, len * (0.55 + 0.22 * rng()), w * 0.63, level - 1)
    shoot(x, y, ang - 0.08 - rng() * 0.53, len * (0.58 + 0.24 * rng()), w * 0.57, level - 1)
  }
  const bough = (nodes: number[][]) => {
    for (let i = 1; i < nodes.length; i++) {
      const [x, y, r] = nodes[i - 1],
        [u, v, s] = nodes[i]
      limb(x, y, u, v, r, s)
    }
  }
  bough([
    [root, base, 43],
    [1653, 483, 32],
    [1662, 441, 26],
    [1658, 412, 24],
    [1641, 379, 21],
    [1627, 338, 19],
    [1629, 290, 16],
    [1622, 254, 14],
    [1597, 224, 13],
    [1578, 193, 10],
    [1545, 158, 8],
    [1523, 124, 6],
    [1478, 97, 5],
    [1410, 79, 3],
  ])
  bough([
    [1632, 349, 14],
    [1653, 302, 13],
    [1661, 266, 11],
    [1689, 238, 9],
    [1709, 205, 8],
    [1728, 170, 6],
  ])
  bough([
    [1659, 438, 13],
    [1691, 399, 10],
    [1706, 365, 9],
    [1755, 338, 6],
    [1791, 303, 4],
  ])
  bough([
    [1601, 230, 9],
    [1569, 216, 7],
    [1535, 209, 6],
    [1497, 193, 4],
    [1467, 168, 3],
  ])
  bough([
    [1631, 306, 8],
    [1606, 287, 7],
    [1580, 260, 5],
    [1531, 257, 3],
  ])
  bough([
    [1580, 195, 7],
    [1576, 144, 6],
    [1566, 121, 5],
    [1581, 70, 3],
  ])
  bough([
    [1481, 99, 4],
    [1432, 72, 3],
    [1363, 59, 2.7],
    [1293, 58, 2.2],
    [1226, 78, 1.7],
    [1174, 77, 1.3],
  ])
  const clusters = [
    [1174, 77, -3.26, 64, 1.4, 4],
    [1248, 71, -2.61, 52, 1.2, 3],
    [1293, 58, -3.57, 63, 1.4, 3],
    [1365, 59, -2.67, 52, 1.7, 3],
    [1410, 79, -2.83, 65, 3, 4],
    [1478, 97, -2, 62, 3.3, 4],
    [1523, 124, -1.77, 65, 3, 4],
    [1467, 168, -2.63, 41, 2.4, 4],
    [1500, 193, -2.85, 46, 1.8, 3],
    [1529, 257, -3.34, 54, 2.4, 4],
    [1580, 260, -2.03, 42, 1.9, 3],
    [1579, 89, -1.44, 61, 3.4, 4],
    [1630, 298, -1.38, 89, 5, 4],
    [1658, 265, -1.46, 57, 3.9, 4],
    [1728, 170, -1.31, 78, 5.8, 4],
    [1690, 237, -0.53, 76, 3.6, 4],
    [1754, 338, -0.93, 55, 3.8, 4],
    [1790, 303, -0.1, 68, 3.2, 4],
    [1706, 365, -1.12, 49, 2.6, 3],
    [1690, 400, -0.18, 66, 2.7, 4],
    [1648, 392, -2.22, 40, 1.5, 3],
    [1619, 256, -0.98, 50, 2, 3],
  ]
  clusters.push(
    [1410, 79, -2.09, 63, 3, 4],
    [1584, 202, -2.19, 54, 3.9, 4],
    [1657, 266, -0.51, 64, 2.4, 4],
    [1518, 125, -2.83, 52, 3, 4],
    [1363, 59, -1.9, 51, 2.3, 4],
    [1228, 78, -2.89, 44, 1.8, 4],
    [1546, 158, -1.74, 75, 2.9, 4],
    [1754, 338, -0.1, 55, 2.3, 4],
    [1622, 254, -1.55, 64, 2, 4],
  )
  clusters.forEach(([x, y, a, l, w, n]) => shoot(x, y, a, l, w, n))
  return { tips, limbs }
}

function foliage(p: Pen, kind: Cover, tree: ReturnType<typeof skeleton>) {
  const rng = randomStream(kind === 'spring' ? 255 : 972)
  const flower = kind === 'spring'
  const white = kind === 'winter'
  if (white) {
    p.lineCap = 'round'
    const flurry = randomStream(29)
    for (const [x, y, u, v, r] of tree.limbs) {
      if (Math.abs(x - u) < Math.abs(y - v) * 0.42) continue
      const off = r * 0.8
      const n = Math.ceil(Math.hypot(x - u, y - v) * 0.75)
      for (let j = 0; j < n; j++) {
        const t = j / n
        const cx = x + (u - x) * t,
          cy = y + (v - y) * t - off * (1 - t * 0.2) + (flurry() - 0.5) * 2.8
        const radius = (1 + Math.sqrt(r) * 0.85) * (0.65 + flurry() * 0.7)
        p.fillStyle = '#d3e6f2'
        p.beginPath()
        p.ellipse(cx, cy + 1.6, radius * 1.5, radius, 0, 0, tau)
        p.fill()
        p.fillStyle = flurry() > 0.5 ? '#f8fdff' : '#edf6ff'
        p.beginPath()
        p.ellipse(cx - 0.6, cy - 0.5, radius * 1.52, radius, 0, 0, tau)
        p.fill()
      }
    }
  }
  for (const tip of tree.tips) {
    const { x, y } = tip
    if (x < left || y < top || x > 1845 || rng() < 0.12) continue
    const tint = rng() * 0.55
    const size = 0.6 + rng() * 0.7
    if (white) {
      for (let i = 0; i < 4; i++) {
        const d = i * 2.3,
          a = tip.angle
        p.beginPath()
        p.fillStyle = pigment(kind, 0.1 + i * 0.22)
        p.ellipse(
          x - d * Math.cos(a),
          y - d * Math.sin(a) - 1 - i * 0.61,
          (1.8 + rng() * 3.5) * size,
          (1.2 + rng() * 1.5) * size,
          Math.sin(a) * 0.4,
          0,
          tau,
        )
        p.fill()
      }
      continue
    }
    for (let i = 0; i < (flower ? 13 : 12); i++) {
      const a = rng() * tau,
        d = Math.sqrt(rng()) * 18 * size
      const u = x + Math.cos(a) * d,
        v = y + Math.sin(a) * d * 0.75
      const light = Math.max(0, Math.min(1, tint + rng() * 0.45 + (y - v) * 0.018))
      const r = (1.2 + rng() * 2.55) * size
      p.fillStyle = pigment(kind, light)
      p.beginPath()
      if (flower) {
        p.arc(u, v, r, 0, tau)
        p.fill()
        if (r > 2) {
          p.fillStyle = pigment(kind, Math.min(1, light + 0.24))
          for (let j = 0; j < 5; j++) {
            const theta = (j * tau) / 5
            const cx = u + Math.cos(theta) * r * 0.75,
              cy = v + Math.sin(theta) * r * 0.75
            p.beginPath()
            p.ellipse(cx, cy, r * 0.69, r * 0.51, theta, 0, tau)
            p.fill()
          }
          p.fillStyle = '#b541417d'
          p.fillRect(u - 0.5, v - 0.5, 1.2, 1.2)
        }
      } else {
        p.ellipse(u, v, r * 1.86, r * 0.76, a * 0.72 + 1.18, 0, tau)
        p.fill()
        if (r > 3)
          stroke(
            p,
            u,
            v,
            u + Math.cos(a * 0.72 + 1.18) * r * 1.7,
            v + Math.sin(a * 0.72 + 1.18) * r * 1.7,
            0.6,
            '#ffe89f87',
          )
      }
    }
  }
}
export function makeTree() {
  const bark = surface(width, height)
  bark.translate(-left, -top)
  const tree = skeleton(bark)
  const leaves = new Map<Cover, HTMLCanvasElement>()
  const branch = surface(width, height)

  const bank = surface(320, 95)
  const snowBank = surface(320, 95)
  for (const ctx of [bank, snowBank]) {
    const r = randomStream(888)
    const winter = ctx === snowBank
    const grass = winter
      ? ['#abc6db', '#e4f3fc', '#f1fbff', '#f8fdff']
      : ['#342822', '#493c30', '#756045', '#aa8353']
    const rise = (x: number) => 0.53 + 0.03 * Math.sin(x / 19) + 0.38 * Math.sin(x / 48) ** 2
    ctx.translate(0, 63)
    for (let i = 0; i < 340; i++) {
      const x = 10 + r() * 316
      const size = (r() ** 3 * 22 + 1) * Math.min(1, x / 80)
      const y = 3 - 14 * rise(x) * Math.min(1, x / 110) + r() * 8
      const rock = ctx.createLinearGradient(0, y - size * 0.6, 0, y + size * 0.45)
      rock.addColorStop(0, grass[3])
      rock.addColorStop(0.23, grass[2])
      rock.addColorStop(0.45, grass[1])
      rock.addColorStop(0.86, '#342c29')
      ctx.fillStyle = rock
      ctx.beginPath()
      ctx.ellipse(x, y, size * 1.3, size * 0.54, (r() - 0.5) * 0.31, 0, tau)
      ctx.fill()
    }
    for (let j = 0; j < 2900; j++) {
      const x = 25 + r() * 295,
        y = 4 + Math.sin(x * 0.098) * 2 + r() * 4
      const tall = r() ** 3 * rise(x) * Math.min(1, x / 100) * 34
      stroke(ctx, x, y, x - r() * 3, y - 2 - tall, 0.4 + r() * 0.7, grass[Math.floor(r() * 4)])
    }
  }
  function render(p: Pen, b: Blend, dark: number, bend: number) {
    branch.clearRect(0, 0, width, height)
    branch.drawImage(bark.canvas, 0, 0)
    for (const key of ['winter', 'spring', 'summer', 'autumn', 'crimson'] as const) {
      if (b[key] <= 0) continue
      if (!leaves.has(key)) {
        const pen = surface(width, height)
        pen.translate(-left, -top)
        foliage(pen, key, tree)
        leaves.set(key, pen.canvas)
      }
      branch.globalAlpha = b[key]
      branch.drawImage(leaves.get(key)!, 0, 0)
    }
    branch.globalAlpha = 1
    if (dark > 0) {
      branch.globalCompositeOperation = 'source-atop'
      const g = branch.createLinearGradient(300, 0, width, 0)
      g.addColorStop(0, 'rgba(7,33,64,' + dark * 0.48 + ')')
      g.addColorStop(1, 'rgba(0,15,38,' + dark * 0.81 + ')')
      branch.fillStyle = g
      branch.fillRect(0, 0, width, height)
      branch.globalCompositeOperation = 'source-over'
    }
    p.save()
    p.translate(root, base)
    p.rotate(bend)
    p.drawImage(branch.canvas, left - root, top - base)
    p.restore()
    // Small bank and contact shadow. A broken reflection sits below the roots.
    p.save()
    p.globalAlpha = 0.23 * (1 - b.ice * 0.73)
    for (let y = 0; y < 250; y += 5) {
      p.drawImage(
        branch.canvas,
        0,
        base - top - y * 2 - 10,
        width,
        10,
        left + Math.sin(y * 2.84) * 5,
        517 + y,
        width,
        5,
      )
      p.globalAlpha *= 0.946
    }
    p.restore()
    p.save()
    const shadow = p.createRadialGradient(1680, 517, 0, 1680, 517, 180)
    shadow.addColorStop(0, '#101c28bd')
    shadow.addColorStop(1, '#101c2800')
    p.translate(0, 517)
    p.scale(1, 0.09)
    p.translate(0, -517)
    p.fillStyle = shadow
    p.fillRect(1500, 337, 364, 360)
    p.restore()
    p.save()
    p.globalAlpha = 1 - dark * 0.5
    p.drawImage(bank.canvas, 1530, 449)
    p.globalAlpha = b.snow * (1 - dark * 0.6)
    p.drawImage(snowBank.canvas, 1530, 449)
    p.globalAlpha = 1
    p.restore()
  }
  return { render, tips: tree.tips.filter(({ x, y }) => x > 1050 && x < 1770 && y > 32 && y < 411) }
}
