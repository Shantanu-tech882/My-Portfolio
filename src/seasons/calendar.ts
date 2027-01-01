import { useEffect, useState } from 'react'

export const seasons = ['winter', 'spring', 'summer', 'autumn'] as const
export type Season = (typeof seasons)[number]
export type Choice = Season | 'auto'
export const seasonNow = (date = new Date()) => seasons[Math.floor(((date.getMonth() + 1) % 12) / 3)]

export function savedSeason(): Choice {
  try {
    const saved = localStorage.getItem('ss-season')
    return seasons.find((s) => s === saved) ?? 'auto'
  } catch {
    return 'auto'
  }
}

export function useSeasons() {
  const [choice, choose] = useState<Choice>(savedSeason)
  const [automatic, set] = useState(seasonNow)
  useEffect(() => {
    try {
      localStorage.setItem('ss-season', choice)
    } catch {
      // Preferences are optional in private browsing.
    }
  }, [choice])
  useEffect(() => {
    let timer: number
    function refresh() {
      clearTimeout(timer)
      const now = new Date()
      set(seasonNow(now))
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 100)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  return { season: choice === 'auto' ? automatic : choice, choice, choose, automatic }
}
export type Calendar = ReturnType<typeof useSeasons>

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function ease(t: number) {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export type Blend = Record<Season | 'crimson' | 'ice' | 'snow', number>
export function still(s: Season): Blend {
  const ice = Number(s === 'winter')
  return {
    winter: ice,
    spring: Number(s === 'spring'),
    summer: Number(s === 'summer'),
    autumn: Number(s === 'autumn'),
    crimson: 0,
    ice,
    snow: ice,
  }
}

// Snapshot the displayed weights for each retarget, even halfway through a thaw.
export function between(from: Blend, to: Season, t: number) {
  const next = still(to)
  const freeze = to === 'winter'
  const delay = freeze ? (from.autumn + from.crimson) * 0.34 : 0
  const mix = (a: number, b: number, v: number) => a + (b - a) * ease(v)
  for (const key of [...seasons, 'crimson'] as const) {
    next[key] = mix(from[key], next[key], (t - delay) / (1 - delay))
  }
  if (freeze) {
    const red = next.autumn * ease(t / 0.38)
    next.autumn -= red
    next.crimson += red
  }
  next.snow = mix(from.snow, next.snow, freeze ? (t - delay) / (1 - delay) : t / 0.86)
  next.ice = mix(from.ice, next.ice, freeze ? (t - 0.34) / 0.66 : (t - 0.08) / 0.82)
  return next
}
