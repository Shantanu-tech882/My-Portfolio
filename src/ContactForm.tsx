import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUpRight, CheckCircle2, LoaderCircle } from 'lucide-react'
import { tr } from './language/runtime'
import { CONTACT_SUBJECT_EVENT, profile } from './profile'

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      theme: 'light' | 'dark'
      language?: string
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
    },
  ) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const DEV_TEST_SITE_KEY = '1x00000000000000000000AA'
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/

let turnstileLoader: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (turnstileLoader) return turnstileLoader
  turnstileLoader = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`)
    const onLoad = () => {
      if (window.turnstile) resolve(window.turnstile)
      else {
        turnstileLoader = null
        reject(new Error('Verification unavailable'))
      }
    }
    const onError = () => {
      turnstileLoader = null
      reject(new Error('Verification failed to load'))
    }
    if (existing) {
      existing.addEventListener('load', onLoad, { once: true })
      existing.addEventListener('error', onError, { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = TURNSTILE_SRC
    script.async = true
    script.defer = true
    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })
    document.head.appendChild(script)
  })
  return turnstileLoader
}

function getSiteKey(): string {
  const configured = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
  if (configured) return configured
  return import.meta.env.DEV ? DEV_TEST_SITE_KEY : ''
}

function SocialFallback({ prefix }: { prefix: string }) {
  return (
    <p className="contact-fallback" role="status">
      {prefix}{' '}
      <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>{' '}
      {tr('or')}{' '}
      <a href={profile.github} target="_blank" rel="noopener noreferrer">
        GitHub
      </a>
      .
    </p>
  )
}

export function ContactForm({ dark }: { dark: boolean }) {
  const siteKey = getSiteKey()
  // Static HTML stays inactive until the submit handler is attached.
  const [interactive, setInteractive] = useState(false)
  useEffect(() => setInteractive(true), [])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [company, setCompany] = useState('')
  const [token, setToken] = useState('')
  const [widgetState, setWidgetState] = useState<'unavailable' | 'loading' | 'ready' | 'error'>(
    siteKey ? 'loading' : 'unavailable',
  )
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [feedback, setFeedback] = useState('')
  const mountedAt = useRef(Date.now())
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)

  useEffect(() => {
    const onSubject = (event: Event) => {
      const value = (event as CustomEvent<string>).detail
      if (typeof value === 'string') setSubject(value.slice(0, 150))
    }
    window.addEventListener(CONTACT_SUBJECT_EVENT, onSubject)
    return () => window.removeEventListener(CONTACT_SUBJECT_EVENT, onSubject)
  }, [])

  const showWidget = Boolean(siteKey && status !== 'success')
  useEffect(() => {
    if (!showWidget) return
    let active = true
    setWidgetState('loading')
    setToken('')
    loadTurnstile()
      .then((api) => {
        if (!active || !containerRef.current) return
        if (widgetId.current !== null) {
          try {
            api.remove(widgetId.current)
          } catch {
            /* Widget was already unmounted. */
          }
          widgetId.current = null
        }
        widgetId.current = api.render(containerRef.current, {
          sitekey: siteKey,
          theme: dark ? 'dark' : 'light',
          callback: (nextToken) => {
            if (!active) return
            setToken(nextToken)
            setFeedback((prev) =>
              prev === tr('Please complete the security check before sending.') ? '' : prev,
            )
          },
          'expired-callback': () => {
            if (!active) return
            setToken('')
          },
          'error-callback': () => {
            if (!active) return
            setToken('')
            setWidgetState('error')
          },
        })
        setWidgetState('ready')
      })
      .catch(() => {
        if (active) setWidgetState('error')
      })
    return () => {
      active = false
      if (widgetId.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetId.current)
        } catch {
          /* Widget was already unmounted. */
        }
        widgetId.current = null
      }
    }
  }, [dark, siteKey, showWidget])

  function resetTurnstile() {
    setToken('')
    if (widgetId.current !== null && window.turnstile) {
      try {
        window.turnstile.reset(widgetId.current)
      } catch {
        /* Ignore widget reset errors after teardown. */
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return
    setFeedback('')

    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanSubject = subject.trim()
    const cleanMessage = message.trim()

    if (!cleanName || cleanName.length > 100) {
      setStatus('error')
      setFeedback(tr('Please enter your name.'))
      document.getElementById('contact-name')?.focus()
      return
    }
    if (!cleanEmail || cleanEmail.length > 160 || !EMAIL_RE.test(cleanEmail)) {
      setStatus('error')
      setFeedback(tr('Please enter a valid email address.'))
      document.getElementById('contact-email')?.focus()
      return
    }
    if (cleanSubject.length > 150) {
      setStatus('error')
      setFeedback(tr('Please shorten the subject line.'))
      document.getElementById('contact-subject')?.focus()
      return
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 2500) {
      setStatus('error')
      setFeedback(tr('Please enter a message between 10 and 2500 characters.'))
      document.getElementById('contact-message')?.focus()
      return
    }
    if (!siteKey || widgetState === 'error') {
      setStatus('error')
      setFeedback(tr('Unable to send your message right now. Please try again later.'))
      return
    }
    if (!token) {
      setStatus('error')
      setFeedback(tr('Please complete the security check before sending.'))
      return
    }

    setStatus('submitting')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          subject: cleanSubject,
          message: cleanMessage,
          company,
          elapsedMs: Math.max(0, Date.now() - mountedAt.current),
          turnstileToken: token,
        }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.ok) {
        resetTurnstile()
        setStatus('error')
        setFeedback(
          typeof data?.error === 'string' && data.error.length > 0 && data.error.length < 180
            ? data.error
            : tr('Unable to send your message right now. Please try again later.'),
        )
        return
      }
      resetTurnstile()
      setName('')
      setEmail('')
      setSubject('')
      setMessage('')
      setCompany('')
      mountedAt.current = Date.now()
      setStatus('success')
      setFeedback(tr('Thanks for reaching out. I’ll reply as soon as I can.'))
    } catch {
      resetTurnstile()
      setStatus('error')
      setFeedback(tr('Unable to send your message right now. Please try again later.'))
    }
  }

  if (status === 'success') {
    return (
      <div className="contact-panel contact-success" role="status" aria-live="polite">
        <CheckCircle2 aria-hidden="true" />
        <h3>{tr('Message sent')}</h3>
        <p>{feedback}</p>
        <button
          type="button"
          className="pill secondary"
          onClick={() => {
            mountedAt.current = Date.now()
            setFeedback('')
            setStatus('idle')
          }}
        >
          {tr('Send another message')}
        </button>
      </div>
    )
  }

  return (
    <form method="post" action="/api/contact" className="contact-form" onSubmit={handleSubmit} noValidate>
      <div className="contact-row">
        <div className="contact-field">
          <label htmlFor="contact-name">{tr('Name')}</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            maxLength={100}
            autoComplete="name"
            translate="no"
            placeholder={tr('Your name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={status === 'submitting'}
          />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">{tr('Email')}</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            maxLength={160}
            autoComplete="email"
            translate="no"
            dir="ltr"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === 'submitting'}
          />
        </div>
      </div>

      <div className="contact-field">
        <label htmlFor="contact-subject">
          {tr('Subject')} <span className="contact-optional">({tr('Optional')})</span>
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          maxLength={150}
          translate="no"
          placeholder={tr('Project enquiry')}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={status === 'submitting'}
        />
      </div>

      <div className="contact-field">
        <label htmlFor="contact-message">
          <span>{tr('Message')}</span>
          <small className="contact-count" aria-live="polite">
            {message.length} / 2500
          </small>
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={2500}
          rows={5}
          translate="no"
          placeholder={tr('Tell me about your project or role.')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={status === 'submitting'}
        />
      </div>

      <div className="contact-hp" aria-hidden="true">
        <label htmlFor="contact-company">Company</label>
        <input
          id="contact-company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          translate="no"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
      </div>

      <div className="contact-verify">
        {!siteKey ? (
          <SocialFallback
            prefix={tr('The contact form is temporarily unavailable. You can reach me on')}
          />
        ) : widgetState === 'error' ? (
          <SocialFallback
            prefix={tr('Verification failed to load. You can also connect on')}
          />
        ) : (
          <div
            ref={containerRef}
            className="contact-turnstile"
            aria-label={tr('Security check')}
          />
        )}
      </div>

      {status === 'error' && feedback && (
        <p className="contact-feedback error" role="alert">
          {feedback}
        </p>
      )}

      <div className="contact-actions">
        <button
          type="submit"
          className="pill primary contact-submit"
          disabled={!interactive || status === 'submitting' || !siteKey || widgetState === 'error'}
        >
          {status === 'submitting' ? (
            <>
              <LoaderCircle className="contact-spin" size={18} aria-hidden="true" />
              {tr('Sending…')}
            </>
          ) : (
            <>
              {tr('Send message')} <ArrowUpRight size={18} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  )
}
