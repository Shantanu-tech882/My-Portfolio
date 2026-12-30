// Run after npm run build or set PORTFOLIO_URL for the local Vite site.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://mail.google.com/**', (r) => {
    errors.push('Unexpected Gmail navigation')
    return r.abort()
  })
  await page.addInitScript(() => {
    localStorage.setItem('ss-season', 'winter')
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          if (window.deny) throw Error('Test denial')
          window.written = text
        },
      },
    })
    document.execCommand = () => {
      throw Error('Blocked legacy API')
    }
  })
  await page.goto(url)
  await page.waitForSelector('.stage.ready')
  const tap = (s) => page.locator(s).first().tap()
  const cue = async (name) => {
    const target = page.locator('.' + name + ' .scene-cue')
    await target.scrollIntoViewIfNeeded()
    const r = await target.boundingBox()
    assert(r && r.y >= 0 && r.y + r.height <= page.viewportSize().height)
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    assert.equal(
      await page.evaluate(([x, y]) => document.elementFromPoint(x, y).className, [x, y]),
      name,
    )
    await page.touchscreen.tap(x, y)
  }
  const pick = async (code) => {
    await tap('.season-toggle')
    await tap('[data-choice="' + code + '"]')
    await page.waitForSelector('.hero[data-season="' + code + '"] .stage[data-phase="settled"]')
  }
  const go = async (selector) => {
    await page.evaluate(
      (s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }),
      selector,
    )
    await page.waitForTimeout(200)
  }
  const alpha = async (selector) =>
    page.evaluate((s) => {
      const canvas = document.querySelector('.page-weather')
      const ctx = canvas.getContext('2d')
      const range = document.createRange()
      range.selectNodeContents(document.querySelector(s))
      let max = 0,
        checked = 0
      for (const r of range.getClientRects()) {
        if (r.top < 0 || r.bottom > innerHeight || !r.width || !r.height) continue
        const arr = ctx.getImageData(r.x, r.y, r.width, r.height).data
        checked++
        for (let i = 3; i < arr.length; i += 4) max = Math.max(max, arr[i])
      }
      return checked ? max : -1
    }, selector)
  for (const season of ['winter', 'spring', 'summer', 'autumn']) {
    await pick(season)
    assert.equal(
      await page.locator('.river').getAttribute('aria-label'),
      season === 'winter' ? 'Crack the ice' : 'Ripple the river',
    )
    assert.equal(
      await page.locator('.canopy .scene-cue').evaluate((el) => getComputedStyle(el).opacity),
      '1',
    )
    await cue(season === 'spring' ? 'branch-end' : 'canopy')
    await page.waitForSelector('.stage[data-tree-used]')
    assert.equal(
      await page.locator('.canopy .scene-cue').evaluate((el) => getComputedStyle(el).opacity),
      '0',
    )
    await cue('river')
    await page.waitForSelector('.stage[data-river-used]')
    assert.equal(
      await page.locator('.river .scene-cue').evaluate((el) => getComputedStyle(el).opacity),
      '0',
    )
  }
  await pick('winter')
  await page.locator('.canopy').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.stage[data-tree-used]')
  await page.keyboard.press('Tab')
  await page.waitForSelector('.river:focus-visible')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.stage[data-river-used]')
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await go('#services')
    const next = (await page.locator('.services details:nth-child(2)[open]').count()) ? 1 : 2
    await tap('.services details:nth-child(' + next + ') summary')
    await page.waitForSelector('.services details[open] p')
    await page.waitForTimeout(250)
    for (const selector of ['.services details[open] summary', '.services details[open] p']) {
      const a = await alpha(selector)
      assert.ok(a >= 0 && a < 20, 'Particle over ' + selector + ' ' + width + ' px, alpha ' + a)
    }
    const issues = await page.evaluate(() => {
      const failures = []
      if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('horizontal overflow')
      for (const node of document.querySelectorAll(
        '.socials a,.copy-email,.project-action,.folio-bar button',
      )) {
        const b = node.getBoundingClientRect()
        if (b.width < 43.9 || b.height < 43.9) failures.push(node.outerHTML.slice(0, 50))
      }
      const box = (s) => document.querySelector(s).getBoundingClientRect()
      if (box('.hero-base .socials').right > box('.location').left) failures.push('location overlaps')
      const c = box('.folio-controls'),
        e = box('.folio-expand')
      if (Math.abs(c.top - e.top) < 2 && (c.left - e.right > 20 || c.left - e.right < 4))
        failures.push('certificate gap')
      if (
        getComputedStyle(document.querySelector('.hero-actions .secondary')).backgroundColor ===
        'rgba(0, 0, 0, 0)'
      )
        failures.push('secondary fill')
      return failures
    })
    assert.deepEqual(issues, [])
    await tap('.theme')
  }
  const mail = await page.locator('.address a span').innerText()
  const project = new URL(await page.locator('#services .project-action').getAttribute('href'))
  assert.equal(project.searchParams.get('su'), 'Project enquiry')
  assert.equal(project.searchParams.get('to'), mail)
  await go('#contact')
  await tap('.copy-email')
  await page.waitForFunction(
    () => document.querySelector('.address [role=status]').textContent === 'Copied',
  )
  assert.equal(await page.evaluate(() => window.written), mail)
  await page.evaluate(() => {
    window.deny = true
  })
  const before = page.url()
  await tap('.copy-email')
  await page.waitForFunction(() =>
    document.querySelector('.address [role=status]').textContent.includes('manually'),
  )
  assert.equal(await page.evaluate(() => getSelection().toString()), mail)
  assert.equal(page.url(), before)
  assert.deepEqual(errors, [])
  console.log(
    'Passed scene cues, keyboard, particle clearance, controls, Gmail destination and both clipboard paths.',
  )
} finally {
  await browser.close()
}
