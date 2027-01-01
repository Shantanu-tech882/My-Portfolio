import { useLayoutEffect, useRef } from 'react'
import { useTranslation } from './language/runtime'
import { between, clamp, ease, randomStream, still, type Blend, type Season } from './seasons/calendar'
import { figure, H, W, surface, type Pen } from './seasons/terrain'

type Props = { season: Season; dark: boolean; page: string }
type Kind = 'winter' | 'spring' | 'autumn' | 'crimson'
const tau = Math.PI * 2

// Cache the gradients, leaf paths and branching snow crystals once.
function sprite(kind: Kind, variant: number) {
  const p = surface(80, 80)
  p.translate(40, 40)
  p.scale(30, 30)
  if (kind === 'winter') {
    const shade = p.createRadialGradient(0, 0.12, 0, 0, 0.12, 1.27)
    shade.addColorStop(0, '#577da2a8')
    shade.addColorStop(0.58, '#75a0bc60')
    shade.addColorStop(1, '#709cc000')
    p.fillStyle = shade
    p.fillRect(-1.3, -1.3, 2.6, 2.6)
    if (variant === 2) {
      p.beginPath()
      for (let j = 0; j < 6; j++) {
        p.moveTo(0, 0)
        p.lineTo(0, -1)
        p.moveTo(-0.21, -0.75)
        p.lineTo(0, -0.54)
        p.lineTo(0.21, -0.75)
        p.rotate(tau / 6)
      }
      p.lineJoin = 'round'
      p.lineCap = 'round'
      p.strokeStyle = '#95bedb'
      p.lineWidth = 0.24
      p.stroke()
      p.strokeStyle = '#fcfeff'
      p.lineWidth = 0.13
      p.stroke()
    } else {
      const glow = p.createRadialGradient(-0.18, -0.23, 0.04, 0, 0, 0.95)
      glow.addColorStop(0, '#ffffff')
      glow.addColorStop(0.48, variant ? '#b1d1eb' : '#f6fcff')
      glow.addColorStop(0.76, variant ? '#b7d5ebcc' : '#d8ecfa')
      glow.addColorStop(1, '#bad5ee00')
      p.fillStyle = glow
      p.beginPath()
      p.arc(0, 0, 1, 0, tau)
      p.fill()
    }
    return p.canvas
  }
  const petal = kind === 'spring'
  const colors = petal
    ? [
        ['#ea6f94', '#ffa5be', '#ffdee7'],
        ['#cd517b', '#f486a1', '#ffc4cf'],
        ['#de6a86', '#ffb6cd', '#ffe8ed'],
      ]
    : kind === 'crimson'
      ? [
          ['#932417', '#de3a13', '#ff8640'],
          ['#b8380e', '#f74616', '#ff8831'],
          ['#9e260e', '#cb300a', '#fd632f'],
        ]
      : [
          ['#ba3b09', '#f36a13', '#ffba34'],
          ['#e4730c', '#ffa816', '#ffda65'],
          ['#a9390e', '#e84613', '#fd9626'],
        ]
  const [edge, center, tip] = colors[variant]
  const gradient = p.createLinearGradient(-0.8, 0.46, 0.7, -0.51)
  gradient.addColorStop(0, edge)
  gradient.addColorStop(0.5, center)
  gradient.addColorStop(1, tip)
  p.fillStyle = gradient
  p.beginPath()
  p.moveTo(-0.91, 0.18)
  if (petal) {
    p.bezierCurveTo(-0.65, -0.69, 0.5, -0.99, 0.94, -0.45)
    p.quadraticCurveTo(1.09, -0.25, 0.68, -0.18)
    p.quadraticCurveTo(1.2, -0.02, 0.75, 0.34)
    p.bezierCurveTo(0.32, 0.75, -0.39, 0.61, -0.91, 0.18)
  } else {
    p.quadraticCurveTo(-0.76, -0.3, -0.36, -0.43)
    p.lineTo(-0.45, -0.57)
    p.lineTo(0.05, -0.51)
    p.lineTo(0.04, -0.63)
    p.quadraticCurveTo(0.49, -0.53, 1.13, -0.22)
    p.quadraticCurveTo(0.79, 0.21, 0.31, 0.43)
    p.lineTo(0.31, 0.32)
    p.lineTo(-0.16, 0.59)
    p.lineTo(-0.14, 0.46)
    p.quadraticCurveTo(-0.55, 0.58, -0.91, 0.18)
  }
  p.fill()
  p.lineWidth = 0.036
  p.strokeStyle = edge
  p.stroke()
  p.lineWidth = 0.047
  p.strokeStyle = tip
  p.beginPath()
  p.moveTo(petal ? -0.86 : -1.23, petal ? 0.2 : 0.34)
  p.quadraticCurveTo(-0.44, 0.05, petal ? 0.49 : 0.93, -0.16)
  p.stroke()
  return p.canvas
}

const kinds: Kind[] = ['winter', 'spring', 'autumn', 'crimson']
// Cache text and control rectangles. Particle animation never queries the DOM
// per flake. Only layout changes and scrolling invalidate these coordinates.
const readingAreas = [
  '.identity :is(.eyebrow,h1,.signature,.pill)',
  '.hero-base .socials',
  '.hero-base .location',
  '.hero-base .scroll',
  '.section :is(h2,h3,p,.eyebrow,.line-link,.pill)',
  '.work-line',
  '.public-note',
  '.services summary',
  '.folio-list',
  '.folio-bar',
  '.folio-display figcaption',
  '.beyond :is(.eyebrow,h2,p,.pill,.trail-invite)',
  'footer :is(h2,p,.address,.contact-form,.contact-panel,.eyebrow), .endline > *, .address [role=status]',
  '.case-intro > div:first-child',
  '.next a',
  '.demo',
  '.gallery-choices',
].join(',')
function readingMask(invalidate: () => void) {
  const visible = new Set<Element>()
  const bounds: DOMRect[] = []
  const textRange = document.createRange()
  let dirty = true
  const mark = () => {
    dirty = true
    invalidate()
  }
  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      mark()
    },
    { rootMargin: '100px' },
  )
  const geometry = new ResizeObserver(mark)
  function stop() {
    visibility.disconnect()
    geometry.disconnect()
    visible.clear()
  }
  function refresh() {
    stop()
    document.querySelectorAll(readingAreas).forEach((node) => {
      visible.add(node)
      visibility.observe(node)
      geometry.observe(node)
    })
    dirty = true
  }
  function measure() {
    if (!dirty) return
    dirty = false
    bounds.length = 0
    for (const node of visible) {
      const b = node.getBoundingClientRect()
      if (!b.width || !b.height || b.bottom < -45 || b.top > innerHeight + 45) continue
      // Keep air around the letters without clearing the full width of a row.
      if (node.matches('summary,h1,h2,h3,p,.eyebrow,.trail-invite')) {
        textRange.selectNodeContents(node)
        for (const rect of textRange.getClientRects()) {
          if (rect.width && rect.height) bounds.push(rect)
        }
      } else bounds.push(b)
    }
  }
  // A feather outside each block lets particles fade out and return naturally.
  function opacity(x: number, y: number) {
    let distance = 30
    for (const b of bounds) {
      if (y < b.top - distance || y > b.bottom + distance) continue
      distance = Math.min(distance, Math.max(b.left - x, x - b.right, b.top - y, y - b.bottom))
      if (distance <= 8) return 0
    }
    return ease((distance - 8) / 22)
  }
  return { refresh, mark, measure, opacity, stop }
}

function field(p: Pen, mask: ReturnType<typeof readingMask>) {
  const rand = randomStream(97265)
  const textures = Object.fromEntries(kinds.map((k) => [k, [0, 1, 2].map((i) => sprite(k, i))]))
  // Each speck keeps its progress on viewport resize, including when the
  // mobile browser toolbar retracts. Spawn just above the visible top edge.
  // Use a lightly jittered low-discrepancy sequence so even a phone's
  // smaller pool starts across the entire view, including the left margin.
  const specks = Array.from({ length: 310 }, (_, i) => ({
    x: (0.061 + i * 0.75487767 + rand() * 0.067) % 1,
    y: (0.092 + i * 0.56984029 + rand() * 0.084) % 1,
    depth: rand(),
    phase: rand() * tau,
    swirl: rand() * 0.65 + 0.74,
    drift: rand() - 0.55,
    tone: rand(),
    spin: (rand() - 0.5) * 1.6,
  }))
  let width = 0,
    height = 0,
    time = 0
  function resize() {
    const c = p.canvas
    width = c.clientWidth
    height = c.clientHeight
    if (!width || !height) return
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2600000 / (width * height)))
    c.width = Math.round(width * scale)
    c.height = Math.round(height * scale)
    p.setTransform(c.width / width, 0, 0, c.height / height, 0, 0)
  }
  function draw(view: Blend, night: number, stage: HTMLElement | null, dt: number) {
    if (!width || !height) return
    p.clearRect(0, 0, width, height)
    if (view.summer >= 1) return
    mask.measure()
    time += dt
    const area = width * height
    const total = Math.min(specks.length, Math.round(31 + area / 6400))
    const snowLimit = Math.round(total * (width < 600 ? 0.76 : 0.8))
    const scale = width < 600 ? 0.84 : 1
    const wind = Math.sin(time * 0.55) * 8
    const layers = kinds.filter((k) => view[k] > 0.0001)
    for (let i = 0; i < total; i++) {
      const s = specks[i]
      const phase = time * s.swirl + s.phase
      const drift = Math.sin(phase) * 16 + wind + Math.cos(phase * 0.6) * 5
      const v = 26 + s.depth * 46
      s.y = (s.y + (dt * (v + Math.sin(phase) * 5)) / (height + 38)) % 1
      s.x = (s.x + 1 + (dt * (s.drift * 21 + drift)) / (width + 38)) % 1
      const x = s.x * (width + 38) - 19,
        y = s.y * (height + 38) - 19
      if (x < -14 || x > width + 14 || y < -14 || y > height + 14) continue
      const visibility = mask.opacity(x, y)
      if (!visibility) continue
      for (const kind of layers) {
        const snow = kind === 'winter'
        if (snow && i >= snowLimit) continue
        if (!snow && i >= total * (kind === 'spring' ? 0.235 : 0.32)) continue
        const crystal = snow && s.depth > 0.76 && s.tone > 0.57
        const r =
          scale *
          (snow
            ? crystal
              ? 5.9
              : 1.4 + s.depth ** 2 * 2.7
            : (kind === 'spring' ? 3.6 : 4.6) + s.depth ** 2 * 5.8)
        const angle = snow ? time * s.spin * 0.3 : phase * 0.67 + Math.sin(phase) * 0.85 + s.spin * time
        const roll = snow ? 1 : 0.23 + 0.77 * Math.abs(Math.sin(phase * 1.15))
        const alpha = snow ? 0.65 + s.depth * 0.3 - night * 0.16 : 0.54 + s.depth * 0.39
        const variant = snow ? (crystal ? 2 : Number(s.tone < 0.48)) : Math.floor(s.tone * 3)
        p.save()
        p.globalAlpha = view[kind] * alpha * visibility
        p.translate(x, y)
        p.rotate(angle)
        p.scale(1, roll)
        p.drawImage(textures[kind][variant], -r * 1.33, -r * 1.33, r * 2.66, r * 2.66)
        p.restore()
      }
    }
    // The figure and workstation are baked into the landscape. Use the same
    // cutout as the river, mapped to the stage's actual position as it scrolls.
    if (stage) {
      const b = stage.getBoundingClientRect()
      if (b.bottom > 0 && b.top < height && b.width && b.height) {
        p.save()
        p.translate(b.left, b.top)
        p.scale(b.width / W, b.height / H)
        p.globalCompositeOperation = 'destination-out'
        p.fillStyle = 'black'
        p.fill(figure(), 'evenodd')
        p.restore()
      }
    }
  }
  return { resize, draw }
}

function attach(canvas: HTMLCanvasElement, initial: Props) {
  const p = canvas.getContext('2d')
  if (!p) return null
  const mask = readingMask(redrawStill)
  const sky = field(p, mask)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let stage = document.querySelector<HTMLElement>('.stage.seasonal')
  let season = initial.season,
    view = still(season),
    start = view,
    progress = 1
  let dark = Number(initial.dark),
    night = dark,
    origin = dark,
    lighting = 1
  let frame = 0,
    prev = 0
  let blocked = false
  function paint(dt = 0) {
    sky.draw(view, night, stage, dt)
  }
  function tick(ts: number) {
    frame = 0
    if (document.hidden || blocked) return
    if (reduced.matches) {
      paint()
      return
    }
    if (ts - prev >= 32 || !prev) {
      const dt = prev ? Math.min(0.16, (ts - prev) / 1000) : 0
      prev = ts
      if (progress < 1) {
        progress = clamp(progress + dt / (season === 'winter' ? 3.4 : 2.85))
        view = between(start, season, progress)
      }
      if (lighting < 1) {
        lighting = clamp(lighting + dt / 1.05)
        night = origin + (dark - origin) * ease(lighting)
      }
      paint(dt)
    }
    if (!reduced.matches && (progress < 1 || season !== 'summer')) frame = requestAnimationFrame(tick)
  }
  function resume() {
    cancelAnimationFrame(frame)
    frame = 0
    prev = 0
    if (reduced.matches) {
      view = still(season)
      night = dark
      progress = lighting = 1
    }
    if (document.hidden || blocked) return
    paint()
    if (!reduced.matches && (progress < 1 || season !== 'summer')) frame = requestAnimationFrame(tick)
  }
  // Re-align the still cutout on scroll without starting a motion loop.
  function redrawStill() {
    if (reduced.matches && !frame && !blocked && !document.hidden && season !== 'summer')
      frame = requestAnimationFrame(tick)
  }
  function dialog() {
    const open = Boolean(document.querySelector('dialog[open]'))
    if (open !== blocked) {
      blocked = open
      resume()
    }
  }
  const observer = new MutationObserver(dialog)
  observer.observe(document.getElementById('root')!, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
  })
  const size = new ResizeObserver(() => {
    sky.resize()
    paint()
  })
  mask.refresh()
  size.observe(canvas)
  sky.resize()
  resume()
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('scroll', mask.mark, { passive: true })
  reduced.addEventListener('change', resume)
  return {
    update(next: Props) {
      stage = document.querySelector<HTMLElement>('.stage.seasonal')
      mask.refresh()
      if (next.season !== season) {
        start = { ...view }
        season = next.season
        progress = 0
      }
      if (dark !== Number(next.dark)) {
        origin = night
        dark = Number(next.dark)
        lighting = 0
      }
      resume()
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      document.removeEventListener('visibilitychange', resume)
      mask.stop()
      window.removeEventListener('scroll', mask.mark)
      reduced.removeEventListener('change', resume)
    },
  }
}

export function PageWeather(props: Props) {
  const locale = useTranslation().code
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof attach>>(null)
  useLayoutEffect(() => {
    scene.current = attach(canvas.current!, props)
    return () => {
      scene.current?.dispose()
      scene.current = null
    }
  }, [])
  useLayoutEffect(() => {
    scene.current?.update(props)
  }, [props.season, props.dark, props.page, locale])
  return <canvas ref={canvas} aria-hidden="true" className="page-weather" />
}
