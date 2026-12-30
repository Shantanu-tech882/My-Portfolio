import { tr, localized } from './language/runtime'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  CircleHelp,
  Compass,
  Footprints,
  Flashlight,
  Mountain,
  Moon,
  MoveUp,
  RotateCcw,
  Ship,
  Sun,
  Truck,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import type { Controls, Status } from './valley-scene'
import './valley.css'

const controls = [
  ['WASD / arrows', 'Move or drive'],
  ['Shift / Space', 'Sprint or hop'],
  ['E', 'Board, drive or exit'],
  ['Drag / wheel', 'Orbit or zoom'],
  ['L / Esc', 'Lock or release the mouse'],
  ['H', 'Toggle headlights'],
]
export function Valley({
  dark,
  toggleTheme,
  close,
}: {
  dark: boolean
  toggleTheme: () => void
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null),
    view = useRef<HTMLDivElement>(null)
  const scene = useRef<Controls | null>(null)
  const [ready, set] = useState<'loading' | 'still' | '3d'>('loading')
  const [state, report] = useState<Status | null>(null)
  const [pause, setPause] = useState(false),
    [sound, setSound] = useState(false),
    [retry, attempt] = useState(0)
  const [mutedOnly, unsupported] = useState(false)
  const pad = useRef<HTMLButtonElement>(null),
    nub = useRef<HTMLSpanElement>(null)

  const guide = useRef<HTMLButtonElement>(null)
  const [sprinting, sprint] = useState(false)
  const [touch, setTouch] = useState(
    () => matchMedia('(any-pointer:coarse)').matches || innerWidth < 740,
  )
  const touchMode = touch && ready === '3d'
  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    function match() {
      setTouch(matchMedia('(any-pointer:coarse)').matches || innerWidth < 740)
    }
    const cancelRun = () => sprint(false)
    window.addEventListener('blur', cancelRun)
    window.addEventListener('resize', match)
    return () => {
      window.removeEventListener('blur', cancelRun)
      window.removeEventListener('resize', match)
      if (dialog.open) dialog.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    let active = true,
      lost = false
    const fallback = () => {
      lost = true
      scene.current = null
      if (active) {
        set('still')
        setPause(false)
        setSound(false)
        report(null)
      }
    }
    import('./valley-scene')
      .then(async ({ mount }) => {
        if (!active) return
        const game = await mount(
          view.current!,
          fallback,
          (s) => {
            if (active) report(s)
          },
          dark,
        )
        if (!active || lost) {
          game.dispose()
          return
        }
        scene.current = game
        set('3d')
      })
      .catch((e) => {
        if (active) {
          console.warn('Valley panorama in use.', e)
          fallback()
        }
      })
    return () => {
      active = false
      scene.current?.dispose()
      scene.current = null
    }
  }, [retry])
  useEffect(() => {
    scene.current?.theme(dark)
  }, [dark, ready])
  const walking = state?.mode === 'ON_FOOT',
    sailing = state?.mode === 'IN_BOAT'
  function stopStick() {
    if (nub.current) nub.current.style.transform = ''
    scene.current?.stick(0, 0)
  }
  function showGuide(show: boolean) {
    stopStick()
    sprint(false)
    scene.current?.pause(show)
    setPause(show)
    if (show) requestAnimationFrame(() => guide.current?.focus())
  }
  function stick(e: PointerEvent<HTMLButtonElement>) {
    const el = pad.current!
    if (!el.hasPointerCapture(e.pointerId)) return
    const b = el.getBoundingClientRect(),
      r = b.width * 0.32
    const dx = e.clientX - b.x - b.width / 2,
      dy = e.clientY - b.y - b.height / 2
    const d = Math.max(r, Math.hypot(dx, dy)),
      x = dx / d,
      y = dy / d
    nub.current!.style.transform = 'translate(' + x * r + 'px,' + y * r + 'px)'
    scene.current?.stick(Math.abs(x) < 0.16 ? 0 : x, Math.abs(y) < 0.13 ? 0 : -y)
  }
  const Icon = walking ? Footprints : sailing ? Ship : Truck
  const action = state?.action
  const tip = walking
    ? state?.label === 'Boat'
      ? tr('Walk to the boat')
      : tr('Find the trailhead rover')
    : sailing
      ? tr('Steer to') + ' ' + tr(state?.label ?? '')
      : state?.visited === 3
        ? tr('Return to the river')
        : tr('Follow the ridge trail')
  return (
    <dialog
      dir="ltr"
      ref={ref}
      className="valley"
      aria-labelledby="valley-title"
      data-ready={ready}
      data-touch={touchMode}
      data-paused={pause}
      onCancel={(e) => {
        e.preventDefault()
        if (pause) showGuide(false)
        else close()
      }}
      onKeyDown={(e) => {
        if (e.code === 'KeyE' && scene.current && state?.action) sprint(false)
        if (ready === '3d' && (e.code === 'KeyP' || e.key === '?') && !e.repeat) {
          e.preventDefault()
          showGuide(!pause)
        }
      }}
    >
      <div className="land night-land" />
      <div className="land day-land" />
      <div
        ref={view}
        tabIndex={pause ? -1 : 0}
        role="application"
        aria-label={tr(
          'Dream Valley. Use WASD to move, E to interact, P for the guide and Escape to close.',
        )}
        className="valley-view"
        hidden={ready === 'still'}
      />
      <div dir="ltr" className="valley-top" inert={pause}>
        <div className="valley-title">
          <Mountain aria-hidden />
          <div>
            <h2 id="valley-title">Dream Valley</h2>
            <small>{state?.place ?? tr('Beyond Code')}</small>
          </div>
        </div>
        <button
          type="button"
          className="icon"
          aria-label={tr('Change lighting')}
          title={tr('Change lighting')}
          onClick={toggleTheme}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        {ready === '3d' && (
          <>
            {!mutedOnly && (
              <button
                type="button"
                className="icon audio-btn"
                aria-label={tr('Nature sounds')}
                title={sound ? tr('Mute valley') : tr('Enable valley sounds')}
                aria-pressed={sound}
                onClick={async () => {
                  try {
                    const playing = await scene.current?.audio()
                    setSound(!!playing)
                  } catch {
                    unsupported(true)
                  }
                }}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
            )}
            <button
              type="button"
              className="icon"
              aria-label={tr('Field guide')}
              title={tr('Field guide (P)')}
              aria-expanded={pause}
              onClick={() => showGuide(!pause)}
            >
              <CircleHelp />
            </button>
          </>
        )}
        <button
          type="button"
          className="icon"
          aria-label={tr('Close valley')}
          title={tr('Close valley')}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <div className="valley-nav" hidden={ready !== '3d' || pause}>
        <div className="valley-heading">
          <span className="valley-bearing">
            <ArrowUp />
          </span>
          <span>{tr(state?.label ?? '')}</span>
          <small>{state?.distance} m</small>
        </div>
      </div>
      <div className="trail-marker" aria-hidden hidden={ready !== '3d' || pause}>
        <span />
      </div>
      {ready === 'loading' && (
        <div className="valley-message" role="status">
          <span className="valley-loading" />
          {tr('Preparing the valley…')}
        </div>
      )}
      {ready === 'still' && (
        <div className="valley-message" role="status">
          <p>{tr('The 3D trail needs WebGL 2. You can still enjoy the view and switch the light.')}</p>
          <button
            onClick={() => {
              set('loading')
              attempt((x) => x + 1)
            }}
          >
            {tr('Try again')}
          </button>
        </div>
      )}
      {state && ready === '3d' && !pause && (
        <>
          <div className="valley-controls">
            <div className="valley-status">
              <span className="valley-mode">
                <Icon />
              </span>
              <div>
                <div className="valley-label">
                  {walking ? tr('On foot') : sailing ? tr('Motorboat') : tr('Ridge rover')}{' '}
                  <b>{state.speed} km/h</b>
                </div>
                <div className="valley-tip">
                  {action
                    ? action === 'Exit Vehicle'
                      ? tr('Stop and take in the view')
                      : tr('Ready to') + ' ' + (localized(action) ?? action.toLowerCase())
                    : tip}
                </div>
              </div>
            </div>
            <div className="valley-keys">
              {!touchMode && (
                <>
                  <kbd>WASD</kbd>
                  {walking ? tr('Move') : tr('Drive')}
                  {walking ? (
                    <>
                      <kbd>Shift</kbd>
                      {tr('Run')}
                      <kbd>Space</kbd>
                      {tr('Hop')}
                    </>
                  ) : (
                    <>
                      <kbd>E</kbd>
                      {sailing ? tr('Dock') : tr('Exit')}
                    </>
                  )}
                  <span className="valley-drag">{tr('Drag to look')}</span>
                </>
              )}
              {!walking && !sailing && (
                <button
                  className="icon"
                  onClick={() => scene.current?.lights()}
                  aria-pressed={state.lights}
                  aria-label={tr('Headlights')}
                >
                  <Flashlight />
                </button>
              )}
              <button
                className="icon"
                onClick={() => showGuide(true)}
                aria-label={tr('Route and controls')}
                title={tr('Route and controls')}
              >
                <Compass />
              </button>
            </div>
          </div>
          {touchMode && (
            <div className="touch-drive">
              <button
                ref={pad}
                className="game-pad"
                aria-label={tr('Movement joystick')}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  stick(e)
                }}
                onPointerMove={stick}
                onLostPointerCapture={stopStick}
                onPointerCancel={stopStick}
                onPointerUp={stopStick}
              >
                <span ref={nub} />
              </button>
              {walking && (
                <div className="touch-run">
                  <button
                    className="icon"
                    aria-label={tr('Sprint')}
                    aria-pressed={sprinting}
                    onClick={() => {
                      scene.current?.sprint(!sprinting)
                      sprint(!sprinting)
                    }}
                  >
                    <Zap />
                  </button>
                  <button className="icon" aria-label={tr('Hop')} onClick={() => scene.current?.hop()}>
                    <MoveUp />
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="valley-prompt" aria-live="polite">
            {action && (
              <button
                type="button"
                onClick={() => {
                  scene.current?.interact()
                  scene.current?.sprint(false)
                  sprint(false)
                  view.current?.focus({ preventScroll: true })
                }}
              >
                {!touchMode && (
                  <>
                    {localized('Press') ? (
                      <>
                        <kbd>E</kbd>
                        {' · '}
                      </>
                    ) : (
                      <>
                        Press <kbd>E</kbd> to{' '}
                      </>
                    )}
                  </>
                )}
                {tr(action)}
                <ArrowUpRight />
              </button>
            )}
          </div>
        </>
      )}
      {pause && (
        <div
          className="guide-scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) showGuide(false)
          }}
        >
          <section className="valley-guide" aria-label={tr('Field guide')}>
            <small>Dream Valley &nbsp; / &nbsp; {tr('Paused')}</small>
            <h3>{tr('Field guide')}</h3>
            <p>
              {tr(
                'Walk along the pier to the boat. Head straight across the river to North Landing, then drive the rover along the winding trail.',
              )}
            </p>
            <ol>
              {['Pine Bridge', 'High Meadow', 'Sunset Point'].map((name, i) => (
                <li key={name} data-visited={i < (state?.visited ?? 0)}>
                  {name}
                </li>
              ))}
            </ol>
            {touchMode && (
              <p>
                {tr(
                  'Use the left stick to move. Drag to look around and pinch to zoom. Tap the lightning bolt to sprint and the arrow to hop.',
                )}
              </p>
            )}
            <dl>
              {controls.map(([key, text]) => (
                <div key={key}>
                  <dt>{tr(key)}</dt>
                  <dd>{tr(text)}</dd>
                </div>
              ))}
            </dl>
            <p>
              {tr(
                'Slow down near the shore to disembark. Brake to a stop on clear ground before leaving the rover.',
              )}
            </p>
            <div className="guide-actions">
              <button ref={guide} onClick={() => showGuide(false)}>
                {tr('Resume')}
              </button>
              <button
                onClick={() => {
                  scene.current?.reset()
                  showGuide(false)
                }}
              >
                <RotateCcw />
                {tr('Restart at pier')}
              </button>
            </div>
          </section>
        </div>
      )}
    </dialog>
  )
}
