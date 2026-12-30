import { tr } from './language/runtime'
import { useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import { ArrowLeft, ArrowRight, Maximize2, MoveRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import sih from './assets/certificates/sih.jpg'
import mis from './assets/certificates/mis.jpg'
import java from './assets/certificates/java.jpg'
import horizon from './assets/certificates/horizon.webp'

const certificates = [
  {
    title: 'Smart India Internal Hackathon',
    detail: '2nd place · Arka Jain University',
    date: '26 Aug 2026',
    image: sih,
    quote: 'I share this with my five teammates. Our best ideas came from listening to each other.',
  },
  {
    title: 'Management Information System',
    detail: 'Elite certificate · NPTEL, IIT Kharagpur',
    date: 'Jul – Oct 2026',
    image: mis,
    quote: 'Before I design a dashboard, I ask what decision it should help someone make.',
  },
  {
    title: 'Programming in Java',
    detail: 'Course certificate · NPTEL, IIT Kharagpur',
    date: 'Jan – Apr 2026',
    image: java,
    quote: 'Java taught me to break a difficult problem into small pieces I can test.',
  },
  {
    title: 'Hack Horizon 2.0',
    detail: 'Participation · Arka Jain University',
    date: '10 – 11 Apr 2026',
    image: horizon,
    quote: 'With 24 hours to build, I learned to pick one problem and give it my full attention.',
  },
]
const count = certificates.length
const serial = (n: number) => String(n).padStart(2, '0')
const wrap = (n: number) => (n + count) % count
type State = { current: number; previous: number; direction: number }
const initial: State = { current: 0, previous: -1, direction: 1 }

function caption(i: number) {
  const { title, detail, date } = certificates[i]
  return tr(title) + ', ' + tr(detail) + ', ' + tr(date)
}

export function Achievement() {
  const [{ current, previous, direction }, set] = useState(initial)
  const [reading, open] = useState(false)
  const [zoom, setZoom] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const finger = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const item = certificates[current]

  useLayoutEffect(() => {
    if (!reading) return
    const dialog = viewer.current!
    const opener = trigger.current
    dialog.showModal()
    dialog.querySelector<HTMLButtonElement>('[data-close-certificate]')?.focus()
    return () => {
      if (dialog.open) dialog.close()
      opener?.focus({ preventScroll: true })
    }
  }, [reading])

  useLayoutEffect(() => {
    const box = view.current
    if (box) {
      box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2
      box.scrollTop = (box.scrollHeight - box.clientHeight) / 2
    }
  }, [zoom, current, reading])

  function close() {
    setZoom(false)
    open(false)
  }
  function choose(next: number, way?: number) {
    if (next === current) return
    setZoom(false)
    set({ current: next, previous: current, direction: way ?? Math.sign(next - current) })
  }
  function step(by: number) {
    choose(wrap(current + by), by)
  }
  function keys(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (zoom && e.target === view.current) return
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const next = by ? wrap(current + by) : e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : -1
    if (next === -1) return
    e.preventDefault()
    choose(next, by || undefined)
    if (list.current?.contains(e.target as Node)) {
      list.current.querySelectorAll('button')[next].focus({ preventScroll: true })
    }
  }
  const swipe = {
    onTouchStart(e: TouchEvent) {
      const t = e.touches[0]
      swiped.current = false
      finger.current = !zoom && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
    },
    onTouchEnd(e: TouchEvent) {
      const start = finger.current
      finger.current = null
      if (!start || zoom || e.touches.length) return
      const t = e.changedTouches[0]
      const dx = t.clientX - start.x
      if (Math.abs(dx) > 42 && Math.abs(dx) > 1.45 * Math.abs(t.clientY - start.y)) {
        swiped.current = true
        step(dx < 0 ? 1 : -1)
      }
    },
    onTouchCancel() {
      finger.current = null
    },
  }
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.setProperty('--lean', 'rotateY(' + x * 7 + 'deg) rotateX(' + -y * 6 + 'deg)')
  }
  function controls() {
    return (
      <div className="folio-controls">
        <button
          className="folio-arrow"
          type="button"
          aria-label={tr('Previous certificate')}
          onClick={() => step(-1)}
        >
          <ArrowLeft size={19} />
        </button>
        <span aria-hidden="true">
          {serial(current + 1)} <i>/</i> {serial(count)}
        </span>
        <button
          className="folio-arrow"
          type="button"
          aria-label={tr('Next certificate')}
          onClick={() => step(1)}
        >
          <ArrowRight size={19} />
        </button>
      </div>
    )
  }
  return (
    <section
      id="achievement"
      aria-labelledby="achievement-title"
      className="section container honours"
      onKeyDown={keys}
    >
      <div className="folio-index">
        <div className="eyebrow">{tr('Certificates')}</div>
        <h2 id="achievement-title">
          {tr('Achievement')}
          <span className="period">.</span>
        </h2>
        <div className="folio-list" role="group" aria-label={tr('Choose a certificate')} ref={list}>
          {certificates.map(({ title, detail }, i) => (
            <button key={title} type="button" aria-pressed={current === i} onClick={() => choose(i)}>
              <span className="folio-number" aria-hidden="true">
                {serial(i + 1)}
              </span>
              <span>
                <strong>{tr(title)}</strong>
                <small>{tr(detail)}</small>
              </span>
              <MoveRight aria-hidden="true" size={22} />
            </button>
          ))}
        </div>
      </div>
      <figure className="folio-display" data-direction={direction}>
        <button
          type="button"
          className="folio-sheet"
          aria-haspopup="dialog"
          aria-label={tr('Enlarge certificate for') + ' ' + tr(item.title)}
          {...swipe}
          onClick={(e) => {
            if (!swiped.current || !e.detail) {
              trigger.current = e.currentTarget
              open(true)
            }
            swiped.current = false
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== 'touch') swiped.current = false
          }}
          onPointerMove={tilt}
          onPointerLeave={(e) => e.currentTarget.style.removeProperty('--lean')}
        >
          <span className="folio-deck" aria-hidden="true">
            {certificates.map(({ title, image }, i) => (
              <span
                key={title}
                className="folio-paper"
                data-portrait={image === horizon}
                data-state={current === i ? 'front' : previous === i ? 'leaving' : 'stored'}
              >
                <img src={image} alt="" loading="lazy" draggable={false} />
              </span>
            ))}
          </span>
        </button>
        <div className="folio-bar">
          <button
            type="button"
            className="folio-expand"
            aria-haspopup="dialog"
            onClick={(e) => {
              trigger.current = e.currentTarget
              open(true)
            }}
          >
            <Maximize2 size={15} /> {tr('View certificate')}
          </button>
          {controls()}
        </div>
        <figcaption aria-live="polite" aria-atomic="true">
          <div className="folio-current">
            <strong>{tr(item.title)}</strong>
            <small>{tr(item.detail)}</small>
          </div>
          <span className="folio-date">{tr(item.date)}</span>
          <blockquote key={current}>“{tr(item.quote)}”</blockquote>
        </figcaption>
      </figure>
      {reading && (
        <dialog
          className="folio-viewer"
          ref={viewer}
          aria-labelledby="folio-name"
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
        >
          <div className="folio-dialog-head">
            <div aria-live="polite" aria-atomic="true">
              <h3 id="folio-name">{tr(item.title)}</h3>
              <small>
                {tr(item.detail)} · {tr(item.date)}
              </small>
            </div>
            <button
              type="button"
              className="folio-arrow"
              aria-label={zoom ? tr('Zoom out') : tr('Zoom in')}
              onClick={() => setZoom(!zoom)}
            >
              {zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
            </button>
            <button
              type="button"
              className="folio-arrow"
              data-close-certificate
              aria-label={tr('Close certificate')}
              onClick={close}
            >
              <X size={21} />
            </button>
          </div>
          <div
            className="folio-scroll"
            data-zoom={zoom}
            ref={view}
            {...swipe}
            tabIndex={zoom ? 0 : -1}
            role="region"
            aria-label={tr('Certificate image')}
            onClick={(e) => {
              if (e.target === e.currentTarget && !swiped.current) close()
            }}
          >
            <img
              key={current}
              src={item.image}
              alt={'Shantanu Shaw · ' + caption(current)}
              draggable={false}
            />
          </div>
          {controls()}
        </dialog>
      )}
    </section>
  )
}
