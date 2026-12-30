interface Env {
  TURNSTILE_SECRET_KEY?: string
  RESEND_API_KEY?: string
  CONTACT_TO_EMAIL?: string
  CONTACT_FROM_EMAIL?: string
}

interface EventContext<E = Env> {
  request: Request
  env: E
}

const MAX_BODY_BYTES = 10 * 1024
const MIN_ELAPSED_MS = 2500
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/
const DEFAULT_FROM = 'Portfolio Contact <onboarding@resend.dev>'

const BASE_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

function json(payload: Record<string, unknown>, status: number, extra?: Record<string, string>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...BASE_HEADERS, ...extra },
  })
}

function stripControlChars(input: string, allowNewlines: boolean): string {
  if (allowNewlines) {
    return input
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  }
  return input.replace(/[\u0000-\u001F\u007F]/g, '')
}

async function readBodyLimited(request: Request, limit: number): Promise<string | null> {
  const declared = request.headers.get('Content-Length')
  if (declared !== null) {
    const size = Number(declared)
    if (Number.isFinite(size) && size > limit) return null
  }
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) {
      await reader.cancel().catch(() => {})
      return null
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

export const onRequestPost = async ({ request, env }: EventContext): Promise<Response> => {
  try {
    const requestOrigin = new URL(request.url).origin
    const originHeader = request.headers.get('Origin')
    if (!originHeader) return json({ error: 'Forbidden.' }, 403)
    let parsedOrigin = ''
    try {
      parsedOrigin = new URL(originHeader).origin
    } catch {
      return json({ error: 'Forbidden.' }, 403)
    }
    if (parsedOrigin !== requestOrigin) return json({ error: 'Forbidden.' }, 403)

    const contentType = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase()
    if (contentType !== 'application/json') {
      return json({ error: 'Unsupported content type.' }, 415)
    }

    const rawBody = await readBodyLimited(request, MAX_BODY_BYTES)
    if (rawBody === null) return json({ error: 'Payload too large.' }, 413)

    let body: unknown
    try {
      body = JSON.parse(rawBody)
    } catch {
      return json({ error: 'Invalid request body.' }, 400)
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return json({ error: 'Invalid request body.' }, 400)
    }

    const data = body as Record<string, unknown>

    // Anti-bot Layer 1: honeypot field must remain empty.
    if (data.company !== undefined && data.company !== null) {
      if (typeof data.company !== 'string' || data.company.trim().length > 0) {
        return json({ error: 'Invalid submission.' }, 400)
      }
    }

    // Anti-bot Layer 2: minimum interaction time before submit.
    if (
      typeof data.elapsedMs !== 'number' ||
      !Number.isFinite(data.elapsedMs) ||
      data.elapsedMs < MIN_ELAPSED_MS
    ) {
      return json({ error: 'Please wait a moment before sending.' }, 400)
    }

    // Validate and sanitize fields.
    if (typeof data.name !== 'string' || typeof data.email !== 'string' || typeof data.message !== 'string') {
      return json({ error: 'Please complete all required fields.' }, 400)
    }
    if (data.subject !== undefined && data.subject !== null && typeof data.subject !== 'string') {
      return json({ error: 'Invalid subject.' }, 400)
    }
    if (typeof data.turnstileToken !== 'string') {
      return json({ error: 'Verification required.' }, 403)
    }

    const name = stripControlChars(data.name, false).trim()
    const email = stripControlChars(data.email, false).trim()
    const rawSubject = typeof data.subject === 'string' ? stripControlChars(data.subject, false).trim() : ''
    const message = stripControlChars(data.message, true).trim()
    const turnstileToken = stripControlChars(data.turnstileToken, false).trim()

    if (!name || name.length > 100) {
      return json({ error: 'Please enter a valid name.' }, 400)
    }
    if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
      return json({ error: 'Please enter a valid email address.' }, 400)
    }
    if (rawSubject.length > 150) {
      return json({ error: 'Please shorten the subject line.' }, 400)
    }
    if (message.length < 10 || message.length > 2500) {
      return json({ error: 'Please enter a message between 10 and 2500 characters.' }, 400)
    }
    if (!turnstileToken || turnstileToken.length > 4096) {
      return json({ error: 'Verification required.' }, 403)
    }

    const secret = env.TURNSTILE_SECRET_KEY?.trim()
    const resendKey = env.RESEND_API_KEY?.trim()
    const toEmail = env.CONTACT_TO_EMAIL?.trim()
    const fromEmail = env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM

    if (!secret || !resendKey || !toEmail) {
      return json({ error: 'Unable to send your message right now.' }, 500)
    }

    // Anti-bot Layer 3: verify Cloudflare Turnstile token server-side.
    const verifyBody = new URLSearchParams({
      secret,
      response: turnstileToken,
    })
    const clientIp = request.headers.get('CF-Connecting-IP')?.trim()
    if (clientIp) verifyBody.set('remoteip', clientIp)

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verifyBody.toString(),
    })
    if (!verifyRes.ok) {
      return json({ error: 'Verification failed. Please try again.' }, 403)
    }
    const verifyData = (await verifyRes.json().catch(() => null)) as { success?: unknown } | null
    if (!verifyData || verifyData.success !== true) {
      return json({ error: 'Verification failed. Please try again.' }, 403)
    }

    const subject = rawSubject || 'Portfolio enquiry'
    const text = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      '',
      message,
    ].join('\n')

    const mailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[Portfolio] ${subject}`,
        text,
      }),
    })
    if (!mailRes.ok) {
      return json({ error: 'Unable to send your message right now.' }, 502)
    }

    return json({ ok: true }, 200)
  } catch {
    return json({ error: 'Unable to send your message right now.' }, 500)
  }
}

export const onRequest = async (): Promise<Response> =>
  json({ error: 'Method not allowed.' }, 405, { Allow: 'POST' })
