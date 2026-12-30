import { tr } from './language/runtime'
import { useLayoutEffect, useRef } from 'react'
import { crest, PocketTrail } from './Landmarks'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => v * v * (3 - 2 * v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const wave = (p: number) => 22 + 7 * Math.sin(4 * Math.PI * p)
const route = Array.from(
  { length: 121 },
  (_, i) => (i ? 'L' : 'M') + wave(i / 120).toFixed(2) + ' ' + i * 2,
).join('')
// Keep the header, keyboard order and the seven stops on the trail in sync.
export const homeSections = {
  top: 'Home',
  about: 'About me',
  work: 'Work',
  achievement: 'Achievement',
  services: 'Services',
  beyond: 'Beyond Code',
  contact: 'Contact',
}
const homeIds = Object.keys(homeSections)
const caseIds = ['top', 'tour', 'demo', 'contact']

type Paint = (p: number) => void
type Segment = { start: number; end: number; last: number; paint: Paint }

// Geometry is read only when layout changes. Scroll frames use the cached ranges.
function connect(nav: HTMLElement, ids: string[]) {
  const roots = ids.map((id) => document.getElementById(id)!)
  const stops = [...nav.querySelectorAll<HTMLElement>('.waypoint')]
  const links = [...document.querySelectorAll<HTMLElement>('.header nav a')]
  const root = document.documentElement
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const main = document.getElementById('content')!
  const footer = roots.at(-1)!
  const timeline: Segment[] = []
  const pocket = nav.querySelector<HTMLElement>('.pocket-trail')!
  const pin = nav.querySelector<HTMLElement>('.trail-pin')!
  const rail = nav.querySelector<HTMLElement>('.trail-rail')!
  const hero = main.querySelector<HTMLElement>('.hero')
  const product = main.querySelector<HTMLElement>('.case-start')
  const beyond = document.getElementById('beyond')
  const almanac = main.querySelector<SVGElement>('.almanac')
  let frame = 0,
    dirty = true,
    active = -1,
    points: number[] = [],
    progress = -1
  let drag: { id: number; start: number; moved: boolean; box: DOMRect } | null = null
  let swallow = false
  const set = (el: ElementCSSInlineStyle, name: string, val: number, unit = '') => {
    const str = +val.toFixed(4) + unit
    if (el.style.getPropertyValue('--' + name) !== str) el.style.setProperty('--' + name, str)
  }
  function segment(start: number, end: number, paint: Paint) {
    timeline.push({ start, end: Math.max(end, start + 1), last: -1, paint })
  }
  function measure() {
    dirty = false
    timeline.length = 0
    const h = innerHeight
    const top = (el: Element) => el.getBoundingClientRect().top + window.scrollY
    const bar = parseFloat(getComputedStyle(root).scrollPaddingTop) || 76
    const end = Math.max(1, root.scrollHeight - h)
    const gap = Math.min(h * 0.17, end / (ids.length * 2))
    points = roots.map((el, i) =>
      i === 0
        ? 0
        : i === ids.length - 1
          ? end
          : Math.min(end - (ids.length - i - 1) * gap, top(el) - bar),
    )
    for (let i = 1; i < points.length; i++) points[i] = Math.max(points[i - 1] + 1, points[i])
    progress = -1
    if (hero) {
      const height = hero.offsetHeight
      segment(Math.max(0, height - h), height - bar, (p) => {
        const show = ease(clamp(p / 0.32))
        const path = ease(clamp((p - 0.07) / 0.82))
        set(hero, 'rise', show)
        set(hero, 'draw', path * 100, '%')
        set(hero, 'summit', crest(path) * 0.5, '%')
      })
    }
    if (product) segment(0, product.offsetHeight, (p) => set(product, 'departure', p))
    main
      .querySelectorAll<HTMLElement>('.section, .work-item, .public-note, .services details, .beyond')
      .forEach((el) => {
        const y = top(el)
        const card = el.classList.contains('work-item')
        const row = el.matches('details,.public-note')
        const delay = card && el.previousElementSibling && innerWidth > 740 ? 0.07 : 0
        const distance = row ? 0.18 : card ? 0.58 : 0.38
        segment(y - h * (1.02 - delay), y - h * (1 - distance - delay), (p) =>
          set(el, 'arrive', ease(p)),
        )
      })
    if (almanac) {
      const at = top(almanac)
      segment(at - h, at + almanac.getBoundingClientRect().height, (p) => {
        const t = 0.1 + 0.8 * p
        set(almanac, 'sun-x', 36 + t * 408, 'px')
        set(almanac, 'sun-y', 117 - 410 * t * (1 - t), 'px')
        set(almanac, 'range-shift', p - 0.5)
      })
    }
    if (beyond)
      segment(top(beyond) - h, top(beyond) + beyond.offsetHeight, (p) => set(beyond, 'travel', p))
    const contactTop = top(footer)
    segment(contactTop - h, Math.min(end, contactTop - h * 0.48), (p) => set(footer, 'arrive', ease(p)))
    segment(Math.min(end - h * 0.22, contactTop - h * 0.78), end, (p) => set(footer, 'sign', ease(p)))
  }
  function paint() {
    frame = 0
    if (dirty) measure()
    const y = Math.max(0, scrollY)
    let i = 0
    while (i < points.length - 2 && y >= points[i + 1]) i++
    const local = clamp((y - points[i]) / (points[i + 1] - points[i]))
    const next = i + Math.round(local)
    if (next !== active) {
      active = next
      stops.forEach((el, j) => {
        if (j === active) el.setAttribute('aria-current', 'location')
        else el.removeAttribute('aria-current')
      })
      links.forEach((a) => {
        if (a.getAttribute('href') === '#' + ids[active]) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
    const ratio = (motion.matches ? next : i + local) / (points.length - 1)
    if (ratio !== progress) {
      progress = ratio
      set(rail, 'along', ratio * 100, '%')
      set(pin, 'x', wave(ratio), 'px')
      set(pin, 'angle', Math.atan(Math.cos(ratio * 4 * Math.PI) * 0.36), 'rad')
      set(pocket, 'along', ratio * 100, '%')
      set(pocket, 'crest', (crest(ratio) * 100) / 140, '%')
    }
    if (motion.matches) return
    for (const item of timeline) {
      const v = clamp((y - item.start) / (item.end - item.start))
      if (v !== item.last) {
        item.last = v
        item.paint(v)
      }
    }
  }
  const schedule = () => {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint)
  }
  const invalidate = () => {
    dirty = true
    schedule()
  }
  function pointerdown(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    swallow = false
    drag = { id: e.pointerId, start: e.clientY, moved: false, box: rail.getBoundingClientRect() }
  }
  function pointermove(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    if (!drag.moved) {
      if (Math.abs(e.clientY - drag.start) < 5) return
      drag.moved = true
      rail.setPointerCapture(e.pointerId)
      rail.dataset.scrubbing = ''
    }
    const place = clamp((e.clientY - drag.box.top) / drag.box.height) * (points.length - 1)
    const i = Math.min(points.length - 2, Math.floor(place))
    window.scrollTo({ top: lerp(points[i], points[i + 1], place - i), behavior: 'instant' })
  }
  function release(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    swallow = drag.moved
    drag = null
    delete rail.dataset.scrubbing
    if (rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId)
  }
  function clicked(e: MouseEvent) {
    if (swallow && e.detail > 0) {
      e.preventDefault()
      e.stopPropagation()
      swallow = false
    }
  }
  const observer = new ResizeObserver(invalidate)
  for (const section of [main, footer, ...main.querySelectorAll('section,.case-start')])
    observer.observe(section)
  const ac = new AbortController()
  const opts = { signal: ac.signal, passive: true }
  window.addEventListener('scroll', schedule, opts)
  window.addEventListener('resize', invalidate, opts)
  window.addEventListener('pageshow', invalidate, opts)
  document.addEventListener('visibilitychange', invalidate, opts)
  motion.addEventListener('change', invalidate, opts)
  rail.addEventListener('pointerdown', pointerdown, opts)
  window.addEventListener('pointermove', pointermove, opts)
  window.addEventListener('pointerup', release, opts)
  window.addEventListener('pointercancel', release, opts)
  rail.addEventListener('click', clicked, { capture: true, signal: ac.signal })
  root.classList.add('journey-ready')
  paint()
  return () => {
    ac.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    root.classList.remove('journey-ready')
    links.forEach((a) => a.removeAttribute('aria-current'))
  }
}

export function Journey({ project }: { project: string }) {
  const nav = useRef<HTMLElement>(null)
  const labels = project
    ? [tr('Overview'), tr('Product tour'), tr('Demo'), tr('Contact')]
    : Object.values(homeSections).map(tr)
  const ids = project ? caseIds : homeIds
  useLayoutEffect(() => connect(nav.current!, ids), [ids])
  return (
    <nav ref={nav} aria-label={tr('Page sections')} className="journey">
      <PocketTrail />
      <div className="trail-rail">
        <svg
          className="trail-map"
          aria-hidden="true"
          viewBox="0 0 44 240"
          preserveAspectRatio="none"
          fill="none"
        >
          <path d={route} className="trail-shadow" vectorEffect="non-scaling-stroke" />
          <path d={route} className="trail-rest" vectorEffect="non-scaling-stroke" />
          <path d={route} className="trail-done" vectorEffect="non-scaling-stroke" />
        </svg>
        {ids.map((id, i) => {
          const pos = i / (ids.length - 1)
          const props = {
            className: 'waypoint',
            style: { top: pos * 100 + '%', left: wave(pos) + 'px' },
            'aria-label': labels[i],
            children: (
              <>
                <span className="trail-stop" />
                <span className="trail-label" aria-hidden="true">
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  {labels[i]}
                </span>
              </>
            ),
          }
          return project ? (
            <button
              key={id}
              type="button"
              {...props}
              onClick={() => document.getElementById(id)?.scrollIntoView()}
            />
          ) : (
            <a key={id} href={'#' + id} draggable={false} {...props} />
          )
        })}
        <div className="trail-pin" aria-hidden="true">
          <svg viewBox="0 0 26 26" fill="none">
            <circle cx="13" cy="13" r="12" fill="var(--paper)" stroke="var(--gold)" />
            <path d="M13 3L17 13H9Z" fill="var(--gold)" />
            <path d="M13 23L9 13H17Z" fill="var(--ink)" />
            <circle cx="13" cy="13" r="1.35" fill="var(--paper)" />
          </svg>
        </div>
      </div>
    </nav>
  )
}
