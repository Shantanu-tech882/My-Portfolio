import { between, clamp, ease, still, type Season } from './calendar'
import { createTerrain, W, H, figure, landscapeClip, shore } from './terrain'
import { makeTree, type Cover } from './tree'
import { makeRiver } from './river'
import { makeWeather } from './particles'
import iceDay from '../assets/ice-day.webp'
import iceNight from '../assets/ice-night.webp'

export function createLandscape(
  canvas: HTMLCanvasElement,
  overlay: HTMLCanvasElement,
  initial: Season,
  night: boolean,
) {
  const stage = canvas.parentElement!
  const frames = Array.from(stage.querySelectorAll('img')).slice(0, 2)
  for (const src of [iceDay, iceNight]) {
    const texture = new Image()
    texture.src = src
    frames.push(texture)
  }
  const base = canvas.getContext('2d'),
    air = overlay.getContext('2d')
  const branches = stage.querySelector<HTMLCanvasElement>('.boughs')!
  const crown = branches.getContext('2d')
  if (!base || !air || !crown) return null
  branches.width = 876
  branches.height = 900
  crown.translate(-936, 120)
  const treeClip = landscapeClip()
  treeClip.rect(936, -121, 876, 121)
  canvas.width = W
  canvas.height = H
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const clip = landscapeClip()
  const tree = makeTree(),
    water = makeRiver(),
    weather = makeWeather(tree.tips)
  const paint = createTerrain(base, frames)
  let target = initial,
    view = still(initial),
    start = view
  let progress = 1,
    light = Number(night),
    lightFrom = light,
    lightGoal = light,
    dayProgress = 1
  let terrainChanged = true
  let ready = false,
    disposed = false,
    visible = true,
    dirty = true
  let raf = 0,
    last = 0,
    elapsed = 0,
    previousFrame = 0
  let shakeAt = -10,
    taps = 0,
    wasShaking = false,
    burstBudget = 0
  let lastTouch = -10,
    lastX = -100,
    lastY = -100
  const drawBase = () => {
    if (terrainChanged) {
      paint(view, light)
      terrainChanged = false
    }
    crown.clearRect(936, -120, 876, 900)
    crown.save()
    crown.clip(treeClip, 'evenodd')
    const age = elapsed - shakeAt
    const swing =
      age < 1.35 && !reduce.matches
        ? Math.sin(age * 16) * Math.exp(-3.6 * age) * (0.014 + taps * 0.009)
        : 0
    tree.render(crown, view, light, swing)
    crown.restore()
    dirty = false
  }
  function draw(dt: number) {
    if (!ready || disposed) return
    if (dirty) drawBase()
    const p = air!
    p.clearRect(0, 0, W, H)
    p.save()
    p.clip(clip, 'evenodd')
    water.draw(p, canvas, view, light, elapsed, reduce.matches)
    weather.draw(p, view, light, elapsed, dt)
    p.restore()
  }
  function advance(dt: number) {
    if (progress < 1) {
      progress = clamp(progress + dt / (target === 'winter' ? 3.4 : 2.85))
      const next = between(start, target, progress)
      // Newly exposed open water already holds the first raft of petals.
      for (const kind of ['spring', 'autumn'] as const) {
        const total = kind === 'spring' ? 105 : 63
        const amount = Math.floor(total * next[kind]) - Math.floor(total * view[kind])
        if (amount > 0) weather.settle(kind, amount)
      }
      if (progress > 0.1 && progress < 0.88) {
        const pink = start.spring * (target === 'summer' ? 29 : 11)
        const red = start.autumn * (target === 'winter' && progress > 0.27 ? 36 : 0)
        burstBudget += dt * (pink + red)
        while (burstBudget >= 1) {
          weather.release(red > pink ? 'crimson' : 'spring', 1)
          burstBudget--
        }
      }
      terrainChanged = true
      view = next
      dirty = true
      if (progress === 1) stage.dataset.phase = 'settled'
    }
    if (dayProgress < 1) {
      terrainChanged = true
      dayProgress = clamp(dayProgress + dt / 1.05)
      light = lightFrom + (lightGoal - lightFrom) * ease(dayProgress)
      dirty = true
    }
    const shaking = elapsed - shakeAt < 1.35
    if (shaking || wasShaking) dirty = true
    wasShaking = shaking
    if (!shaking && taps) {
      taps = 0
      delete stage.dataset.shake
    }
  }
  function tick(ts: number) {
    raf = 0
    if (!ready || disposed || !visible || document.hidden || reduce.matches) return
    if (ts - previousFrame >= 32) {
      const dt = last ? Math.min(0.16, (ts - last) / 1000) : 0
      previousFrame = last = ts
      elapsed += dt
      advance(dt)
      draw(dt)
    }
    raf = requestAnimationFrame(tick)
  }
  function play() {
    cancelAnimationFrame(raf)
    raf = 0
    last = previousFrame = 0
    if (ready && visible && !document.hidden && !reduce.matches && !disposed)
      raf = requestAnimationFrame(tick)
  }
  function settle() {
    terrainChanged = true
    view = start = still(target)
    progress = dayProgress = 1
    light = lightGoal
    taps = 0
    shakeAt = -10
    delete stage.dataset.shake
    stage.dataset.phase = 'settled'
    water.clear()
    weather.seed(view)
    dirty = true
    draw(0)
    play()
  }
  function size() {
    const scale = Math.min(1, (stage.clientWidth * Math.min(2, devicePixelRatio || 1)) / W)
    if (!scale) return
    overlay.width = Math.round(W * scale)
    overlay.height = Math.round(H * scale)
    air!.setTransform(overlay.width / W, 0, 0, overlay.height / H, 0, 0)
    draw(0)
  }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    play()
  })
  const resize = new ResizeObserver(size)
  viewport.observe(stage)
  resize.observe(stage)
  reduce.addEventListener('change', settle)
  document.addEventListener('visibilitychange', play)
  Promise.all(frames.map((img) => img.decode()))
    .then(() => {
      if (disposed) return
      size()
      ready = true
      settle()
      stage.classList.add('ready')
    })
    .catch(() => {
      // If decoding or compositing fails the original static hero stays available.
      ready = false
      canvas.hidden = overlay.hidden = branches.hidden = true
      stage.classList.remove('ready')
    })
  return {
    update(season: Season, dark: boolean) {
      if (target !== season) {
        delete stage.dataset.treeUsed
        delete stage.dataset.riverUsed
        start = { ...view }
        target = season
        progress = 0
        burstBudget = 0
        stage.dataset.phase = 'changing'
        water.clear()
      }
      if (lightGoal !== Number(dark)) {
        lightFrom = light
        lightGoal = Number(dark)
        dayProgress = 0
      }
      if (reduce.matches || !visible) settle()
    },
    touch(event?: MouseEvent, move = false) {
      if (!ready || (move && reduce.matches)) return
      const bounds = canvas.getBoundingClientRect()
      const x = event ? ((event.clientX - bounds.left) * W) / bounds.width : 952
      const y = event ? ((event.clientY - bounds.top) * H) / bounds.height : 622
      if (
        x < 0 ||
        y < shore ||
        x > W ||
        y > H ||
        base.isPointInPath(figure(), x, y, 'evenodd') ||
        (y < 525 && x > 1540)
      )
        return
      if (move && (elapsed - lastTouch < 0.27 || Math.hypot(x - lastX, y - lastY) < 63)) return
      lastTouch = elapsed
      lastX = x
      lastY = y
      if ((view.ice > 0.5 && target === 'winter') || (view.ice < 0.5 && target !== 'winter')) {
        if (!move) stage.dataset.riverUsed = 'true'
        water.touch(x, y, target === 'winter', elapsed)
        draw(0)
      }
    },
    shake() {
      if (!ready) return
      taps = elapsed - shakeAt < 1.25 ? Math.min(taps + 1, 4) : 1
      shakeAt = elapsed
      stage.dataset.shake = String(taps)
      stage.dataset.treeUsed = 'true'
      const kind: Cover = view.crimson > 0.42 ? 'crimson' : target
      if (reduce.matches) {
        weather.seed(view)
        weather.release(kind, 18)
        draw(0)
        return
      }
      weather.release(kind, (kind === 'winter' ? 20 : 9) + 6 * taps)
      dirty = true
      draw(0)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      viewport.disconnect()
      resize.disconnect()
      reduce.removeEventListener('change', settle)
      document.removeEventListener('visibilitychange', play)
    },
  }
}
