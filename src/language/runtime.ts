import { useSyncExternalStore } from 'react'
import { basics, complete, lookup, type Language } from './catalog'
import { essential } from './essential'
import { messages } from './messages'
import { translate } from './translate'

type Phase = 'ready' | 'translating' | 'partial' | 'unavailable'
type Choice = Language & { phase: Phase; requested?: Language }
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const key = 'ss-language'
const cacheKey = 'ss-translation-v1'
const source = messages.map((m) => m[0])
function saved(name: string) {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}
function store(name: string, value: string) {
  try {
    localStorage.setItem(name, value)
  } catch {
    /* private session */
  }
}
let state: Choice = { ...lookup('en'), phase: 'ready' }
let words = new Map<string, string>()
let controller: AbortController | undefined
function notify(next: Choice) {
  state = next
  listeners.forEach((fn) => fn())
}
function pack(code: string, shortcut = true) {
  if (code === 'en') return new Map<string, string>()
  if (code === 'hi' || code === 'bn')
    return new Map(messages.map((m) => [m[0], m[code === 'hi' ? 1 : 2]]))
  const local = essential(code, shortcut)
  try {
    const cached = JSON.parse(saved(cacheKey) ?? 'null')
    if (
      cached?.code === code &&
      cached.source === JSON.stringify(source) &&
      Array.isArray(cached.text) &&
      cached.text.length === source.length &&
      cached.text.every((v: unknown) => typeof v === 'string' && v.length > 0 && v.length < 4000)
    ) {
      source.forEach((s, i) => local.set(s, cached.text[i]))
    }
  } catch {
    /* ignore stale data */
  }
  return local
}
const fullSet = (dictionary: Map<string, string>) => source.every((s) => dictionary.has(s))
export function localized(sourceText: string) {
  return words.get(sourceText)
}
export function tr(sourceText: string) {
  return localized(sourceText) ?? sourceText
}
export const currentLanguage = () => state.code
export function useTranslation() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}
export function clearMessage() {
  notify({ ...lookup(state.code), phase: 'ready' })
}
function apply(lang: Language, copy: Map<string, string>, phase: Phase) {
  words = copy
  store(key, lang.code)
  notify({ ...lang, phase })
}
export async function choose(lang: Language) {
  controller?.abort()
  const current = (controller = new AbortController())
  const draft = pack(lang.code, basics(lang.code))
  if (complete(lang.code) || fullSet(draft)) return apply(lang, draft, 'ready')
  if (basics(lang.code)) return apply(lang, draft, 'partial')
  const previous = lookup(state.code)
  notify({ ...previous, phase: 'translating', requested: lang })
  try {
    await translate(
      lang,
      source.filter((s) => !draft.has(s)),
      draft,
      current.signal,
    )
  } catch {
    /* offer the local edition on a network failure */
  }
  if (current.signal.aborted) return
  const full = fullSet(draft)
  if (full)
    store(
      cacheKey,
      JSON.stringify({
        code: lang.code,
        source: JSON.stringify(source),
        text: source.map((s) => draft.get(s)),
      }),
    )
  if (!full) for (const [key, value] of essential(lang.code)) if (!draft.has(key)) draft.set(key, value)
  if (!draft.size) {
    notify({ ...previous, phase: 'unavailable', requested: lang })
    return
  }
  apply(lang, draft, full ? 'ready' : 'partial')
}
export function cancel() {
  controller?.abort()
  clearMessage()
}
// Restore cached editions without making requests during page load.
export function restore() {
  const lang = lookup(saved(key))
  const initial = pack(lang.code)
  if (complete(lang.code) || fullSet(initial)) apply(lang, initial, 'ready')
  else if (initial.size) apply(lang, initial, 'partial')
}
