import { tr } from './language/runtime'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { profile } from './profile'
import poster from './assets/outstand-poster.webp'
import qr from './assets/outstand-qr.svg'

function Notes({ reverse = false }: { reverse?: boolean }) {
  return (
    <div className="notes">
      <div className="notes-top">
        OUT-STAND <span>{tr('Study notes')}</span>
      </div>
      {reverse ? (
        <>
          <div className="note-title">
            {tr('Tonight’s')} <em>{tr('plan.')}</em>
          </div>
          <ol>
            <li>{tr('Pick one topic.')}</li>
            <li>{tr('Ask the AI tutor a question.')}</li>
            <li>{tr('Take a quick quiz.')}</li>
          </ol>
          <span className="note-foot">{tr('One topic at a time.')}</span>
        </>
      ) : (
        <>
          <svg
            className="plane"
            viewBox="0 0 320 165"
            fill="none"
            aria-hidden="true"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M0 144C58 178 140 145 130 104C122 71 80 91 102 117C119 137 170 121 209 65"
              strokeDasharray="5 6"
              stroke="currentColor"
            />
            <g stroke="#3644ab" strokeWidth="2.6">
              <path d="m184 42 110-29-49 84-15-35-24 15 6-26z" fill="#cdd6ff" />
              <path d="M184 42 294 13 212 51Z" fill="#f9faff" />
              <path d="m206 77 88-64-64 49z" fill="#7188f6" />
              <path d="m294 13-49 84-15-35z" fill="#e9edff" />
              <path d="m184 42 110-29-49 84M229 61l16 36M212 51l-6 26" />
            </g>
            <path
              stroke="#5263ce"
              d="m184 68-9 3m22 9-13 9m-6 4-2 2M198 26l-7-10m15 5-3-11m-14 21-12-6"
            />
          </svg>
          <div className="note-title">
            {tr('A note to my')}
            <br /> <em>{tr('future self.')}</em>
            <svg viewBox="0 0 180 15" aria-hidden="true">
              <path
                fill="none"
                stroke="#5168d2"
                strokeLinecap="round"
                d="M3 12Q72 -1 177 5 Q114 1 39 12"
              />
            </svg>
          </div>
          <span className="note-foot">{tr('Five minutes is enough to start.')}</span>
        </>
      )}
    </div>
  )
}

export function StudyBook() {
  const [turned, turn] = useState(false)
  const link = useRef<HTMLAnchorElement>(null)
  const front = useRef<HTMLButtonElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  function show(next: boolean) {
    if (next === turned) return
    turn(next)
    requestAnimationFrame(() => (next ? link : front).current?.focus({ preventScroll: true }))
  }
  return (
    <section
      id="demo"
      className="container section notebook"
      aria-labelledby="book-label"
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          show(e.key === 'ArrowRight')
        }
      }}
    >
      <div id="book-label" className="eyebrow">
        {tr('Interactive demo')}
      </div>
      <div
        className="binding"
        data-page={turned ? '2' : '1'}
        onTouchStart={(e) => {
          const touch = e.touches[0]
          start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
        }}
        onTouchCancel={() => {
          start.current = null
        }}
        onTouchEnd={(e) => {
          const touch = start.current
          start.current = null
          if (!touch || e.changedTouches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.05)
            return
          const x = e.changedTouches[0].clientX - touch.x
          const y = e.changedTouches[0].clientY - touch.y
          if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.6) show(x < 0)
        }}
      >
        <div className="spread">
          <div className="notepaper" inert={turned}>
            <Notes />
          </div>
          <div className="invitation" inert={!turned}>
            <span className="invite-label">OUT-STAND</span>
            <blockquote>
              {tr('“One page tonight beats a hundred')} <em>{tr('tomorrows.')}</em>”
            </blockquote>
            <a
              ref={link}
              className="book-link"
              href={profile.outstand}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open OUT-STAND at out-stand.vercel.app"
            >
              <img
                src={qr}
                loading="lazy"
                alt={tr('Scan to open OUT-STAND')}
                width={444}
                height={444}
                draggable={false}
              />
              <span>
                out-stand.vercel.app <ArrowUpRight />
              </span>
            </a>
            <span className="scan-note">{tr('Scan or tap to plan your first session.')}</span>
          </div>
          <div className="sheet">
            <button
              ref={front}
              type="button"
              inert={turned}
              className="poster"
              onClick={() => show(true)}
            >
              <span className="poster-window">
                <img
                  src={poster}
                  loading="lazy"
                  width="639"
                  height="876"
                  alt={tr('OUT-STAND study planner. I’ll start tomorrow, crossed out for tonight.')}
                  draggable={false}
                />
              </span>
              <span className="poster-note">{tr('Turn your syllabus into a daily study plan.')}</span>
              <span className="turn-note">
                {tr('Click page to turn')} <ArrowRight />
              </span>
            </button>
            <div className="reverse" inert={!turned}>
              <Notes reverse />
              <button
                type="button"
                aria-label={tr('Return to the poster')}
                onClick={() => show(false)}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="book-nav">
        <button
          type="button"
          disabled={!turned}
          onClick={() => show(false)}
          aria-label={tr('Previous page')}
        >
          <ArrowLeft />
        </button>
        <span aria-live="polite" aria-atomic="true">
          0{turned ? 2 : 1} <span>/</span> 02
        </span>
        <button type="button" disabled={turned} onClick={() => show(true)} aria-label={tr('Next page')}>
          <ArrowRight />
        </button>
      </div>
    </section>
  )
}
