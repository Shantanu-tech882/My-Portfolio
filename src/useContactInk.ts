import { useLayoutEffect, useRef } from 'react'
import { useTranslation } from './language/runtime'

// Pen paths in each glyph's ink bounds. The mask reveals the actual Manrope
// text, so copy, selection, wrapping and assistive technology stay native.
const oval = 'M78 15C40 -7 7 18 10 53C11 106 89 101 91 54Q90 26 72 13'
const c = 'M91 27C66 -3 9 7 9 51C8 90 61 108 92 74'
const strokes: Record<string, string> = {
  L: 'M12 5V92H98',
  B: 'M10 96V7C106 -3 101 50 15 47C114 40 117 105 9 92',
  S: 'M91 25C68 -7 9 7 13 30C18 56 96 43 88 75C80 103 15 96 7 73',
  C: c,
  O: oval,
  N: 'M8 95V5L92 96V1',
  T: 'M1 8H99M50 8V98',
  A: 'M7 98L50 4L93 98M22 64H77',
  I: 'M50 0V100',
  a: 'M14 27C35 1 90 3 87 36V96M84 43C-40 44 17 131 87 73',
  b: 'M12 0V98M12 59C27 15 95 22 89 68C85 102 22 103 12 70',
  c,
  d: 'M87 0V98M88 61C77 20 10 19 9 65C12 105 73 103 90 68',
  e: 'M8 50H92C90 -3 8 -5 10 54C14 101 66 102 91 74',
  f: 'M97 9Q33 -3 34 28V99M0 32H91',
  g: 'M87 0V73Q77 109 11 83M87 31C70 -5 12 0 10 37C12 71 78 76 88 31',
  h: 'M10 0V97M12 55Q19 26 61 31Q93 32 90 60V98',
  i: 'M50 26V100M50 4V10',
  j: 'M77 25V77Q77 96 3 96M75 6V11',
  k: 'M13 0V100M93 25L14 68M46 54L94 99',
  l: 'M50 0V100',
  m: 'M6 0V95M7 39Q15 -7 42 15Q54 25 51 98M51 38Q66 -15 91 26L94 98',
  n: 'M11 0V98M12 42C28 -6 96 0 90 47V98',
  o: oval,
  p: 'M10 0V100M11 34C22 -5 88 0 90 36C89 70 24 75 11 37',
  r: 'M15 0V98M20 43Q42 6 95 9',
  s: 'M91 27C63 -2 15 6 13 29C11 52 93 45 89 73C86 100 28 100 10 74',
  t: 'M36 1V68Q37 97 97 91M3 25H100',
  u: 'M10 0V62C9 108 80 97 89 57M90 1V98',
  v: 'M7 4L51 96L94 0',
  w: 'M6 0L30 94L50 5L73 93L95 0',
  y: 'M5 1L44 66M94 0L39 95',
  '@': 'M66 28V63C107 87 110 7 52 6C-10 5 -9 103 78 90M65 43C55 15 27 24 27 47Q37 84 66 51',
  '©': oval + 'M66 34C22 4 26 90 65 65',
  '’': 'M55 0Q82 61 12 100',
  '.': 'M50 12V92',
  ',': 'M64 1L39 96',
  '0': oval,
  '1': 'M6 22L63 7V98',
  '2': 'M9 20C36 -16 115 14 79 43L10 91H99',
  '3': 'M8 20C80 -19 128 48 34 48C119 45 101 120 5 77',
  '4': 'M78 99V3L4 66H99',
  '5': 'M95 7H16V46C118 6 105 124 8 81',
  '6': 'M81 12C9 -8 -11 97 54 94C114 91 98 16 13 55',
  '7': 'M2 8H95L25 98',
  '8': 'M48 48C166 -7 -63 -8 48 48C170 112 -69 109 48 48',
  '9': 'M13 81C94 144 118 -12 38 7C-17 25 20 91 85 41',
}
const ns = 'http://www.w3.org/2000/svg'
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, number | string>) {
  const node = document.createElementNS(ns, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

function trace(row: HTMLElement, id: string, defs: SVGDefsElement, ctx: CanvasRenderingContext2D) {
  const style = getComputedStyle(row)
  const bounds = row.getBoundingClientRect()
  ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
  const size = parseFloat(style.fontSize)
  const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const mask = svg('mask', {
    id,
    maskUnits: 'userSpaceOnUse',
    x: -4,
    y: -4,
    width: bounds.width + 8,
    height: bounds.height + 8,
  })
  defs.append(mask)
  const caps = style.textTransform === 'uppercase'
  const count = row.textContent.replace(/\s/g, '').length
  const duration = size > 40 ? 720 : Math.min(795, count * 36)
  const step = duration / count
  const paths: SVGPathElement[] = []
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const str = text.textContent || ''
    for (let i = 0; i < str.length; i++) {
      const ch = caps ? str[i].toUpperCase() : str[i]
      if (ch === ' ') continue
      range.setStart(text, i)
      range.setEnd(text, i + 1)
      const rect = range.getBoundingClientRect()
      const m = ctx.measureText(ch)
      const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
      const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
      const x = rect.left - bounds.left - m.actualBoundingBoxLeft
      const y =
        rect.top -
        bounds.top +
        (rect.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 -
        m.actualBoundingBoxAscent
      const path = svg('path', {
        d: strokes[ch] || 'M4 4L97 96',
        transform: 'translate(' + x + ' ' + y + ') scale(' + w / 100 + ' ' + h / 100 + ')',
        stroke: 'white',
        'stroke-width': Math.max(4, size * 0.18),
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
        fill: 'none',
        pathLength: 1,
        'stroke-dasharray': 1,
        'stroke-dashoffset': 1,
      })
      mask.append(path)
      paths.push(path)
    }
  }
  row.style.maskImage = 'url(#' + id + ')'
  const at = Number(row.dataset.ink)
  const time = Math.max(74, step * 1.75)
  paths.forEach((path, index) =>
    path.animate([{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], {
      delay: at + step * index,
      duration: time,
      fill: 'forwards',
    }),
  )
  return window.setTimeout(
    () => {
      row.style.removeProperty('mask-image')
      mask.remove()
    },
    at + duration + time,
  )
}

export function useContactInk() {
  const language = useTranslation().code
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const footer = ref.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const ctx = document.createElement('canvas').getContext('2d')
    if (
      !ctx ||
      language !== 'en' ||
      motion.matches ||
      !CSS.supports('mask-image', 'url(#ink)') ||
      !window.IntersectionObserver
    )
      return
    const rows = Array.from(footer.querySelectorAll<HTMLElement>('[data-ink]'))
    const container = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' })
    container.style.position = 'absolute'
    const defs = svg('defs', {})
    container.append(defs)
    const timers: number[] = []
    const cleanup = () => {
      observer.disconnect()
      rows.forEach((row) => row.style.removeProperty('mask-image'))
      timers.forEach(clearTimeout)
      container.remove()
      window.removeEventListener('resize', cleanup)
      motion.removeEventListener('change', cleanup)
      footer.removeEventListener('focusin', cleanup)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        if (footer.contains(document.activeElement)) return
        document.body.append(container)
        window.addEventListener('resize', cleanup)
        motion.addEventListener('change', cleanup)
        footer.addEventListener('focusin', cleanup)
        timers.push(window.setTimeout(cleanup, 1600))
        rows.forEach((row, i) => timers.push(trace(row, 'contact-ink-' + i, defs, ctx)))
      },
      { threshold: 0.15 },
    )
    observer.observe(footer.querySelector('.eyebrow')!)
    return cleanup
  }, [])
  return ref
}
