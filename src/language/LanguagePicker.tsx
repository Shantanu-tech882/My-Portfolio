import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe2, Search, X, LoaderCircle, Wifi } from 'lucide-react'
import { basics, complete, languages, lookup, type Language } from './catalog'
import { choose, tr, useTranslation, cancel, clearMessage } from './runtime'
const normalize = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u064b-\u065f\u200c\u200d]/g, '')
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ç]/g, 'c')
    .replace(/[ñ]/g, 'n')
    .trim()
const tabs = ['all', 'india', 'world'] as const
type Tab = (typeof tabs)[number]
const index = languages.map((lang) => ({
  lang,
  query: normalize([lang.english, lang.native, lang.code, lang.aliases].join(' ')),
}))
export function LanguagePicker({ closeNav }: { closeNav: () => void }) {
  const [filter, show] = useState<Tab>('all')
  const [search, type] = useState('')
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const entry = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const lang = useTranslation()
  const pending = lang.phase === 'translating'
  const query = normalize(search)
  const found = index.filter(
    ({ lang, query: q }) => (filter === 'all' || filter === lang.region) && q.includes(query),
  )
  const exact = found.findIndex(
    (x) =>
      x.lang.code.toLowerCase() === query ||
      normalize(x.lang.english) === query ||
      normalize(x.lang.native) === query,
  )
  if (exact > 0) found.unshift(...found.splice(exact, 1))
  const [all, indian, world] = [tr('All'), tr('India'), tr('International')]
  const close = () => {
    dialog.current?.close()
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  const launch = () => {
    closeNav()
    type('')
    show('all')
    setOpen(true)
    dialog.current?.showModal()
    entry.current?.focus({ preventScroll: true })
    results.current?.scrollTo(0, 0)
  }
  useEffect(() => {
    if (!open) return
    const leave = () => {
      cancel()
      close()
    }
    window.addEventListener('hashchange', leave)
    return () => window.removeEventListener('hashchange', leave)
  }, [open])
  useEffect(() => {
    results.current?.scrollTo(0, 0)
  }, [search, filter])
  const selection = useRef(0)
  const pick = async (option: Language) => {
    const token = ++selection.current
    await choose(option)
    if (token === selection.current && dialog.current?.open) close()
  }
  const dismiss = () => {
    selection.current++
    cancel()
    close()
  }
  const selected = lang.requested ?? lang
  const issue = lang.phase === 'unavailable' || lang.phase === 'partial'
  const [note, display] = useState(false)
  useEffect(() => {
    if (!issue) {
      display(false)
      return
    }
    display(true)
    const id = setTimeout(() => display(false), 6800)
    return () => clearTimeout(id)
  }, [lang, issue])
  return (
    <div className="locale" translate="no" dir="ltr">
      <button
        type="button"
        ref={trigger}
        className="lang-btn"
        aria-haspopup="dialog"
        aria-controls="languages"
        aria-expanded={open}
        aria-label={tr('Language') + ', ' + lang.native}
        title={tr('Choose a language')}
        onClick={launch}
      >
        <Globe2 size={19} />
        <span>{lang.code.split('-')[0].toUpperCase()}</span>
        <ChevronDown size={13} />
      </button>
      <dialog
        id="languages"
        className="lang-popup"
        ref={dialog}
        aria-labelledby="language-heading"
        onCancel={(e) => {
          e.preventDefault()
          dismiss()
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return
          const b = e.currentTarget.getBoundingClientRect()
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
            dismiss()
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            dismiss()
            return
          }
          const buttons = [...results.current!.querySelectorAll<HTMLButtonElement>('button')]
          const i = buttons.indexOf(e.target as HTMLButtonElement)
          if (e.target !== entry.current && i === -1) return
          if (e.target === entry.current && e.key === 'Enter') {
            e.preventDefault()
            buttons[0]?.click()
            return
          }
          if (i === -1 && !['ArrowDown', 'ArrowUp'].includes(e.key)) return
          const cols = getComputedStyle(results.current!).gridTemplateColumns.split(' ').length
          const j: Record<string, number> = {
            ArrowDown: i < 0 ? 0 : i + cols,
            ArrowUp: i < 0 ? buttons.length - 1 : i - cols,
            ArrowLeft: i - 1,
            ArrowRight: i + 1,
            Home: 0,
            End: buttons.length - 1,
          }
          if (!Object.hasOwn(j, e.key)) return
          e.preventDefault()
          if (j[e.key] < 0) entry.current?.focus()
          else buttons[Math.min(j[e.key], buttons.length - 1)]?.focus()
        }}
      >
        <div className="lang-head">
          <Globe2 aria-hidden size={22} />
          <h2 id="language-heading">{tr('Choose a language')}</h2>
          <button type="button" className="icon" onClick={dismiss} aria-label={tr('Close')}>
            <X />
          </button>
        </div>
        <div className="lang-search">
          <Search size={18} aria-hidden />
          <input
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            ref={entry}
            dir="auto"
            aria-label={tr('Search languages')}
            placeholder={tr('Search languages')}
            value={search}
            onChange={(e) => {
              type(e.target.value)
            }}
          />
          {search && (
            <button
              aria-label={tr('Clear search')}
              onClick={() => {
                type('')
                entry.current?.focus()
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="lang-tabs" role="group" aria-label={tr('Languages')}>
          {tabs.map((tab, i) => (
            <button type="button" key={tab} aria-pressed={tab === filter} onClick={() => show(tab)}>
              {[all, indian, world][i]}
            </button>
          ))}
          <span role="status" aria-label={tr('Results')}>
            {found.length}
          </span>
        </div>
        <div className="lang-list" ref={results} aria-label={tr('Languages')} role="group">
          {open &&
            found.map(({ lang: o }) => (
              <button
                className="lang-row"
                data-lang={o.code}
                key={o.code}
                type="button"
                aria-pressed={o.code === lang.code}
                onClick={() => pick(o)}
              >
                <span>
                  <b lang={o.code} dir="auto">
                    {o.native}
                  </b>
                  <small lang="en">
                    {o.english}
                    {basics(o.code) ? ' · Navigation only' : ''}
                  </small>
                </span>
                {pending && selected.code === o.code ? (
                  <LoaderCircle className="lang-spin" size={18} />
                ) : o.code === lang.code ? (
                  <Check size={18} />
                ) : !complete(o.code) && !basics(o.code) ? (
                  <Wifi size={14} aria-label="Online" />
                ) : null}
              </button>
            ))}
          {!found.length && (
            <p className="lang-empty" role="status">
              {tr('No languages found')}
            </p>
          )}
        </div>
        <div className="lang-foot" lang={pending ? 'en' : lang.code} dir="auto" aria-live="polite">
          {pending ? (
            <>
              <LoaderCircle className="lang-spin" size={16} />
              <span>Translating into {selected.english}…</span>
              <button type="button" onClick={dismiss}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <Wifi size={16} />
              <span>
                {tr(
                  'Online choices use your browser or Google Translate for fixed site text. Form entries stay on this device.',
                )}
              </span>
            </>
          )}
        </div>
      </dialog>
      {issue && note && !open && (
        <div lang="en" className="lang-notice" role="status">
          <span>
            {lang.phase === 'partial'
              ? selected.english + ' · Some text is still in English.'
              : selected.english + ' is unavailable. ' + lang.english + ' is still active.'}
          </span>
          {!basics(selected.code) && (
            <button
              onClick={() => {
                launch()
                void pick(lookup(selected.code))
              }}
            >
              Retry
            </button>
          )}
          <button aria-label="Dismiss" onClick={clearMessage}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
