import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rmdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const base = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const downloadsPath = await mkdtemp(fileURLToPath(new URL('../.test-downloads-', import.meta.url)))
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  downloadsPath,
})
const errors = []
try {
  const p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  })
  p.setDefaultTimeout(35000)
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 175)))
  p.on('request', (r) => {
    const u = new URL(r.url())
    if (['https:', 'http:'].includes(u.protocol) && u.origin !== new URL(base).origin)
      errors.push(u.origin)
  })
  await p.addInitScript(() => {
    window.print = () => {
      window.didPrint = true
    }
  })
  await p.goto(base + '#/resume')
  await p.waitForSelector('.cv article')
  const cv = p.locator('.cv')
  await p.evaluate(async () => {
    await document.fonts.ready
    await document.querySelector('.cv-photo img').decode()
  })
  assert.equal(await p.title(), 'Résumé — Shantanu Shaw')
  assert.equal(await cv.locator('img').count(), 1)
  assert.equal(await cv.locator('img').evaluate((e) => e.naturalWidth), 775)
  assert.equal(await cv.locator('h1').textContent(), 'Shantanu Shaw')
  assert.equal(await p.locator('footer,.journey,.waypoint').count(), 0)
  const text = await cv.textContent()
  for (const s of [
    'Creative & Full-Stack Developer',
    'I use AI to automate repetitive tasks',
    '36 combinations',
    'Arka Jain University',
    'CGPA 8.2',
    'Artificial Intelligence and Deep Learning',
    'Smart India Internal Hackathon 2026',
    'TypeScript',
    'English, Hindi and Bengali',
    'Playing football and cricket',
  ]) {
    assert.ok(text.includes(s), 'Missing text ' + s)
  }
  assert.equal(
    await p.evaluate(() => document.documentElement.innerHTML.includes('shawshantanu69@gmail.com')),
    false,
  )
  assert.equal(await p.locator('a[href*="mail.google.com"], a[href^="mailto:"]').count(), 0)
  const links = await cv.locator('article a').evaluateAll((as) =>
    as.map((a) => ({
      url: a.href,
      hash: a.hash,
      target: a.target,
      safe: a.relList.contains('noopener') && a.relList.contains('noreferrer') && a.target === '_blank',
      icon: !!a.querySelector('svg'),
    })),
  )
  assert.equal(links[0].hash, '#contact')
  assert.equal(links[0].target, '')
  assert.ok(links[0].icon)
  assert.ok(links.slice(1).every((a) => a.safe && a.icon))
  assert.deepEqual(
    links.slice(1).map((a) => a.url),
    [
      'https://github.com/Shantanu-tech882',
      'https://www.linkedin.com/in/shantanu-shaw-',
      'https://instagram.com/__shantanu__shaw__.56',
      'https://x.com/ShantanuShaw69',
      'https://out-stand.vercel.app/',
      'https://profitness-foryou.netlify.app/',
    ],
  )
  for (const name of ['Shantanu-Shaw-Resume.pdf', 'Shantanu-Shaw-ATS.docx']) {
    const [dl] = await Promise.all([
      p.waitForEvent('download'),
      cv.locator('[download="' + name + '"]').click(),
    ])
    assert.equal(dl.suggestedFilename(), name)
    const expected = await readFile(new URL('../src/assets/' + name, import.meta.url))
    const actual = await readFile(await dl.path())
    await dl.delete()
    assert.ok(
      actual.equals(expected),
      name + ' download mismatch, ' + actual.length + ' vs ' + expected.length,
    )
    console.log('Verified download', name, actual.length)
  }
  await cv.locator('button').focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => window.didPrint), true)
  let total = 0
  for (const theme of ['day', 'night']) {
    if ((await p.locator('html').getAttribute('data-theme')) !== theme)
      await p.locator('.theme').click()
    await p.waitForSelector('html[data-theme="' + theme + '"]')
    for (const [width, height] of [
      [320, 644],
      [360, 720],
      [390, 844],
      [520, 760],
      [540, 760],
      [700, 980],
      [701, 1000],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height })
      for (const reducedMotion of ['reduce', 'no-preference']) {
        await p.emulateMedia({ reducedMotion })
        const status = await cv.evaluate((cv) => {
          const elements = [...cv.querySelectorAll('a,button,.cv-photo,h1,.cv-details>span')].map(
            (node) => node.getBoundingClientRect(),
          )
          return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            clipped: elements.some(
              (r) => r.left < 0 || r.right > innerWidth + 1 || r.width < 1 || r.height < 1,
            ),
            collision: elements.some((r, i) =>
              elements
                .slice(i + 1)
                .some(
                  (q) =>
                    Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 &&
                    Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1,
                ),
            ),
            covered:
              cv.querySelector('.cv-actions').getBoundingClientRect().top <
              document.querySelector('.header').getBoundingClientRect().bottom - 1,
          }
        })
        assert.ok(!Object.values(status).some(Boolean), width + ' ' + JSON.stringify(status))
        total++
      }
      if (width === 390 || width === 1440) {
        const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: theme === 'day' })
        const file = pdf.toString('latin1')
        assert.equal(file.match(/\/Type\s*\/Page\b/g)?.length, 1, 'Print should use one sheet')
        assert.ok(/\/MediaBox\s*\[0 0 59[45]\.\d+ 84[12]\.\d+\]/.test(file), 'Print should use A4')
      }
    }
  }
  await cv.locator('a[href$="#top"]').click()
  await p.locator('.hero').waitFor()
  assert.equal(await p.locator('#about img').count(), 0)
  await p.locator('#about .line-link').click()
  await cv.waitFor()
  await p.setViewportSize({ width: 390, height: 844 })
  await cv.locator('a[href$="#top"]').tap()
  await p.waitForSelector('.hero')
  await p.locator('button[aria-label="Menu"]').tap()
  await p.locator('nav#nav a[href$="/resume"]').tap()
  await cv.waitFor()
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'night')
  assert.deepEqual(errors, [])
  await p.close()
  console.log(
    'Passed',
    total,
    'layouts, contact and project links, print, desktop and touch navigation.',
  )
} finally {
  await browser.close()
  await rmdir(downloadsPath)
}
