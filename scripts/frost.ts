import { W, H, shore, surface, paintBase } from '../src/seasons/terrain'
import { ease, clamp, randomStream } from '../src/seasons/calendar'
function field(seed: number) {
  const rng = randomStream(seed)
  const grid = Float32Array.from({ length: 256 * 256 }, () => rng() - 0.5)
  const v = (x: number, y: number) => grid[(x & 255) + ((y & 255) << 8)]
  return (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = ease(x - i),
      b = ease(y - j)
    return (
      (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) +
      (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b
    )
  }
}

// Bake a single snow / ice plate per light. Use the real mountain texture,
// including its ridge shadows. No full-frame pixel processing during playback.
export function frost(img: HTMLImageElement, night: boolean, moon: HTMLImageElement) {
  const p = surface(W, H, true)
  paintBase(p, img)
  const raster = p.getImageData(0, 0, W, H),
    px = raster.data
  let rock = px
  if (!night) {
    paintBase(p, moon)
    rock = p.getImageData(0, 0, W, shore).data
  }
  const noise = field(241),
    rand = randomStream(116)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      const r = px[i],
        g = px[i + 1],
        b = px[i + 2]
      const l = (r + 2 * g + b) * 0.25
      const grain = rand() - 0.5
      if (y < shore) {
        const depth = ease((y - 110) / 390)
        const mist = ease((y - 390) / 130)
        if (night) {
          const light = ease((l - 19) / 62)
          const amount = (1 - depth * 0.62) * light * ease((y - 65) / 30) * ease((245 - l) / 85)
          px[i] = r + (153 - r) * amount * 0.63
          px[i + 1] = g + (191 - g) * amount * 0.62
          px[i + 2] = b + (229 - b) * amount * 0.67
        } else {
          const ridge =
            ease((y - 45) / 65) *
            ease((249 - r) / 14) *
            ease((y - 180 + clamp((x - 1250) / 210) * 194) / 45)
          const sky = 1 - 0.9 * Math.sin(Math.PI * clamp(y / 416))
          const detail = grain * 5 + (r - g) * 0.26
          const snow = clamp((rock[i] - 15 + detail) / 62) * (1 - ease((y - 270) / 115) * 0.57)
          const haze = clamp(0.18 + mist * 0.52 + (985 - x) / 1050) * 0.82
          const lum = (sc: number, mt: number) => sc + (mt + (222 - mt) * haze - sc) * ridge
          px[i] = lum(171 + sky * 60, 133 + snow * 136)
          px[i + 1] = lum(203 + sky * 38, 165 + snow * 100)
          px[i + 2] = lum(229 + sky * 19, 192 + snow * 68)
        }
      } else {
        const v = (y - shore) / (H - shore)
        const wisps = noise((x + 60 * v) / 165, y / 18) + noise(x / 43, y / 4) * 0.42
        const ice = noise(x / 100, y / 44) * 0.7 + noise(x / 24, y / 10) * 0.4 + wisps * 0.32
        const frost = ice * 29 + grain * 10 + (1 - v) * 8
        const shine = noise(x / 14, y / 3) > 0.37 && grain > 0.27 ? 20 : 0
        const base = night ? l * 0.45 + 14 + frost * 0.5 + shine * 0.5 : l * 0.4 + 94 + frost + shine
        px[i] = base
        px[i + 1] = base + (night ? 24 : 23)
        px[i + 2] = base + (night ? 49 : 37)
      }
    }
  }
  p.putImageData(raster, 0, 0)
  // Hairline streaks, air bubbles and windblown frost inside the frozen surface.
  for (let i = 0; i < 2400; i++) {
    const x = rand() * W,
      y = shore + rand() * (H - shore),
      len = rand() ** 4 * 62 + 1
    p.strokeStyle = 'rgba(232,250,255,' + rand() * (night ? 0.16 : 0.28) + ')'
    p.lineWidth = 0.24 + rand() * 0.92
    p.beginPath()
    p.moveTo(x, y)
    p.lineTo(x + len, y + (rand() - 0.5) * len * 0.16)
    p.stroke()
  }
  return p.canvas
}
