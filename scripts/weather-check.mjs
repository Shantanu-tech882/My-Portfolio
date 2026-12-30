// Run with node scripts/weather-check.mjs after npm run build. PORTFOLIO_URL can select Vite.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
try {
  const page = await browser.newPage({
    hasTouch: true,
    offline: url.startsWith('file:'),
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  if (url.startsWith('file:'))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
  page.setDefaultTimeout(15000)
  await page.goto(url)
  const sky = page.locator('.page-weather')
  await page.waitForSelector('.stage.ready')
  const pick = async (season) => {
    await page.click('.season-toggle')
    await page.click('[data-choice=' + season + ']')
  }
  const scroll = async (id) => {
    await page.evaluate(async (id) => {
      document.getElementById(id).scrollIntoView({ behavior: 'instant' })
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
    }, id)
  }
  const sample = () =>
    sky.evaluate((c) => {
      const p = c.getContext('2d'),
        { width: w, height: h } = c,
        data = p.getImageData(0, 0, w, h).data
      const box = c.getBoundingClientRect()
      let left = 0,
        right = 0,
        top = 0,
        bottom = 0,
        total = 0,
        stamp = 0
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          if (data[i + 3] < 18) continue
          stamp = (stamp + (i + 1) * data[i + 3]) % 1000000007
          total++
          if (x < w * 0.29) left++
          if (x > w * 0.71) right++
          if (y < h * 0.27) top++
          if (y > h * 0.75) bottom++
        }
      return {
        total,
        stamp,
        left,
        right,
        top,
        bottom,
        fixed:
          box.top === 0 &&
          box.left === 0 &&
          Math.abs(box.width - innerWidth) < 1 &&
          Math.abs(box.height - innerHeight) < 1 &&
          getComputedStyle(c).position === 'fixed',
        passThrough: getComputedStyle(c).pointerEvents === 'none',
      }
    })
  const check = async (label) => {
    const snap = await sample()
    assert(snap.fixed && snap.passThrough, label + ' canvas coverage or interaction')
    for (const key of ['top', 'bottom', 'left', 'right'])
      assert(snap[key] > 0, label + ' lacks ' + key + ' coverage ' + JSON.stringify(snap))
    return snap
  }
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    for (const theme of ['day', 'night']) {
      if ((await page.locator('html').getAttribute('data-theme')) !== theme) await page.click('.theme')
      for (const season of ['winter', 'spring', 'autumn']) {
        await pick(season)
        await scroll('top')
        const label = [width, theme, season].join(' ')
        await check(label + ' hero')
        await scroll('contact')
        const snap = await check(label + ' footer')
        await page.waitForTimeout(150)
        assert.equal((await sample()).stamp, snap.stamp, 'Reduced motion must stay still')
      }
    }
    await pick('summer')
    assert.equal((await sample()).total, 0)
    await pick('winter')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const id of ['top', 'about', 'work', 'achievement', 'services', 'beyond', 'contact']) {
      await scroll(id)
      const before = await check(width + ' ' + id)
      await page.waitForTimeout(210)
      assert.notEqual((await sample()).stamp, before.stamp, 'Weather stopped in ' + id)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    console.log(
      width +
        ' passed all three types of fall, both themes, motion through contact, reduced motion and summer',
    )
  }
  await page.setViewportSize({ width: 844, height: 390 })
  await scroll('about')
  await check('landscape')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await pick('spring')
  await page.waitForTimeout(260)
  await pick('autumn')
  await page.waitForTimeout(3800)
  for (const s of ['autumn', 'spring']) {
    if (s === 'spring') {
      await pick(s)
      await page.waitForTimeout(3600)
    }
    const first = await sample()
    await page.waitForTimeout(220)
    assert.notEqual((await sample()).stamp, first.stamp, 'Moving ' + s + ' below the hero')
  }
  await page.evaluate(() => {
    location.hash = '#/outstand'
  })
  await page.waitForSelector('.case-start')
  await check('case study')
  await page.evaluate(() => {
    location.hash = '#/resume'
  })
  await page.waitForSelector('.cv')
  assert.equal(await sky.count(), 0)
  await page.goto(url.split('#')[0] + '?hero=classic')
  await page.waitForSelector('.hero')
  assert.equal(await sky.count(), 0)
  assert.deepEqual(errors, [])
  console.log('Rotation, rapid changes, case study, résumé and classic view passed')
} finally {
  await browser.close()
}
