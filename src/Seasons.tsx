import { tr } from './language/runtime'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  Flower2,
  Leaf,
  Pointer,
  Snowflake,
  SunMedium,
} from 'lucide-react'
import { seasons, type Calendar, type Choice, type Season } from './seasons/calendar'
import { createLandscape } from './seasons/landscape'
import './seasons.css'

const icons = {
  winter: Snowflake,
  spring: Flower2,
  summer: SunMedium,
  autumn: Leaf,
  auto: CalendarDays,
}
const months = { winter: 'Dec – Feb', spring: 'Mar – May', summer: 'Jun – Aug', autumn: 'Sep – Nov' }
const label = (s: Choice) => (s === 'auto' ? tr('Automatic') : tr(s[0].toUpperCase() + s.slice(1)))
const options: Choice[] = ['auto', ...seasons]

export function SeasonPicker({ calendar, closeNav }: { calendar: Calendar; closeNav: () => void }) {
  const { season, choice, choose, automatic } = calendar
  const [open, show] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const Icon = icons[season]
  function close() {
    show(false)
    trigger.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!open) return
    function outside(e: Event) {
      if (!wrap.current?.contains(e.target as Node)) show(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  useLayoutEffect(() => {
    if (open)
      wrap.current
        ?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?.focus({ preventScroll: true })
  }, [open])
  return (
    <div
      className="season-picker"
      ref={wrap}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault()
          close()
          return
        }
        if (!['ArrowUp', 'ArrowDown', 'End', 'Home'].includes(e.key)) return
        e.preventDefault()
        if (!open) {
          closeNav()
          show(true)
          return
        }
        const buttons = Array.from(
          wrap.current!.querySelectorAll<HTMLButtonElement>('.season-list button'),
        )
        const i = buttons.indexOf(e.target as HTMLButtonElement)
        buttons[
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? buttons.length - 1
              : (i + (e.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length
        ]?.focus()
      }}
    >
      <button
        className="season-toggle"
        ref={trigger}
        onClick={() => {
          closeNav()
          show(!open)
        }}
        aria-label={
          tr('Change season,') + ' ' + label(season) + (choice === 'auto' ? tr(', automatic') : '')
        }
        aria-expanded={open}
        aria-controls={open ? 'season-options' : undefined}
      >
        <Icon size={18} />
        <span>{label(season)}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div
          className="season-list"
          id="season-options"
          role="group"
          aria-label={tr('Choose a season')}
        >
          {options.map((key) => {
            const Glyph = icons[key]
            return (
              <button
                key={key}
                data-choice={key}
                aria-pressed={choice === key}
                onClick={() => {
                  choose(key)
                  close()
                }}
              >
                <Glyph size={17} />
                {label(key)}
                <small>{key === 'auto' ? label(automatic) : tr(months[key])}</small>
                {choice === key && <Check size={15} />}
              </button>
            )
          })}
          <p>
            {tr('Tap the tree to shake its branches.')}{' '}
            {season === 'winter'
              ? tr('Tap the ice to crack it.')
              : tr('Touch the river to make ripples.')}
          </p>
        </div>
      )}
    </div>
  )
}

export function Seasons({ season, dark }: { season: Season; dark: boolean }) {
  const scenery = useRef<HTMLCanvasElement>(null)
  const life = useRef<HTMLCanvasElement>(null)
  const world = useRef<ReturnType<typeof createLandscape>>(null)
  useLayoutEffect(() => {
    const scene = createLandscape(scenery.current!, life.current!, season, dark)
    world.current = scene
    return () => {
      scene?.dispose()
      world.current = null
    }
  }, [])
  useLayoutEffect(() => {
    world.current?.update(season, dark)
  }, [season, dark])
  const ice = season === 'winter'
  return (
    <>
      <canvas ref={scenery} className="terrain" aria-hidden="true" />
      <canvas className="boughs" aria-hidden="true" />
      <canvas ref={life} className="weather" aria-hidden="true" />
      <button
        type="button"
        className="canopy"
        aria-label={tr('Shake the tree')}
        title={tr('Shake the tree')}
        onClick={() => world.current?.shake()}
      >
        <span className="scene-cue" aria-hidden="true">
          <Pointer size={15} />
        </span>
      </button>
      <button
        type="button"
        className="branch-end"
        aria-label={tr('Shake the overhanging branch')}
        tabIndex={-1}
        title={tr('Shake the overhanging branch')}
        onClick={() => world.current?.shake()}
      >
        <span className="scene-cue twig" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="river"
        aria-label={ice ? tr('Crack the ice') : tr('Ripple the river')}
        title={ice ? tr('Crack the ice') : tr('Ripple the river')}
        onClick={(e) => world.current?.touch(e.detail ? e.nativeEvent : undefined)}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) world.current?.touch(e.nativeEvent, true)
        }}
      >
        <span className="scene-cue" aria-hidden="true">
          <Pointer size={15} />
        </span>
      </button>
    </>
  )
}
