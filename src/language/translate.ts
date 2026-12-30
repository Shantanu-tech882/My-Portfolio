import type { Language } from './catalog'

type Engine = {
  translate: (s: string, options: { signal: AbortSignal }) => Promise<string>
  destroy: () => void
}
type TranslationAPI = {
  availability: (pair: Pair) => Promise<string>
  create: (pair: Pair & { signal: AbortSignal }) => Promise<Engine>
}
type Pair = { sourceLanguage: string; targetLanguage: string }

// Prefer an installed browser language pair. Never trigger a model download.
async function installed(lang: Language, signal: AbortSignal) {
  const api = (window as Window & { Translator?: TranslationAPI }).Translator
  if (!api) return
  const pair = { sourceLanguage: 'en', targetLanguage: lang.code }
  try {
    if ((await api.availability(pair)) === 'available') return await api.create({ ...pair, signal })
  } catch {
    /* browser support varies by language */
  }
}
const TARGET_RE = /^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/
const MAX_RESPONSE_BYTES = 200 * 1024
const COOLDOWN_MS = 60_000
const UNSAFE_CHARS_RE = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g
const UNSAFE_CHAR_TEST = /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/

let cooldownUntil = 0

const sanitize = (s: string) => s.replace(UNSAFE_CHARS_RE, '').trim()
const safe = (s: string) => s.length > 0 && s.length < 4000 && !UNSAFE_CHAR_TEST.test(s)

async function readTextLimited(res: Response, limit: number): Promise<string> {
  const declared = res.headers.get('content-length')
  if (declared !== null) {
    const size = Number(declared)
    if (Number.isFinite(size) && size > limit) throw Error('Response too large')
  }
  if (!res.body) {
    const buf = await res.arrayBuffer()
    if (buf.byteLength > limit) throw Error('Response too large')
    return new TextDecoder('utf-8', { fatal: false }).decode(buf)
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) {
      await reader.cancel().catch(() => {})
      throw Error('Response too large')
    }
    chunks.push(value)
  }
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged)
}

// The online adapter is deliberately isolated. It uses Google's unofficial
// endpoint, which can change or rate-limit requests. Never send DOM text,
// a URL, form state, or a visitor's input. The caller provides a fixed catalog.
async function online(target: string, rows: string[], signal: AbortSignal) {
  if (!TARGET_RE.test(target)) throw Error('Invalid translation target')
  if (Date.now() < cooldownUntil) throw Error('Translation unavailable')
  const query = new URLSearchParams({
    client: 'gtx',
    sl: 'en',
    tl: target,
    dt: 't',
    q: rows.join('\n'),
  })
  const res = await fetch('https://translate.googleapis.com/translate_a/single?' + query, {
    signal,
    mode: 'cors',
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  })
  if (res.status === 429 || res.status === 403 || res.status >= 500) {
    cooldownUntil = Date.now() + COOLDOWN_MS
    throw Error('Translation unavailable')
  }
  if (!res.ok) throw Error('Translation unavailable')
  const contentType = (res.headers.get('content-type') || '').toLowerCase()
  if (!contentType.includes('application/json')) throw Error('Translation unavailable')
  const raw = await readTextLimited(res, MAX_RESPONSE_BYTES)
  const [sentences] = JSON.parse(raw)
  if (!Array.isArray(sentences)) throw Error('Invalid response')
  const clean = (s: string) => s.trim().replace(/\s+/g, ' ')
  const chunks = sentences.filter((v) => typeof v?.[1] === 'string' && typeof v?.[0] === 'string')
  const original = chunks.map((v) => v[1]).join('')
  const result = chunks
    .map((v) => v[0])
    .join('')
    .replace(/\r/g, '')
    .trim()
    .split('\n')
    .map(sanitize)
  if (clean(original) === clean(rows.join('\n')) && result.length === rows.length && result.every(safe))
    return result
  // Some providers omit line breaks in translated chunks. Only reassemble
  // them when the original chunks map unambiguously back to each source row.
  const mapped: string[] = []
  let src = '',
    dst = ''
  for (const [text, from] of chunks) {
    if (!clean(from)) continue
    const line = rows[mapped.length]
    if (!line) throw Error('Too many translations')
    src = clean(src + ' ' + from)
    dst = sanitize(clean(dst + ' ' + text))
    if (!clean(line).startsWith(src)) throw Error('Translation alignment failed')
    if (src === clean(line)) {
      if (!safe(dst)) throw Error('Translation empty')
      mapped.push(dst)
      src = dst = ''
    }
  }
  if (mapped.length !== rows.length) throw Error('Incomplete translation')
  return mapped
}
export async function translate(
  lang: Language,
  items: string[],
  draft: Map<string, string>,
  cancel: AbortSignal,
) {
  const request = new AbortController()
  const abort = () => request.abort()
  if (cancel.aborted) return
  cancel.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 24000)
  try {
    await run(lang, items, draft, request.signal)
  } finally {
    clearTimeout(timeout)
    cancel.removeEventListener('abort', abort)
  }
}
async function run(lang: Language, items: string[], draft: Map<string, string>, signal: AbortSignal) {
  const local = await installed(lang, signal)
  if (local) {
    try {
      for (const s of items) {
        if (signal.aborted) return
        const text = sanitize(await local.translate(s, { signal }))
        if (safe(text)) draft.set(s, text)
      }
      return
    } catch {
      if (signal.aborted) return
      items = items.filter((s) => !draft.has(s))
    } finally {
      local.destroy()
    }
  }
  if (!navigator.onLine) return
  const batches: string[][] = []
  let size = 0
  for (const row of items) {
    const bytes = encodeURIComponent(row).length + 3
    if (!batches.length || size + bytes > 3350) {
      batches.push([])
      size = 0
    }
    batches[batches.length - 1].push(row)
    size += bytes
  }
  for (const batch of batches) {
    if (signal.aborted) return
    try {
      const translated = await online(lang.target, batch, signal)
      batch.forEach((s, i) => draft.set(s, translated[i]))
    } catch (error) {
      if (
        signal.aborted ||
        error instanceof TypeError ||
        !(error instanceof Error) ||
        error.message === 'Translation unavailable' ||
        error.message === 'Invalid translation target' ||
        error.message === 'Response too large'
      )
        throw error
      // An ambiguous line break must never assign copy to the wrong field.
      // Retry malformed batches in two smaller halves at most once.
      const middle = Math.ceil(batch.length / 2)
      for (const half of [batch.slice(0, middle), batch.slice(middle)]) {
        if (!half.length) continue
        const translated = await online(lang.target, half, signal)
        half.forEach((s, i) => draft.set(s, translated[i]))
      }
    }
  }
}
