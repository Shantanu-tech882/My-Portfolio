import { useLayoutEffect, useRef } from 'react'
import { poses } from './arrival/sequence'

const looks = [40, 41, 42, 43, 1, 44, 45, 46, 47]
const reduced = '(prefers-reduced-motion: reduce)'

// The original reference stays out of the site. Each texture is a transparent
// Blender camera pass with the desk, keyboard and chair acting as holdouts.
export function Arrival() {
  const ref = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    const img = ref.current!
    const scene = img.closest<HTMLElement>('.cine-hero')!
    const motion = matchMedia(reduced)
    const savedData = (navigator as Navigator & { connection?: { saveData: boolean } }).connection
      ?.saveData
    const stop = new AbortController()
    const opts = { passive: true, signal: stop.signal }
    let visible = false,
      pending = 0,
      timer = 0,
      pose = 0,
      wanted = 0,
      age = 0,
      playhead = 0
    let focus = 1,
      previous = -1,
      returning = false,
      started = false
    const failed = new Set<number>()
    const loaded = new Set<number>()
    const loading = new Map<number, HTMLImageElement>()
    const sequence = [
      33,
      1,
      43,
      44,
      46,
      41,
      40,
      42,
      45,
      47,
      ...Array.from({ length: 38 }, (_, i) => i + 2),
    ]
    const canPlay = () =>
      visible && !document.hidden && !motion.matches && !savedData && !stop.signal.aborted

    function setFrame(frame: number) {
      if (pose === frame || !loaded.has(frame)) return
      pose = frame
      img.src = poses[frame - 1]
      img.dataset.pose = String(frame)
      const shift = Math.min(1, (frame - 1) / 31)
      scene.style.setProperty('--seat', frame >= 40 ? '0' : String(shift * shift * (3 - 2 * shift)))
    }
    // Only load motion frames when the hero is visible. Do not retain decoded
    // bitmaps for every frame. The browser can reclaim its image cache.
    function fetchFrame(frame: number) {
      if (loaded.has(frame) || loading.has(frame) || failed.has(frame)) return
      const pre = new Image()
      loading.set(frame, pre)
      pre.onload = pre.onerror = () => {
        if (stop.signal.aborted) return
        loading.delete(frame)
        if (pre.naturalWidth) loaded.add(frame)
        else {
          failed.add(frame)
          if (!pose) fetchFrame(frame === 33 ? 1 : 33)
        }
        if (frame === wanted) setFrame(frame)
        if (!pose) setFrame(loaded.has(33) ? 33 : 1)
        queue()
      }
      pre.src = poses[frame - 1]
    }
    function queue() {
      if (!canPlay()) return
      while (sequence.length && loading.size < 3) fetchFrame(sequence.shift()!)
    }
    function show(frame: number) {
      wanted = frame
      if (loaded.has(frame)) setFrame(frame)
      else if (!loading.has(frame) && loading.size < 5) fetchFrame(frame)
    }
    function tick() {
      timer = 0
      if (!canPlay()) return
      if (playhead >= 32) {
        show(33 + (age++ % 7))
        timer = window.setTimeout(tick, age % 23 === 0 ? 720 : 110)
      } else if (!returning) {
        playhead++
        show(1 + playhead)
        timer = window.setTimeout(tick, 54)
      }
    }
    function onScroll() {
      const progress = Number(scene.style.getPropertyValue('--arrival'))
      if (progress === previous) return
      const back = progress < previous
      previous = progress
      if (!canPlay()) return
      if (progress <= 0) {
        if (!started || back) {
          started = true
          returning = false
          playhead = 0
          clearTimeout(timer)
          show(focus)
          timer = window.setTimeout(tick, 4100)
        }
        return
      }
      const next = Math.round(32 * progress)
      if (!back && next < playhead) return
      returning = true
      playhead = next
      clearTimeout(timer)
      if (next === 32) tick()
      else show(1 + next)
    }
    function watch(e: PointerEvent) {
      // A pointer event can arrive before the first visibility observation.
      if (e.pointerType !== 'mouse' || previous > 0 || playhead || motion.matches || savedData) return
      const rect = img.getBoundingClientRect()
      const dx = (e.clientX - rect.left) / rect.width - 0.69
      const dy = (e.clientY - rect.top) / rect.height - 0.12
      const dir =
        looks[
          4 + (Math.abs(dx) < 0.15 ? 0 : Math.sign(dx)) + (Math.abs(dy) < 0.13 ? 0 : 3 * Math.sign(dy))
        ]
      if (dir === focus) return
      focus = dir
      if (canPlay()) show(dir)
    }
    function update() {
      clearTimeout(timer)
      clearTimeout(pending)
      if (!canPlay()) {
        if (motion.matches || savedData) {
          show(33)
          playhead = 32
        }
        return
      }
      previous = -1
      if (playhead > 0 && !returning && scene.style.getPropertyValue('--arrival') === '0') {
        previous = 0
        timer = window.setTimeout(tick, 150)
      } else {
        started = false
        onScroll()
      }
      pending = window.setTimeout(queue, 100)
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    io.observe(scene)
    scene.addEventListener('arrival', onScroll, opts)
    scene.addEventListener('pointermove', watch, opts)
    document.addEventListener('visibilitychange', update, opts)
    motion.addEventListener('change', update, opts)
    show(motion.matches || savedData ? 33 : 1)
    return () => {
      stop.abort()
      clearTimeout(timer)
      clearTimeout(pending)
      io.disconnect()
      for (const pre of loading.values()) pre.onload = pre.onerror = null
    }
  }, [])
  return (
    <img
      ref={ref}
      className="arrival"
      src={matchMedia(reduced).matches ? poses[32] : poses[0]}
      alt=""
      draggable={false}
      aria-hidden="true"
    />
  )
}
