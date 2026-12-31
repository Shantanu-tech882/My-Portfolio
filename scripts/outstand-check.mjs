import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Read the URL directly from a screenshot of our version 3-Q QR. Only this
// one square, undistorted symbol is supported here. No network or scanner app.
function readQr(grid) {
  const rules = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ]
  for (const rule of rules) {
    const bits = []
    let up = true
    for (let col = 28; col > 0; col -= 2) {
      if (col === 6) col--
      for (let i = 0; i < 29; i++) {
        const y = up ? 28 - i : i
        for (const x of [col, col - 1]) {
          if (
            x === 6 ||
            y === 6 ||
            (x <= 8 && (y <= 8 || y >= 21)) ||
            (x >= 21 && y <= 8) ||
            (x >= 20 && x <= 24 && y >= 20 && y <= 24)
          )
            continue
          bits.push(Number(grid[y][x] !== rule(x, y)))
        }
      }
      up = !up
    }
    let data = ''
    for (let k = 0; k < 2; k++)
      for (let i = k; i < 34; i += 2) data += bits.slice(i * 8, i * 8 + 8).join('')
    const length = parseInt(data.slice(4, 12), 2)
    if (data.startsWith('0100') && length > 0 && length <= 32) {
      const value = Array.from({ length }, (_, i) =>
        String.fromCharCode(parseInt(data.slice(12 + i * 8, 20 + i * 8), 2)),
      ).join('')
      if (value.startsWith('https://')) return value
    }
  }
  throw Error('QR could not be read')
}

const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
async function open(width, height, reduced = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 750,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (err) => errors.push(err.message.slice(0, 200)))
  await p.goto(url + '#/outstand')
  await p.waitForSelector('.film video')
  await p.evaluate(() => document.fonts.ready)
  return p
}
async function qr(p) {
  const target = p.locator('.book-link')
  assert.equal(await target.getAttribute('href'), 'https://out-stand.vercel.app')
  assert.equal(await target.getAttribute('target'), '_blank')
  const screenshot = await target.locator('img').screenshot()
  const grid = await p.evaluate(async (src) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + src
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const sample = (i) => Math.floor(((i + 4.5) * image.width) / 37)
    return Array.from({ length: 29 }, (_, y) =>
      Array.from({ length: 29 }, (_, x) => ctx.getImageData(sample(x), sample(y), 1, 1).data[0] < 128),
    )
  }, screenshot.toString('base64'))
  assert.equal(readQr(grid), await target.getAttribute('href'))
}
async function contacts(p, expected, hasForm) {
  const html = await p.evaluate(() => document.documentElement.innerHTML)
  assert.equal(html.includes('shawshantanu69@gmail.com'), false)
  assert.equal(await p.locator('a[href*="mail.google.com"], a[href^="mailto:"]').count(), 0)
  assert.equal(await p.locator('a[href="#contact"]').count(), expected)
  assert.equal(await p.locator('footer').count(), hasForm ? 1 : 0)
  assert.equal(await p.locator('form.contact-form').count(), hasForm ? 1 : 0)
}
const scroll = (p, selector) =>
  p
    .locator(selector)
    .first()
    .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
const button = (p, name) => p.getByRole('button', { name, exact: true })
const noOverflow = async (p) =>
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
const swipe = async (p, dx) => {
  const box = await p.locator('.spread').boundingBox()
  const session = await p.context().newCDPSession(p)
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  for (const [type, offset] of [
    ['touchStart', 0],
    ['touchMove', dx * 0.5],
    ['touchMove', dx],
    ['touchEnd', dx],
  ]) {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + offset, y }],
    })
  }
  await session.detach()
}
try {
  const p = await open(1440, 900)
  const video = p.locator('.film video')
  await p.waitForFunction(() => document.querySelector('video').currentTime > 0.15)
  assert.deepEqual(
    await video.evaluate((v) => [
      v.muted,
      v.loop,
      v.playsInline,
      v.videoWidth,
      v.videoHeight,
      Math.round(v.duration),
    ]),
    [true, true, true, 1080, 1350, 20],
  )
  await button(p, 'Pause video').click()
  await button(p, 'Unmute video').click()
  assert(await video.evaluate((v) => !v.muted && v.paused))
  await button(p, 'Mute video').click()
  await button(p, 'Enter fullscreen').click()
  await p.waitForFunction(() => document.fullscreenElement?.classList.contains('film'))
  await button(p, 'Exit fullscreen').click()
  await p.waitForFunction(() => !document.fullscreenElement)
  await scroll(p, '#demo')
  await scroll(p, '.case-start')
  await p.waitForTimeout(200)
  assert(await video.evaluate((v) => v.paused))
  await video.evaluate((v) => {
    v.currentTime = v.duration - 0.4
  })
  await button(p, 'Play video').click()
  await p.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentTime > 0.05 && v.currentTime < 3 && !v.paused
  })
  await p.locator('.case-intro .pill').click()
  await p.waitForFunction(() => document.querySelector('video').paused)
  await p.waitForTimeout(950)
  await noOverflow(p)
  assert(await p.locator('.book-nav').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight))
  assert.equal(await p.locator('.poster:focus').count(), 1)
  await p.keyboard.press('Enter')
  await p.waitForSelector('.binding[data-page="2"]')
  await p.waitForTimeout(950)
  await qr(p)
  await p.keyboard.press('ArrowLeft')
  await p.waitForSelector('.binding[data-page="1"]')
  await contacts(p, 2, true)
  await scroll(p, 'footer')
  await p.waitForFunction(() => document.querySelectorAll('mask[id^="contact-ink-"] path').length > 40)
  await p.waitForFunction(() => document.querySelectorAll('mask[id^="contact-ink-"]').length === 0)
  assert.equal(await p.locator('.endline .socials a[href="#contact"]').count(), 1)
  assert.equal(await p.locator('#contact-company').evaluate((el) => el.tabIndex), -1)
  for (const [hash, selector, count, hasForm] of [
    ['#/profitness', '.bmi-form', 2, true],
    ['#top', '.hero', 6, true],
    ['#/resume', '.cv', 2, false],
  ]) {
    await p.evaluate((h) => (location.hash = h), hash)
    await p.waitForSelector(selector)
    await contacts(p, count, hasForm)
    assert.equal(await p.locator('.binding, .case.outstand .film').count(), 0)
    assert.equal(await p.locator('.film').count(), hash === '#/profitness' ? 1 : 0)
  }
  await p.close()
  console.log(
    'Verified playback, looping, controls, fullscreen, book keyboard, QR, ink and contact form routes.',
  )
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
  ]) {
    const m = await open(width, height, true)
    assert(await m.locator('video').evaluate((v) => v.paused))
    await noOverflow(m)
    await scroll(m, '#demo')
    if (width === 390) {
      await swipe(m, -98)
      await m.waitForSelector('.binding[data-page="2"]')
      await swipe(m, 98)
      await m.waitForSelector('.binding[data-page="1"]')
    }
    const poster = m.locator('.poster')
    assert(
      await poster.evaluate(
        (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
      ),
    )
    if (width < 750) await poster.tap()
    else await poster.click()
    await m.waitForSelector('.binding[data-page="2"]')
    await noOverflow(m)
    await qr(m)
    await button(m, 'Previous page').click()
    await m.waitForSelector('.binding[data-page="1"]')
    await scroll(m, 'footer')
    await noOverflow(m)
    assert.equal(await m.locator('mask[id^="contact-ink-"]').count(), 0)
    console.log('Verified', width, height, 'including QR, reduced motion and layout.')
    await m.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
