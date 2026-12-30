// node scripts/seasons-check.mjs   or set PORTFOLIO_URL to run against Vite
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { seasonNow, still, between, seasons } from '../src/seasons/calendar.ts'

const expected =
  'winter winter spring spring spring summer summer summer autumn autumn autumn winter'.split(' ')
for (const [month, name] of expected.entries()) {
  for (const at of [new Date(2028, month, 1), new Date(2028, month + 1, 0, 23, 59, 59)])
    assert.equal(seasonNow(at), name)
}
for (const a of seasons)
  for (const b of seasons)
    if (a !== b) {
      const start = still(a)
      for (let j = 0; j <= 20; j++) {
        const mix = between(start, b, j / 20)
        assert(Object.values(mix).every((n) => n >= -1e-6 && n <= 1.000001))
        assert(Math.abs(mix.crimson + seasons.reduce((r, s) => r + mix[s], 0) - 1) < 0.00001)
        for (const c of seasons) {
          const interrupted = between(mix, c, 0)
          const final = between(mix, c, 1)
          for (const k of Object.keys(mix)) {
            assert(Math.abs(interrupted[k] - mix[k]) < 0.00001)
            assert(Math.abs(final[k] - still(c)[k]) < 0.00001)
          }
        }
      }
    }
assert(between(still('autumn'), 'winter', 0.38).crimson > 0.9)
assert(between(still('winter'), 'spring', 0.43).snow < between(still('winter'), 'spring', 0.43).ice)
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
try {
  const p = await browser.newPage({
    hasTouch: true,
    offline: url.startsWith('file:'),
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  })
  p.on('pageerror', (e) => errors.push(e.message))
  if (url.startsWith('file:'))
    p.on('request', (r) => {
      if (/^http/.test(r.url())) errors.push(r.url())
    })
  p.setDefaultTimeout(10000)
  const stage = p.locator('.stage')
  const pick = async (s) => {
    await p.click('.season-toggle')
    await p.click('[data-choice=' + s + ']')
    if (s !== 'auto') assert.equal(await p.locator('.hero').getAttribute('data-season'), s)
  }
  await p.goto(url)
  await p.waitForSelector('.stage.ready')
  assert.equal(await p.locator('.hero').getAttribute('data-season'), seasonNow())
  await p.focus('.season-toggle')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('End')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.choice), 'autumn')
  await p.keyboard.press('Escape')
  assert(await p.locator('.season-toggle:focus').count())
  await pick('winter')
  const point = async (x, y, touch = false) => {
    const b = await stage.boundingBox()
    const args = [b.x + (x * b.width) / 1812, b.y + (y * b.height) / 941]
    if (touch) await p.touchscreen.tap(...args)
    else await p.mouse.click(...args)
  }
  const count = async (x, y, w, h) =>
    p.locator('.weather').evaluate(
      (c, [x, y, w, h]) => {
        const xs = c.width / 1812,
          ys = c.height / 941
        const data = c
          .getContext('2d')
          .getImageData(
            Math.round(x * xs),
            Math.round(y * ys),
            Math.round(w * xs),
            Math.round(h * ys),
          ).data
        let n = 0
        for (let i = 3; i < data.length; i += 4) if (data[i] > 10) n++
        return n
      },
      [x, y, w, h],
    )
  assert.equal(await count(0, 546, 1812, 370), 0, 'winter water is stationary')
  await point(960, 627)
  assert((await count(902, 585, 110, 84)) > 70, 'ice crack appeared at click')
  assert.equal(await count(1130, 564, 500, 280), 0, 'no remote cracks')
  await point(1340, 711, true)
  assert.equal(await count(1230, 654, 302, 110), 0, 'chair protected')
  for (let i = 1; i <= 4; i++) {
    await point(1550, 138, true)
    assert.equal(await stage.getAttribute('data-shake'), String(i))
  }
  await pick('spring')
  await p.click('.theme')
  await p.reload()
  await p.waitForSelector('.stage.ready')
  assert.equal(await p.locator('.hero').getAttribute('data-season'), 'spring')
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'night')
  const states = new Set()
  for (const theme of ['night', 'day']) {
    if (theme === 'day') await p.click('.theme')
    for (const s of seasons) {
      await pick(s)
      const pixels = await p
        .locator('.terrain')
        .evaluate((c) => Array.from(c.getContext('2d').getImageData(800, 286, 1, 1).data).join('/'))
      states.add(pixels)
      assert.equal(await p.locator('html').getAttribute('data-theme'), theme)
    }
  }
  assert.equal(states.size, 8)
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [844, 390],
    [901, 720],
    [980, 800],
    [1024, 768],
    [1120, 850],
    [1221, 760],
    [1366, 768],
    [1920, 840],
  ]) {
    await p.setViewportSize({ width, height })
    await p.click('.season-toggle')
    const layout = await p.evaluate(() => {
      const bounds = (s) => document.querySelector(s).getBoundingClientRect()
      const box = bounds('.season-list')
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        box.left >= 0 &&
        box.right <= innerWidth + 1 &&
        box.bottom <= innerHeight + 2 &&
        bounds('nav').right <= bounds('.tools').left
      )
    })
    assert(layout, 'layout at ' + width)
    await p.keyboard.press('Escape')
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await pick('winter')
  await p.waitForTimeout(180)
  await point(958, 621, true)
  assert((await count(905, 581, 111, 85)) > 10, 'mobile ice feedback')
  await point(1546, 137, true)
  assert.equal(await stage.getAttribute('data-shake'), '1')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await point(1550, 138, true)
  await p.waitForTimeout(100)
  assert.equal(await stage.getAttribute('data-shake'), '1')
  await pick('spring')
  assert.equal(await stage.getAttribute('data-phase'), 'changing')
  await p.waitForTimeout(540)
  await pick('summer')
  await p.waitForTimeout(220)
  await pick('autumn')
  await p.click('.theme')
  await p.waitForSelector('.stage[data-phase=settled]')
  assert.equal(await p.locator('.hero').getAttribute('data-season'), 'autumn')
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'night')
  await pick('winter')
  await p.waitForSelector('.stage[data-phase=settled]')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await pick('auto')
  assert.equal(await p.locator('.hero').getAttribute('data-season'), seasonNow())
  await p.click('.hero-actions a')
  await p.waitForURL('**#work')
  assert.deepEqual(errors, [])
  console.log(
    'Passed month boundaries, all transition directions, interruptions, 8 looks, responsive picker, keyboard, touch, tree, ice, reduced motion, storage and navigation.',
  )
} finally {
  await browser.close()
}
