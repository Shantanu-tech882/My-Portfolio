import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(13500)
  const errors = [],
    requests = []
  p.on('pageerror', (error) => errors.push(error.message))
  let mode = 'offline'
  // Simulate provider responses. Never send requests to a third party from tests.
  await p.addInitScript(() =>
    Object.defineProperty(window, 'Translator', { configurable: true, value: undefined }),
  )
  await p.route('https://translate.googleapis.com/**', async (route) => {
    const query = new URL(route.request().url()).searchParams
    const text = query.get('q')
    requests.push(text)
    if (mode === 'offline') return route.abort('failed')
    if (mode === 'slow') await new Promise((resolve) => setTimeout(resolve, 500))
    const sentences = text.split('\n').map((line, i, rows) => {
      const from = line + (i === rows.length - 1 ? '' : '\n')
      const translated = from.replace('Check your BMI', 'Calculer votre IMC')
      return [translated.trim(), from]
    })
    await route
      .fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, json: [sentences] })
      .catch(() => {})
  })
  const loc = (s) => p.locator(s).first()
  const tap = async (s) => loc(s).tap()
  const lang = (code) => p.waitForSelector('html[lang="' + code + '"]')
  const select = async (code) => {
    await tap('.lang-btn')
    await tap('.lang-row[data-lang="' + code + '"]')
    await lang(code)
    await p.waitForSelector('.lang-popup[open]', { state: 'hidden' })
  }
  const checkWidth = async () =>
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'horizontal overflow at ' + JSON.stringify(p.viewportSize()) + ' on ' + p.url(),
    )
  await p.goto(url)
  await lang('en')
  await p.waitForSelector('.theme + .locale:has(.lang-btn) + .resume-link')
  await tap('.lang-btn')
  await p.waitForSelector('.lang-search input:focus')
  const codes = await p.locator('.lang-row').evaluateAll((rows) => rows.map((r) => r.dataset.lang))
  assert.equal(codes.length, new Set(codes).size)
  await tap('.lang-tabs button:nth-child(2)')
  const india = await p.locator('.lang-row').evaluateAll((rows) => rows.map((r) => r.dataset.lang))
  for (const key of 'as bn brx doi gu hi kn ks kok mai ml mni mr ne or pa sa sat sd ta te ur'.split(
    ' ',
  ))
    assert.ok(india.includes(key), key)
  await tap('.lang-tabs button:nth-child(3)')
  assert.equal(await p.locator('.lang-row').count(), codes.length - india.length)
  await loc('.lang-search input').fill('xxxnone')
  await p.waitForSelector('.lang-empty')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.lang-btn:focus')
  await tap('.lang-btn')
  await loc('.lang-search input').fill('हिंदी')
  await p.keyboard.press('ArrowDown')
  await p.waitForSelector('[data-lang="hi"]:focus')
  await p.keyboard.press('Enter')
  await lang('hi')
  assert.match(await loc('#work h2').innerText(), /चुनिंदा/)
  await tap('.theme')
  const theme = await loc('html').getAttribute('data-theme')
  await p.reload()
  await lang('hi')
  assert.equal(await loc('html').getAttribute('data-theme'), theme)
  for (const [w, h] of [
    [320, 644],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await tap('.lang-btn')
    await p.waitForSelector('.lang-popup[open]')
    assert.ok(
      await loc('.lang-popup').evaluate(
        (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 2,
      ),
      'picker overflow ' + w,
    )
    await p.keyboard.press('Escape')
    await checkWidth()
  }
  await p.setViewportSize({ width: 375, height: 812 })
  await tap('.lang-btn')
  await loc('.lang-search input').fill('বাংলা')
  await p.keyboard.press('Enter')
  await lang('bn')
  for (const [path, selector, regexp] of [
    ['resume', '.cv-summary', /[\u0980-\u09FF]/],
    ['outstand', '.case-intro p', /[\u0980-\u09FF]/],
    ['powerhouse', '#bmi-title', /আপনার/],
  ]) {
    await p.evaluate((hash) => (location.hash = '/' + hash), path)
    await p.waitForSelector(selector)
    assert.match(await loc(selector).innerText(), regexp)
    await checkWidth()
  }
  await loc('#bmi-cm').fill('173.29')
  await select('ks')
  assert.equal(await loc('html').getAttribute('dir'), 'rtl')
  assert.equal(await loc('#bmi-cm').inputValue(), '173.29')
  assert.equal(requests.length, 0)
  await select('ar')
  await p.waitForSelector('.lang-notice')
  assert.match(await loc('#nav a[href="#about"]').textContent(), /نبذة/)
  await checkWidth()
  await select('en')
  assert.equal(await loc('html').getAttribute('dir'), 'ltr')
  mode = 'slow'
  await tap('.lang-btn')
  await tap('[data-lang="es"]')
  await p.waitForSelector('.lang-spin')
  await p.keyboard.press('Escape')
  await p.waitForTimeout(610)
  assert.equal(await loc('html').getAttribute('lang'), 'en')
  mode = 'success'
  await select('fr')
  assert.match(await loc('#bmi-title').innerText(), /Calculer votre IMC/)
  assert.equal(await loc('#bmi-cm').inputValue(), '173.29')
  assert.ok(requests.length > 2)
  assert.ok(
    requests.every(
      (text) => !text.includes('173.29') && !text.includes('xxxnone') && !text.includes('@gmail.com'),
    ),
  )
  const count = requests.length
  await p.reload()
  await lang('fr')
  assert.match(await loc('#bmi-title').innerText(), /Calculer votre IMC/)
  assert.equal(requests.length, count)
  await select('en')
  await p.evaluate(() =>
    Object.defineProperty(window, 'Translator', {
      configurable: true,
      value: {
        availability: async () => 'available',
        create: async () => ({
          translate: async (s) => (s === 'Check your BMI' ? 'BMI überprüfen' : s),
          destroy() {},
        }),
      },
    }),
  )
  await select('de')
  assert.match(await loc('#bmi-title').innerText(), /BMI überprüfen/)
  assert.equal(requests.length, count)
  await select('en')
  // Exercise every menu choice without connectivity.
  await p.evaluate(() => {
    Object.defineProperty(window, 'Translator', { value: undefined })
    Object.defineProperty(navigator, 'onLine', { value: false })
    location.hash = 'top'
  })
  await p.waitForSelector('#work')
  for (const w of [901, 375]) {
    await p.setViewportSize({ width: w, height: 800 })
    const failures = await p.evaluate(async (codes) => {
      const report = []
      const tick = () => new Promise((r) => setTimeout(r, 0))
      for (const code of codes) {
        document.querySelector('.lang-btn').click()
        await tick()
        document.querySelector('[data-lang="' + code + '"]').click()
        await tick()
        const nav = document.querySelector('#nav')
        const tools = document.querySelector('.tools').getBoundingClientRect()
        if (
          document.documentElement.lang !== code ||
          document.documentElement.scrollWidth > innerWidth + 1 ||
          tools.right > innerWidth + 1 ||
          (nav.getBoundingClientRect().height > 92 && innerWidth > 900) ||
          [...nav.querySelectorAll('a')].some((el) => !el.textContent.trim())
        )
          report.push([
            code,
            document.documentElement.lang,
            document.documentElement.scrollWidth,
            tools.right,
            nav.getBoundingClientRect().height,
          ])
      }
      return report
    }, codes)
    assert.deepEqual(failures, [], 'Offline navigation at ' + w + ' px ' + JSON.stringify(failures))
  }
  assert.equal(requests.length, count)
  assert.deepEqual(errors, [])
  console.log(
    'Passed picker, ' +
      codes.length +
      ' options (' +
      india.length +
      ' India), EN/HI/BN routes, mobile, RTL, keyboard, privacy, mocked network failure, cancellation, cached translation and installed browser translation.',
  )
} finally {
  await browser.close()
}
