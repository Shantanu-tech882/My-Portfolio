// Browser integration test. Run after building, or point PORTFOLIO_URL at Vite.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
try {
  const run = async (mobile) => {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1180, height: 710 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: mobile ? 'reduce' : 'no-preference',
    })
    p.setDefaultTimeout(40000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 180))
    })
    if (url.startsWith('file:'))
      p.on('request', (request) => {
        if (request.url().startsWith('http')) errors.push(request.url().slice(0, 125))
      })
    await p.goto(url.split('#')[0] + '#beyond')
    const action = p.locator('.valley-prompt button')
    const view = p.locator('.valley-view')
    const click = async (loc) => (mobile ? loc.tap() : loc.click())
    await click(p.locator('#beyond button'))
    await p.waitForSelector('.valley-controls')
    const mode = async (value) =>
      p.waitForFunction((v) => document.querySelector('.valley-view').dataset.mode === v, value)
    await mode('ON_FOOT')
    assert.equal(await p.locator('.audio-btn').getAttribute('aria-pressed'), 'false')
    const cdp = mobile ? await p.context().newCDPSession(p) : null
    async function hold(active) {
      if (!mobile) return active ? p.keyboard.down('ArrowUp') : p.keyboard.up('ArrowUp')
      const box = await p.locator('.game-pad').boundingBox()
      const point = { x: box.x + box.width / 2, y: box.y + box.height * 0.13 }
      await cdp.send('Input.dispatchTouchEvent', {
        type: active ? 'touchStart' : 'touchEnd',
        touchPoints: active ? [point] : [],
      })
    }
    async function prompt(text) {
      await action.filter({ hasText: text }).waitFor()
      assert.ok(
        await action.evaluate((e) => {
          const r = e.getBoundingClientRect()
          return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }),
      )
    }
    async function use(next) {
      if (mobile) await click(action)
      else await p.keyboard.press('e')
      await mode(next)
    }
    if (mobile) {
      await click(p.locator('[aria-label="Hop"]'))
      await p.waitForFunction(
        () => Number(document.querySelector('.valley-view').dataset.position.split(',')[1]) > 1.1,
      )
      await p.waitForTimeout(920)
    }
    await hold(true)
    await prompt('Board Boat')
    await hold(false)
    await use('IN_BOAT')
    await prompt('Disembark')
    if (mobile) {
      await p.setViewportSize({ width: 844, height: 390 })
      await p.waitForTimeout(270)
    }
    const start = Date.now()
    await hold(true)
    await p.waitForFunction(() => Number(document.querySelector('.valley-view').dataset.crossing) > 0)
    await hold(false)
    const reported = Number(await view.getAttribute('data-crossing'))
    assert.ok(Math.abs(reported - 7) < 0.05)
    console.log(
      mobile ? 'Touch' : 'Keyboard',
      'crossing',
      reported,
      's. Elapsed on test device',
      (Date.now() - start) / 1000,
      's',
    )
    await prompt('Disembark')
    await use('ON_FOOT')
    await p.waitForTimeout(800)
    await hold(true)
    await prompt('Drive Rover')
    await hold(false)
    await use('IN_VEHICLE')
    await prompt('Exit Vehicle')
    const lamps = p.locator('[aria-label="Headlights"]')
    await click(p.locator('[aria-label="Change lighting"]'))
    await p.waitForFunction(
      () => document.querySelector('[aria-label="Headlights"]').getAttribute('aria-pressed') === 'true',
    )
    if (mobile) await click(lamps)
    else await p.keyboard.press('h')
    await p.waitForFunction(
      () =>
        document.querySelector('[aria-label="Headlights"]').getAttribute('aria-pressed') === 'false',
    )
    await hold(true)
    await p.waitForFunction(
      () => Number(document.querySelector('.valley-view').dataset.position.split(',')[2]) < -59,
    )
    await hold(false)
    await prompt('Exit Vehicle')
    await use('ON_FOOT')
    if (!mobile) {
      await p.mouse.move(451, 256)
      await p.mouse.down()
      await p.mouse.move(635, 325, { steps: 5 })
      await p.mouse.up()
      await p.mouse.wheel(0, -64)
      await click(p.locator('.audio-btn'))
      await p.waitForFunction(
        () => document.querySelector('.audio-btn').getAttribute('aria-pressed') === 'true',
      )
      await click(p.locator('.audio-btn'))
    }
    await click(p.locator('[aria-label="Field guide"]'))
    const pos = await view.getAttribute('data-position')
    await p.waitForTimeout(330)
    assert.equal(await view.getAttribute('data-position'), pos)
    await click(p.locator('.guide-actions button').last())
    await p.waitForFunction(
      () => document.querySelector('.valley-view').dataset.position === '-2.45,0.91,42.35',
    )
    await click(p.locator('[aria-label="Close valley"]'))
    await p.waitForSelector('#beyond button:focus')
    await p.close()
  }
  await run(false)
  await run(true)
  assert.deepEqual(errors, [])
  console.log('Both browser routes passed. Lighting, pause, restart, close and focus passed.')
} finally {
  await browser.close()
}
