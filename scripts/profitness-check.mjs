// Node 24 supports importing erasable TypeScript directly.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { empty, calculate, convert, routine } from '../src/fitness.ts'

const gym = 'https://profitness-foryou.netlify.app/'
const url =
  process.env.PORTFOLIO_URL || new URL('../studio/previews/Shantanu-Preview.html', import.meta.url).href
const metric = { height: 'metric', weight: 'metric' }
for (const [kg, display, category] of [
  ['73.99', '< 18.5', 'Underweight'],
  ['74', '18.5', 'Healthy weight'],
  ['99,99', '< 25.0', 'Healthy weight'],
  ['100', '25.0', 'Overweight'],
  ['119.99', '< 30.0', 'Overweight'],
  ['120', '30.0', 'Obesity'],
]) {
  const original = { ...empty, cm: '200', kg }
  const { result } = calculate(original, 'metric')
  assert.equal(result.display, display)
  assert.equal(result.category, category)
  assert.deepEqual(calculate(convert(original, 'imperial'), 'imperial', metric).result, result)
}
for (const key of ['cm', 'kg']) {
  for (const invalid of ['', '0', '-3', 'Infinity', '2e2', ' ', '15.2.3', '800', '4a']) {
    assert.equal(calculate({ ...empty, cm: '175', kg: '70', [key]: invalid }, 'metric').result, null)
  }
}
for (const index of [0, 1, 2, 3]) {
  for (const seated of [true, false]) {
    const today = routine(index, seated, new Date(2026, 11, 29))
    assert.deepEqual(
      today.map(([, minutes]) => minutes),
      ['2 min', '4 min', '2 min'],
    )
    assert.notEqual(today[1][0], routine(index, seated, new Date(2026, 11, 30))[1][0])
  }
}
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true })
p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
p.setDefaultTimeout(15000)
const button = (name) => p.getByRole('button', { name, exact: true })
const video = p.locator('.case-intro video')
const submit = () => p.locator('.bmi-submit').click()
async function layout(width, stage) {
  const problems = await p.evaluate(() => {
    const bad = []
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page overflow')
    for (const el of document.querySelectorAll(
      '.bmi-card, .fit-top, .fit-field, .fit-action, .film, .film-controls, .fit-tail,.routine li,.gym-link',
    )) {
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1)
        bad.push(el.className || el.tagName)
    }
    const controls = Array.from(document.querySelectorAll('.film-controls > *'))
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width)
    for (let i = 1; i < controls.length; i++)
      if (controls[i].left < controls[i - 1].right - 1) bad.push('overlap')
    return bad
  })
  assert.deepEqual(problems, [], width + 'px ' + stage + ': ' + problems.join(', '))
}
async function link(selector) {
  const a = p.locator(selector)
  assert.equal(await a.getAttribute('href'), gym)
  assert.equal(await a.getAttribute('target'), '_blank')
  assert.match(await a.getAttribute('rel'), /noopener/)
  // Check navigation without sending visitor data or contacting the gym.
  const [tab] = await Promise.all([p.waitForEvent('popup'), a.click()])
  await tab.waitForLoadState('domcontentloaded')
  assert.equal(tab.url(), gym)
  await tab.close()
}
try {
  await p.goto(url + '#/powerhouse')
  await p.waitForURL((address) =>
    address.protocol === 'file:'
      ? address.hash === '#/profitness'
      : address.pathname === '/projects/pro-fitness-gym',
  )
  await p.waitForSelector('.case.profitness')
  assert.equal(await p.locator('.case-intro h1').innerText(), 'Pro Fitness Gym')
  assert.equal(await p.locator('.gallery-choices button').count(), 12)
  assert.equal(await p.locator('.gym-link').getAttribute('href'), gym)
  assert.equal(await p.locator('.gym-site').getAttribute('href'), gym)
  assert.ok(await video.getAttribute('poster'))
  await p.evaluate(() => document.fonts.ready)
  await p.waitForFunction(() => document.querySelector('.film video')?.currentTime > 0.01)
  assert.equal(await video.count(), 1)
  assert.equal(await p.locator('.case-intro .product,.membership').count(), 0)
  assert.doesNotMatch(await p.locator('#demo').innerText(), /Membership calculator|Discuss a website/i)
  assert.deepEqual(
    await video.evaluate((v) => [
      v.videoWidth,
      v.videoHeight,
      Math.round(v.duration),
      v.muted,
      v.loop,
      v.playsInline,
    ]),
    [1080, 1920, 30, true, true, true],
  )
  await button('Pause video').click()
  assert.ok(await video.evaluate((v) => v.paused))
  await button('Unmute video').click()
  assert.equal(await video.evaluate((v) => v.muted), false)
  await button('Mute video').click()
  await button('Enter fullscreen').click()
  await p.waitForFunction(() => document.fullscreenElement?.matches('.film'))
  await button('Exit fullscreen').click()
  await p.waitForFunction(() => !document.fullscreenElement)
  await video.evaluate((v) => {
    v.currentTime = v.duration - 0.35
  })
  await p.waitForFunction(() => document.querySelector('.film video').currentTime > 29)
  await button('Play video').click()
  await p.waitForFunction(() => {
    const v = document.querySelector('.film video')
    return !v.paused && v.currentTime > 0.01 && v.currentTime < 4
  })
  await p.locator('.case-intro .pill').click()
  await p.waitForFunction(() => document.querySelector('.film video').paused)
  await p.waitForFunction(() => document.activeElement?.id === 'bmi-title')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p
    .context()
    .route(gym + '**', (route) => route.fulfill({ contentType: 'text/html', body: 'OK' }))
  await link('.gym-link')
  await submit()
  assert.equal(await p.locator('#bmi-errors').count(), 1)
  assert.equal(await p.evaluate(() => document.activeElement.id), 'bmi-cm')
  await p.locator('#bmi-cm').fill('200')
  await p.locator('#bmi-kg').fill('74')
  await button('Imperial').click()
  await submit()
  assert.equal(await p.locator('#bmi-result span').innerText(), 'Healthy weight')
  await button('Edit').click()
  await button('Reset').click()
  await p.locator('#bmi-ft').fill('5')
  await p.locator('#bmi-inches').fill('12')
  await p.locator('#bmi-lb').fill('154')
  await submit()
  assert.equal(await p.locator('#bmi-inches').getAttribute('aria-invalid'), 'true')
  await p.locator('#bmi-inches').fill('9')
  await p.locator('#bmi-lb').press('Enter')
  assert.equal(await p.locator('#bmi-score').innerText(), '22.7')
  await link('.bmi-visit')
  await button('Edit').click()
  await button('Metric').click()
  await button('Reset').click()
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.locator('.theme').first().click()
    await layout(width, 'metric')
    await button('Imperial').tap()
    await layout(width, 'imperial')
    await button('Metric').tap()
    const variants = new Set()
    for (const [kg, score] of [
      ['53', '17.3'],
      ['70', '22.9'],
      ['86', '28.1'],
      ['107', '34.9'],
    ]) {
      await p.locator('#bmi-cm').fill('175')
      await p.locator('#bmi-kg').fill(kg)
      await p.locator('.bmi-submit').tap()
      assert.equal(await p.locator('#bmi-score').innerText(), score)
      assert.equal(await p.locator('.routine li').count(), 3)
      assert.equal(await p.evaluate(() => document.activeElement.id), 'bmi-result')
      await button('Standing').tap()
      const steps = await p.locator('.routine').innerText()
      variants.add(steps)
      await layout(width, 'standing')
      await button('Seated').tap()
      assert.notEqual(await p.locator('.routine').innerText(), steps)
      await layout(width, 'seated')
      await button('Edit').tap()
      await button('Reset').tap()
      assert.equal(await p.locator('#bmi-kg').inputValue(), '')
    }
    assert.equal(variants.size, 4)
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await p.reload()
  await video.scrollIntoViewIfNeeded()
  await p.waitForFunction(() => document.querySelector('.film video')?.readyState >= 1)
  assert.equal(await video.evaluate((v) => v.paused && v.muted), true)
  await button('Play video').tap()
  await p.waitForFunction(() => document.querySelector('.film video').currentTime > 0.05)
  await button('Pause video').tap()
  assert.equal(await video.evaluate((v) => v.paused), true)
  assert.deepEqual(errors, [])
  console.log(
    'Pro Fitness Gym passed. Loop, sound, fullscreen, viewport pause, reduced motion, 6 viewport sizes, BMI boundaries, both units, daily routines, links and reset.',
  )
} finally {
  await browser.close()
}
