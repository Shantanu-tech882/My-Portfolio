import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 1538, height: 803 },
    hasTouch: true,
    offline: url.startsWith('file:'),
  })
  p.setDefaultTimeout(14000)
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 140)))
  if (url.startsWith('file:'))
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
  await p.goto(url + '#about')
  await p.waitForSelector('.public-note')
  await p.evaluate(() => document.fonts.ready)
  const bio = p.locator('#about .bio')
  assert.equal(
    await bio.locator('h3').innerText(),
    'I like the part where a difficult problem finally starts to make sense.',
  )
  assert.equal(
    await bio.locator('blockquote').textContent(),
    "“What we know is a drop, and what we don't know is an Ocean!”",
  )
  assert.equal(await bio.locator('dl,dt,dd').count(), 0)
  assert.equal(await bio.locator('p').count(), 1)
  assert.equal(
    await bio.locator('p').textContent(),
    'Hello, I’m Shantanu Shaw, a Creative and Full-Stack Developer with a passion for turning ideas into meaningful digital experiences. I am currently a second-year Bachelor of Computer Applications (BCA) student, specializing in Artificial Intelligence and Deep Learning at Arka Jain University, Jamshedpur, Jharkhand. Driven by curiosity, creativity, and problem-solving, I strive to build innovative solutions that are both visually compelling and genuinely useful.',
  )
  assert.equal(await bio.locator('figcaption').textContent(), '~ Sir Isaac Newton')
  assert.equal(await bio.locator('a').count(), 0)
  await p.waitForSelector('.waypoint[href="#about"][aria-current]')

  for (const [width, height] of [
    [1540, 817],
    [1538, 803],
    [390, 844],
    [320, 644],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    for (const reducedMotion of ['no-preference', 'reduce']) {
      await p.emulateMedia({ reducedMotion })
      for (const theme of ['night', 'day']) {
        if ((await p.locator('html').getAttribute('data-theme')) !== theme)
          await p.locator('button.theme').click()
        await p.locator('#about').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
        if (width <= 740 || height < 550)
          await bio.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
        await p.waitForTimeout(120)
        const check = await p.evaluate(() => {
          const elements = [
            ...document.querySelectorAll('#about, .bio, .bio p, .public-note, .public-note > *'),
          ]
          const note = document.querySelector('.public-note')
          const compounds = [...document.querySelectorAll('.bio p span')]
          const [quote, credit] = note.children
          const right = note.getBoundingClientRect().right
          const textEdge = (element) => {
            const range = document.createRange()
            range.selectNodeContents(element)
            return range.getBoundingClientRect().right
          }
          return {
            intact: compounds.every((el) => el.getClientRects().length === 1),
            overflow: Math.max(
              document.documentElement.scrollWidth - innerWidth,
              ...elements.map((el) => el.scrollWidth - el.clientWidth),
            ),
            opacity: Math.min(
              Number(getComputedStyle(quote).opacity),
              Number(getComputedStyle(credit).opacity),
            ),
            aligned: [quote, credit].every((el) => Math.abs(right - textEdge(el)) < 2),
            separated: credit.getBoundingClientRect().top > quote.getBoundingClientRect().bottom,
            overlap:
              document.querySelector('#work').getBoundingClientRect().top <
              document.querySelector('.public-note').getBoundingClientRect().bottom - 1,
          }
        })
        assert.ok(
          check.overflow <= 1 && check.intact && !check.overlap && check.aligned && check.separated,
          width + ' ' + JSON.stringify(check),
        )
        if (reducedMotion === 'reduce') assert.equal(check.opacity, 1)
      }
    }
    console.log(width, 'passed both themes and motion settings')
  }
  await p.locator('#work a[href="#/outstand"]').click()
  await p.waitForSelector('.case.outstand .film')
  await p.goBack()
  await p.waitForSelector('.public-note')
  await p.locator('#about a.line-link').click()
  await p.waitForSelector('.cv')
  const resume = await p.locator('.cv').textContent()
  for (const term of ['Technical skills', 'React Native', 'Antigravity', 'PostgreSQL'])
    assert.ok(resume.includes(term))
  assert.deepEqual(errors, [])
  console.log(
    'Copy, layout, offline requests, navigation to OUT-STAND and back, and résumé skills passed.',
  )
} finally {
  await browser.close()
}
