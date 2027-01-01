import { pageHref, homeHref } from './navigation'
import { tr } from './language/runtime'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { TouchEvent as ReactTouchEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react'
import { OutstandFilm } from './OutstandFilm'
import { StudyBook } from './StudyBook'
import { profile, projects, type Project } from './profile'
import { FilmPlayer } from './FilmPlayer'
import { FitnessDemo } from './FitnessDemo'
import profitnessFilm from './assets/profitness-film.mp4'
import profitnessPoster from './assets/profitness-poster.webp'
import dashboard from './assets/dashboard.webp'
import quiz from './assets/quiz.webp'
import tutor from './assets/tutor.webp'
import timer from './assets/timer.webp'
import focus from './assets/focus.webp'
import plan from './assets/plan.webp'
import gymHome from './assets/profitness-home.webp'
import gymOpeningHours from './assets/profitness-opening-hours.webp'
import gymStrength from './assets/profitness-strength.webp'
import gymConditioning from './assets/profitness-conditioning.webp'
import gymCardio from './assets/profitness-cardio.webp'
import gymWeightManagement from './assets/profitness-weight-management.webp'
import gymBmiCalculator from './assets/profitness-bmi-calculator.webp'
import gymTrainingDays from './assets/profitness-training-days.webp'
import gymWeeklySplit from './assets/profitness-weekly-split.webp'
import gymMembership from './assets/profitness-membership.webp'
import gymFeeEnquiry from './assets/profitness-fee-enquiry.webp'
import gymTrialVisit from './assets/profitness-trial-visit.webp'

const dimensions: Record<Project, { width: number; height: number }> = {
  outstand: { width: 691, height: 1536 },
  profitness: { width: 1200, height: 2472 },
}

type Shot = [src: string, label: string]

function Product({ project }: { project: Project }) {
  const shots =
    project === 'outstand' ? [timer, quiz, dashboard] : [gymStrength, gymConditioning, gymHome]
  const size = dimensions[project]
  return (
    <div className={'product ' + project} aria-hidden="true">
      {shots.map((src) => (
        <div className="phone" key={src}>
          <img
            src={src}
            alt=""
            width={size.width}
            height={size.height}
            loading="lazy"
            decoding="async"
          />
        </div>
      ))}
    </div>
  )
}
export function Work() {
  return (
    <section id="work" className="section container">
      <div className="eyebrow">{tr('Portfolio')}</div>
      <h2>
        {tr('Selected work')}
        <span className="period">.</span>
      </h2>
      <div className="work-grid">
        {(['outstand', 'profitness'] as const).map((id) => (
          <a href={pageHref(id)} className="work-item" key={id}>
            <Product project={id} />
            <div className="work-line">
              <div>
                <h3 lang="en">{projects[id]}</h3>
                <p>
                  {id === 'outstand'
                    ? tr('AI study planner · Web & mobile')
                    : tr('Gym website · Fitness & training')}
                </p>
              </div>
              <span>
                <ArrowUpRight />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

function ScreenshotViewer({
  project,
  gallery,
  current,
  direction,
  onStep,
  onJump,
  onClose,
}: {
  project: Project
  gallery: Shot[]
  current: number
  direction: -1 | 0 | 1
  onStep: (delta: -1 | 1) => void
  onJump: (index: number) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const swipe = useRef<{ x: number; y: number; multi: boolean } | null>(null)
  const closingRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const [phase, setPhase] = useState<'entering' | 'open' | 'closing'>('entering')
  const size = dimensions[project]
  const [src, label] = gallery[current]

  const finishClose = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    onClose()
  }, [onClose])

  const requestClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose()
      return
    }
    setPhase('closing')
    timerRef.current = window.setTimeout(finishClose, 190)
  }, [finishClose])

  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    closeBtn.current?.focus({ preventScroll: true })
    let raf = 0
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('open')
    } else {
      raf = requestAnimationFrame(() => setPhase('open'))
    }
    return () => {
      cancelAnimationFrame(raf)
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (dialog.open) dialog.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    if (e.touches.length !== 1 || (window.visualViewport && window.visualViewport.scale > 1.05)) {
      swipe.current = null
      return
    }
    const touch = e.touches[0]
    swipe.current = { x: touch.clientX, y: touch.clientY, multi: false }
  }

  function handleTouchMove(e: ReactTouchEvent<HTMLDivElement>) {
    if (!swipe.current) return
    if (e.touches.length > 1 || (window.visualViewport && window.visualViewport.scale > 1.05)) {
      swipe.current.multi = true
    }
  }

  function handleTouchEnd(e: ReactTouchEvent<HTMLDivElement>) {
    const start = swipe.current
    swipe.current = null
    if (!start || start.multi || e.changedTouches.length !== 1) return
    if (window.visualViewport && window.visualViewport.scale > 1.05) return
    const end = e.changedTouches[0]
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      onStep(dx < 0 ? 1 : -1)
    }
  }

  const prevLabel = tr('Previous screen')
  const nextLabel = tr('Next screen')

  return (
    <dialog
      ref={ref}
      className={'lightbox ' + project}
      data-state={phase}
      aria-label={`${projects[project]} screenshots`}
      onCancel={(e) => {
        e.preventDefault()
        requestClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose()
      }}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          onStep(-1)
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          onStep(1)
        } else if (e.key === 'Home') {
          e.preventDefault()
          onJump(0)
        } else if (e.key === 'End') {
          e.preventDefault()
          onJump(gallery.length - 1)
        }
      }}
    >
      <div
        className="lightbox-shell"
        onClick={(e) => {
          if (e.target === e.currentTarget) requestClose()
        }}
      >
        <div className="lightbox-top">
          <div className="lightbox-meta" aria-live="polite" aria-atomic="true">
            <span className="lightbox-project" lang="en">
              {projects[project]}
            </span>
            <span className="lightbox-name">{label}</span>
            <span className="lightbox-count">
              {current + 1} / {gallery.length}
            </span>
          </div>
          <button
            ref={closeBtn}
            type="button"
            className="icon lightbox-close"
            onClick={requestClose}
            aria-label={tr('Close screenshot')}
          >
            <X />
          </button>
        </div>

        <div
          className="lightbox-stage"
          onClick={(e) => {
            if (e.target === e.currentTarget) requestClose()
          }}
        >
          <button
            type="button"
            className="icon lightbox-arrow lightbox-prev"
            onClick={() => onStep(-1)}
            aria-label={prevLabel}
          >
            <ArrowLeft />
          </button>
          <div
            className="lightbox-media"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              swipe.current = null
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) requestClose()
            }}
          >
            <img
              key={src}
              src={src}
              alt={label}
              width={size.width}
              height={size.height}
              decoding="sync"
              data-dir={direction > 0 ? 'next' : direction < 0 ? 'prev' : 'none'}
              style={{ aspectRatio: `${size.width} / ${size.height}` }}
            />
          </div>
          <button
            type="button"
            className="icon lightbox-arrow lightbox-next"
            onClick={() => onStep(1)}
            aria-label={nextLabel}
          >
            <ArrowRight />
          </button>
        </div>

        <div className="lightbox-bottom">
          <button type="button" className="icon" onClick={() => onStep(-1)} aria-label={prevLabel}>
            <ArrowLeft />
          </button>
          <span>
            {current + 1} / {gallery.length}
          </span>
          <button type="button" className="icon" onClick={() => onStep(1)} aria-label={nextLabel}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function CaseStudy({ project }: { project: Project }) {
  const study = project === 'outstand'
  const other = study ? 'profitness' : 'outstand'
  const size = dimensions[project]
  const gallery: Shot[] = study
    ? [
        [dashboard, tr('Dashboard')],
        [plan, tr('Weekly plan')],
        [tutor, tr('AI tutor')],
        [quiz, tr('Quizzes')],
        [focus, tr('Focus mode')],
        [timer, tr('Timer')],
      ]
    : [
        [gymHome, tr('Homepage')],
        [gymOpeningHours, tr('Opening hours')],
        [gymStrength, tr('Strength')],
        [gymConditioning, tr('Conditioning')],
        [gymCardio, tr('Cardio')],
        [gymWeightManagement, tr('Weight management')],
        [gymBmiCalculator, tr('BMI calculator')],
        [gymTrainingDays, tr('Training days')],
        [gymWeeklySplit, tr('Weekly split')],
        [gymMembership, tr('Membership')],
        [gymFeeEnquiry, tr('Fee enquiry')],
        [gymTrialVisit, tr('Trial visit')],
      ]
  const [current, set] = useState(0)
  const [direction, setDirection] = useState<-1 | 0 | 1>(0)
  const [expanded, setExpanded] = useState(false)
  function change(n: -1 | 1) {
    setDirection(n)
    set((s) => (s + gallery.length + n) % gallery.length)
  }
  function jump(index: number) {
    if (index === current) return
    setDirection(index > current ? 1 : -1)
    set(index)
  }
  const activeLabel = gallery[current][1]
  const openId = project + '-gallery-open'
  const viewLabel = tr('View full screen')
  return (
    <article className={'case ' + project}>
      <div className="case-start">
        <div className="container">
          <a className="line-link" href={homeHref('work')}>
            <ArrowLeft />
            {tr('All work')}
          </a>
          <div className="case-intro">
            <div>
              <div className="eyebrow">{study ? tr('01 / Education') : tr('02 / Fitness')}</div>
              <h1 lang="en">{projects[project]}</h1>
              <p>
                {study
                  ? tr('A study plan, an AI tutor and a quiet place to focus, all in one workspace.')
                  : tr(
                      'Explore four training zones at Pro Fitness Gym in Chakradharpur, plan your week and book a trial on WhatsApp.',
                    )}
              </p>
              <a
                className="pill primary"
                href="#demo"
                onClick={(e) => {
                  e.preventDefault()
                  if (study)
                    document
                      .querySelector<HTMLElement>(
                        '#demo .poster:not([inert]), #demo .invitation:not([inert]) .book-link',
                      )
                      ?.focus({ preventScroll: true })
                  else document.getElementById('bmi-title')?.focus({ preventScroll: true })
                  document.getElementById('demo')?.scrollIntoView()
                }}
              >
                {study ? tr('Open the book') : tr('Check your BMI')}
                <ArrowRight size={17} />
              </a>
              {!study && (
                <a
                  className="gym-site"
                  href={profile.profitness}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {tr('Visit website')} <ArrowUpRight size={17} />
                </a>
              )}
            </div>
            {study ? (
              <OutstandFilm />
            ) : (
              <FilmPlayer
                src={profitnessFilm}
                poster={profitnessPoster}
                label={projects.profitness}
                height={1920}
              />
            )}
          </div>
        </div>
      </div>
      <section id="tour" className="container section split feature">
        <div>
          <div className="eyebrow">{tr('Product tour')}</div>
          <h2>{study ? tr('What should I study today?') : tr('Before the first visit')}</h2>
          <p>
            {study
              ? tr(
                  'When several exams overlap, choosing a topic can take up the time you had to revise. OUT-STAND brings the weekly plan, practice questions and timer together so students can move straight from planning to practice.',
                )
              : tr(
                  'I designed the mobile tour around a first visit. Choose a training zone, build a weekly plan, then send the gym a WhatsApp message to ask about fees or arrange a trial.',
                )}
          </p>
          <div className="stack">
            {study ? 'React Native · Next.js · TypeScript · Firebase' : 'HTML · CSS · JavaScript'}
          </div>
          <div className="gallery-choices">
            {gallery.map(([, label], i) => (
              <button key={i} type="button" aria-pressed={current === i} onClick={() => jump(i)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div
          className="gallery"
          role="group"
          aria-label={tr('Screenshots')}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              change(e.key === 'ArrowLeft' ? -1 : 1)
            }
          }}
        >
          <button
            type="button"
            className="icon"
            onClick={() => change(-1)}
            aria-label={tr('Previous screen')}
          >
            <ArrowLeft />
          </button>
          <figure>
            <button
              id={openId}
              type="button"
              className="phone gallery-open"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                setExpanded(true)
              }}
              aria-haspopup="dialog"
              aria-label={`${viewLabel} · ${activeLabel}`}
            >
              <img
                key={gallery[current][0]}
                src={gallery[current][0]}
                alt={projects[project] + ' — ' + activeLabel}
                loading="lazy"
                width={size.width}
                height={size.height}
                decoding="sync"
                data-dir={direction > 0 ? 'next' : direction < 0 ? 'prev' : 'none'}
              />
            </button>
            <figcaption>
              <span aria-live="polite" aria-atomic="true">
                {current + 1} / {gallery.length} · {activeLabel}
              </span>
              <label className="gallery-hint" htmlFor={openId}>
                <Maximize2 size={13} aria-hidden="true" />
                {viewLabel}
              </label>
            </figcaption>
          </figure>
          <button
            type="button"
            className="icon"
            onClick={() => change(1)}
            aria-label={tr('Next screen')}
          >
            <ArrowRight />
          </button>
        </div>
      </section>
      {expanded && (
        <ScreenshotViewer
          project={project}
          gallery={gallery}
          current={current}
          direction={direction}
          onStep={change}
          onJump={jump}
          onClose={() => setExpanded(false)}
        />
      )}
      {study ? <StudyBook /> : <FitnessDemo />}
      <a className="container next" href={pageHref(other)}>
        <div className="eyebrow">{tr('Next project')}</div>
        <h3 lang="en">
          {projects[other]} <ArrowUpRight />
        </h3>
      </a>
    </article>
  )
}
