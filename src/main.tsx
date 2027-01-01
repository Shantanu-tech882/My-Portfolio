import { tr, localized, useTranslation, restore, currentLanguage } from './language/runtime'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { homeHref, pageHref, useRoute, readRoute, type Route } from './navigation'
import { updateMetadata } from './pages'
import { createRoot, hydrateRoot } from 'react-dom/client'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Github,
  Linkedin,
  Mail,
  Menu,
  Moon,
  Sun,
  X,
  MapPin,
} from 'lucide-react'
import { goToContact, profile } from './profile'
import { Home } from './Home'
import { Resume } from './Resume'
import { CaseStudy } from './CaseStudy'
import day from './assets/day.webp'
import night from './assets/night.webp'
import './style.css'
import './cases.css'
import './outstand.css'
import './profitness.css'
import { useContactInk } from './useContactInk'
import { Journey, homeSections } from './Journey'
import { InkMark, Ridge, ScrollCue } from './Landmarks'
import './journey.css'
import { SeasonPicker, Seasons } from './Seasons'
import { PageWeather } from './PageWeather'
import { useSeasons, seasonNow, savedSeason, type Calendar, type Season } from './seasons/calendar'
import './achievement.css'
import './resume.css'
import { LanguagePicker } from './language/LanguagePicker'
import './language/language.css'
import './usability.css'
import './contact.css'
import { ContactForm } from './ContactForm'

function Signature() {
  const [open, setOpen] = useState(false)
  const timer = useRef<number | null>(null)
  const ignoreMouseUntil = useRef(0)
  const pointerType = useRef('')
  const hovered = useRef(false)
  const clearTimer = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }
  const revealBriefly = () => {
    clearTimer()
    setOpen(true)
    timer.current = window.setTimeout(() => {
      timer.current = null
      setOpen(false)
    }, 2400)
  }
  useEffect(() => clearTimer, [])
  return (
    <a
      className={'brand ' + (open ? 'unfold' : '')}
      href={homeHref('top')}
      onPointerDown={(e) => {
        pointerType.current = e.pointerType
        if (e.pointerType !== 'mouse') {
          hovered.current = false
          ignoreMouseUntil.current = performance.now() + 800
          revealBriefly()
        }
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse' && performance.now() >= ignoreMouseUntil.current) {
          hovered.current = true
          clearTimer()
          setOpen(true)
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && performance.now() >= ignoreMouseUntil.current) {
          hovered.current = false
          clearTimer()
          setOpen(false)
        }
      }}
      onPointerCancel={(e) => {
        if (e.pointerType === 'mouse') {
          hovered.current = false
          clearTimer()
          setOpen(false)
        }
      }}
      onBlur={() => {
        if (!hovered.current && timer.current === null) {
          setOpen(false)
        }
      }}
      onClick={(e) => {
        if (e.detail === 0 || pointerType.current !== 'mouse') {
          revealBriefly()
        }
      }}
      aria-label="Shantanu Shaw"
    >
      <span aria-hidden="true" className="initial first">
        <svg viewBox="0 0 38 40">
          <path d="M34 4H18C5 4 3 14 16 18L23 20C37 24 32 36 19 36H2" />
        </svg>
        <b>hantanu</b>
      </span>
      <span aria-hidden="true" className="initial second">
        <svg viewBox="0 0 38 40">
          <path d="M36 4H19C6 4 1 16 15 20L22 22C35 26 33 36 20 36H4" />
        </svg>
        <b>haw</b>
      </span>
    </a>
  )
}

type ThemeProps = { dark: boolean; toggleTheme: () => void }
function Header({
  dark,
  toggleTheme,
  route,
  calendar,
}: { route: Route; calendar?: Calendar } & ThemeProps) {
  const [menuOpen, setMenuOpen] = useState(false),
    [raised, setRaised] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const menuBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const scroll = () => setRaised(window.scrollY > 28)
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [])
  useEffect(() => {
    setMenuOpen(false)
  }, [route])
  useEffect(() => {
    function click(e: Event) {
      if (!ref.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        menuBtn.current?.focus()
      }
    }
    document.addEventListener('pointerdown', click)
    document.addEventListener('focusin', click)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('focusin', click)
      document.removeEventListener('keydown', escape)
    }
  }, [menuOpen])
  const resume = tr('Résumé')
  return (
    <header
      ref={ref}
      className={'header ' + (raised || menuOpen ? 'raised ' : '') + (menuOpen ? 'expanded' : '')}
    >
      <div className="container head-in" dir="ltr">
        <Signature />
        <nav id="nav" aria-label={tr('Main')} onClick={() => setMenuOpen(false)}>
          {Object.entries(homeSections).map(([id, label]) => (
            <a
              key={id}
              href={homeHref(id, route.page !== 'home')}
              className={id === 'top' ? 'mobile-only' : undefined}
            >
              {tr(label)}
            </a>
          ))}
          <a className="mobile-only" href={pageHref('resume')}>
            {resume} <ArrowUpRight size={15} />
          </a>
        </nav>
        <div className="tools">
          {calendar && <SeasonPicker calendar={calendar} closeNav={() => setMenuOpen(false)} />}
          <button
            className="theme icon"
            aria-label={dark ? tr('Switch to morning') : tr('Switch to moonlight')}
            onClick={() => {
              setMenuOpen(false)
              toggleTheme()
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <LanguagePicker closeNav={() => setMenuOpen(false)} />
          <a href={pageHref('resume')} className="resume-link pill secondary">
            {resume} <ArrowUpRight size={16} />
          </a>
          <button
            ref={menuBtn}
            aria-label={tr('Menu')}
            className="mobile-only icon"
            aria-controls="nav"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

function Socials() {
  return (
    <div className="socials">
      <a href={profile.github} aria-label="GitHub" target="_blank" rel="noopener noreferrer">
        <Github />
      </a>
      <a href={profile.linkedin} aria-label="LinkedIn" target="_blank" rel="noopener noreferrer">
        <Linkedin />
      </a>
      <a
        href="#contact"
        onClick={(e) => goToContact(e)}
        title={tr('Write to Shantanu')}
        aria-label={tr('Write to Shantanu')}
      >
        <Mail />
      </a>
    </div>
  )
}

function Clock() {
  const time = () =>
    new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: profile.timeZone,
    }).format(new Date())
  const [now, setNow] = useState('')
  useEffect(() => {
    setNow(time())
    const timer = setInterval(() => setNow(time()), 10000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="location">
      <MapPin size={15} />
      {tr('Jharkhand, India')}
      <span />
      {now}
    </div>
  )
}

// Rings live on the open water only. They never displace the portrait.
function Water() {
  const surface = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = surface.current
    if (!host) return
    let last = 0
    function wave(e: PointerEvent) {
      if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const b = host.getBoundingClientRect(),
        px = e.clientX - b.x,
        py = e.clientY - b.y
      if (px < 0 || py < 0 || px > b.width || py > b.height || performance.now() - last < 340) return
      if (px / b.width > 0.35 && px / b.width < 0.95 && py / b.height < 0.89) return
      last = performance.now()
      const ring = document.createElement('i')
      ring.style.left = px + 'px'
      ring.style.top = py + 'px'
      host.appendChild(ring)
      ring.addEventListener('animationend', () => ring.remove(), { once: true })
      window.setTimeout(() => ring.remove(), 2200)
    }
    window.addEventListener('pointermove', wave, { passive: true })
    window.addEventListener('pointerdown', wave, { passive: true })
    return () => {
      window.removeEventListener('pointermove', wave)
      window.removeEventListener('pointerdown', wave)
    }
  }, [])
  return <div className="water" ref={surface} aria-hidden="true" />
}

function ClassicHero({ dark, season }: { dark: boolean; season: Season }) {
  return (
    <section className="hero" aria-labelledby="name" data-season={classic ? undefined : season}>
      <div className={classic ? 'stage' : 'stage seasonal'}>
        <img
          src={day}
          fetchPriority={dark ? 'low' : 'high'}
          width="1672"
          height="941"
          alt="Shantanu working at a desk beside a mountain lake"
        />
        <img
          className="night"
          src={night}
          fetchPriority={dark ? 'high' : 'low'}
          width="1672"
          height="941"
          alt=""
        />
        <img
          className="night reflection"
          src={night}
          fetchPriority={dark ? 'high' : 'low'}
          width="1672"
          height="941"
          alt=""
        />
        {classic ? <Water /> : <Seasons season={season} dark={dark} />}
      </div>
      {!classic && <Ridge />}
      <div dir="ltr" className="container hero-inner">
        <div className="identity">
          <div className="eyebrow">{tr('Full-Stack & Creative Developer')}</div>
          <h1 id="name" lang="en" dir="ltr">
            Shantanu
            <br />
            Shaw<span className="period">.</span>
          </h1>
          <p className="signature" dir="auto">
            {localized('I love turning “There has to be a better way” into “Here, try this.”') ?? (
              <>
                I love turning “There has to be a better way”
                <br className="desktop-break" /> into <em>“Here, try this.”</em>
              </>
            )}
          </p>
          <div className="hero-actions">
            <a className="pill primary" href="#work">
              {tr('Explore my work')} <ArrowDown size={18} />
            </a>
            <a className="pill secondary" href="#contact" onClick={(e) => goToContact(e)}>
              {tr('Let’s connect')} <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
      </div>
      <div className="container hero-base">
        <Socials />
        <a href="#about" className="scroll">
          {tr('Scroll to explore')}
          {classic ? <span /> : <ScrollCue />}
        </a>
        <Clock />
      </div>
    </section>
  )
}

function Footer({ dark }: { dark: boolean }) {
  const ref = useContactInk()
  return (
    <footer id="contact" ref={ref}>
      <div className="container">
        <div className="eyebrow">
          <span data-ink="0">{tr('Contact')}</span>
        </div>
        <h2>
          <span data-ink="65">
            {tr('Let’s talk')}
            <span className="period">.</span>
          </span>
        </h2>
        <p>
          <span data-ink="240">
            {tr('I’m open to internships, developer roles and freelance projects.')}
          </span>
        </p>
        <ContactForm dark={dark} />
        <InkMark />
        <div className="endline">
          <span data-ink="610" suppressHydrationWarning>
            © {new Date().getFullYear()} Shantanu Shaw
          </span>
          <Socials />
          <a href="#top">
            <span data-ink="685">{tr('Back to top')}</span> <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  )
}

function readTheme() {
  try {
    return localStorage.getItem('ss-theme')
  } catch {
    return null
  }
}
function saveTheme(value: 'day' | 'night') {
  try {
    localStorage.setItem('ss-theme', value)
  } catch {
    /* Storage is optional. */
  }
}

// The same choice applies to Vite, production and the double-clickable HTML.
const classic =
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('hero') === 'classic'

export function App({ initial }: { initial: Route }) {
  const calendar = useSeasons()
  const [dark, mode] = useState(() => readTheme() === 'night')
  const route = useRoute(initial)
  const { page, anchor } = route
  const theme = { dark, toggleTheme: () => mode((v) => !v) }
  const locale = useTranslation()
  useLayoutEffect(() => {
    document.documentElement.lang = locale.code
    document.documentElement.dir = locale.rtl ? 'rtl' : 'ltr'
  }, [locale])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'night' : 'day'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#041223' : '#faf7f1')
    saveTheme(dark ? 'night' : 'day')
  }, [dark])
  const last = useRef<string | null>(null)
  useLayoutEffect(() => {
    updateMetadata(page)
    if (locale.code !== 'en') {
      if (page === 'resume') document.title = tr('Résumé') + ' — Shantanu Shaw'
      if (page === 'home') document.title = 'Shantanu Shaw — ' + tr('Full-Stack & Creative Developer')
    }
  }, [page, locale])
  useLayoutEffect(() => {
    const oldPage = last.current
    last.current = page
    const target = document.getElementById(anchor || 'top')
    if (oldPage !== page) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (oldPage !== null) document.getElementById('content')?.focus({ preventScroll: true })
      target?.scrollIntoView({ behavior: 'instant' })
      if (oldPage === 'resume' && anchor === 'contact')
        document.getElementById('contact-name')?.focus({ preventScroll: true })
    } else target?.scrollIntoView()
  }, [page, anchor])
  return (
    <>
      <div id="top" />
      <a
        className="skip"
        href="#content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        {tr('Skip to content')}
      </a>
      <Header {...theme} route={route} calendar={!classic && page === 'home' ? calendar : undefined} />
      <main tabIndex={-1} id="content">
        {page === 'resume' ? (
          <Resume />
        ) : page === 'outstand' || page === 'profitness' ? (
          <CaseStudy key={page} project={page} />
        ) : (
          <>
            <ClassicHero dark={dark} season={calendar.season} />
            <Home {...theme} />
          </>
        )}
      </main>
      {!classic && page !== 'resume' && (
        <PageWeather season={calendar.season} dark={dark} page={page === 'home' ? '' : page} />
      )}
      {page !== 'resume' && <Footer key={'contact-' + locale.code + page} dark={dark} />}
      {page !== 'resume' && !classic && (
        <Journey key={page} project={page === 'outstand' || page === 'profitness' ? page : ''} />
      )}
    </>
  )
}
// Hydrate the pre-rendered view when it matches the visitor's preferences.
// A saved theme, language, season or legacy deep link can require a different tree.
if (typeof document !== 'undefined') {
  restore()
  const root = document.getElementById('root')!
  const initial = readRoute()
  const app = <App initial={initial} />
  const canHydrate =
    root.dataset.page === initial.page &&
    !classic &&
    readTheme() !== 'night' &&
    currentLanguage() === 'en' &&
    (initial.page !== 'home' || (root.dataset.season === seasonNow() && savedSeason() === 'auto'))
  if (canHydrate) hydrateRoot(root, app)
  else createRoot(root).render(app)
}
