import { clamp, ease, randomStream, type Blend } from './calendar'
import { W, H, shore, type Pen } from './terrain'
const tau = Math.PI * 2

function fracture(x: number, y: number, rand: () => number) {
  const lines: Path2D[] = []
  for (let k = 0; k < 7; k++) {
    const a = ((k + rand() * 0.7) * tau) / 7
    let u = x,
      v = y,
      angle = a
    const span = 7 + rand() * 10
    for (let step = 0; step < 8; step++) {
      const path = lines[step] ?? (lines[step] = new Path2D())
      path.moveTo(u, v)
      angle = a + (rand() - 0.5) * 0.77
      const len = span * (0.4 + rand() * 0.9)
      u += Math.cos(angle) * len
      v += Math.sin(angle) * len * 0.57
      path.lineTo(u, v)
      if (rand() < 0.34) {
        const fork = angle + (rand() < 0.5 ? 1 : -1) * (0.48 + rand() * 0.54)
        const l = 3 + rand() * 18
        path.lineTo(u + Math.cos(fork) * l, v + Math.sin(fork) * l * 0.57)
      }
    }
  }
  return lines
}

export function makeRiver() {
  const rand = randomStream(455)
  const flecks = Array.from({ length: 380 }, () => ({
    x: rand() * W,
    y: shore + rand() * (H - shore),
    speed: rand() * 2 + 1,
    a: rand() * tau,
    w: 1 + rand() ** 2 * 27,
  }))
  const marks: { x: number; y: number; born: number; lines?: Path2D[] }[] = []
  const touch = (x: number, y: number, frozen: boolean, time: number) => {
    marks.push({ x, y, born: time, lines: frozen ? fracture(x, y, rand) : undefined })
    if (marks.length > 10) marks.shift()
  }
  function draw(
    p: Pen,
    base: HTMLCanvasElement,
    b: Blend,
    night: number,
    time: number,
    reduce: boolean,
  ) {
    const flow = 1 - b.ice
    p.save()
    p.beginPath()
    p.rect(0, shore, W, H - shore)
    p.clip()
    if (flow > 0.01 && !reduce) {
      // Current runs in short depth-dependent bands confined to the water.
      const speed = 0.45 + 0.9 * b.summer
      p.globalAlpha = flow * 0.68
      for (let i = 0; i < 75; i++) {
        const y = shore + 4 + i * 5.55
        const h = 1 + (i % 4)
        const dx =
          (Math.sin(i * 0.4 + time * speed * 1.5) + Math.sin(i * 0.87 + time * speed)) * (2 + i * 0.052)
        p.drawImage(base, 780, y, W - 780, h, 780 + dx, y, W - 780, h)
      }
      p.fillStyle = night > 0.5 ? '#b4daff' : '#fffcdb'
      for (const f of flecks) {
        const v = (f.y - shore) / (H - shore)
        const x = (f.x + time * speed * (15 + v * 16)) % W
        const bright = 0.5 + 0.5 * Math.sin(time * f.speed + f.a)
        p.globalAlpha = flow * bright ** 2 * (0.14 + 0.36 * b.summer)
        p.fillRect(x, f.y + Math.sin(time + f.a) * 0.9, f.w * (0.44 + v) * (0.45 + bright), 0.6 + v)
      }
    }
    for (let k = marks.length - 1; k >= 0; k--) {
      const m = marks[k],
        ice = !!m.lines,
        age = time - m.born,
        life = ice ? 8 : 1.85
      if (age >= life || (ice ? b.ice < 0.01 : flow < 0.01)) {
        marks.splice(k, 1)
        continue
      }
      if (m.lines) {
        const fade = b.ice * (1 - ease((age - 4) / 4))
        p.save()
        p.lineJoin = 'round'
        for (let i = 0; i < m.lines.length; i++) {
          const alpha = (reduce ? 1 : clamp(age * 32 + 1 - i)) * fade * (1 - i * 0.085)
          if (!alpha) continue
          p.globalAlpha = alpha
          p.strokeStyle = night > 0.5 ? '#020e22' : '#325573'
          p.lineWidth = 2.15 - i * 0.16
          p.stroke(m.lines[i])
          p.translate(0, 1.25)
          p.strokeStyle = '#eefbff'
          p.lineWidth = 1.54 - i * 0.09
          p.stroke(m.lines[i])
          p.translate(0, -1.25)
        }
        p.restore()
      } else {
        const width = reduce ? 40 : 6 + Math.sqrt(age / life) * 117
        p.lineWidth = 1.75
        for (let j = 0; j < 3; j++) {
          p.globalAlpha = flow * (1 - age / life) * 0.8
          p.strokeStyle = night > 0.5 ? '#cceaff' : '#fffde6'
          const r = width * (1 - j * 0.23)
          p.beginPath()
          p.ellipse(m.x, m.y, r, r * 0.18, 0, 0, tau)
          p.stroke()
          p.translate(0, 2)
          p.globalAlpha *= 0.53
          p.strokeStyle = '#325672'
          p.stroke()
          p.translate(0, -2)
        }
      }
    }
    p.restore()
  }
  return {
    draw,
    touch,
    clear: () => {
      marks.length = 0
    },
  }
}
