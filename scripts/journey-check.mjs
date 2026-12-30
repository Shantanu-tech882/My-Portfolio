// Run against the built offline document, or set PORTFOLIO_URL for Vite.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const hash = (data) => createHash('sha256').update(data).digest('hex')
const originals = await Promise.all(
  ['day', 'night'].map(async (name) =>
    hash(await readFile(new URL('../src/assets/' + name + '.webp', import.meta.url))),
  ),
)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  offline: url.startsWith('file:'),
  reducedMotion: 'no-preference',
})
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
if (url.startsWith('file:'))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
const scroll = async (y) =>
  p.evaluate(async (y) => {
    scrollTo({ top: y, behavior: 'instant' })
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  }, y)
async function checkSeated() {
  await p.waitForSelector('.stage img.night')
  const shots = await p.locator('.stage img').evaluateAll(async (images) =>
    Promise.all(
      images.map(async (img) => {
        await img.decode()
        return img.src
      }),
    ),
  )
  const actual = await Promise.all(
    shots.map(async (src) =>
      hash(
        src.startsWith('data:')
          ? Buffer.from(src.split(',')[1], 'base64')
          : await (await p.request.get(src)).body(),
      ),
    ),
  )
  assert.deepEqual(actual, [originals[0], originals[1], originals[1]])
  assert.equal(await p.locator('.arrival,.arrival-stage,.hero video').count(), 0)
  assert(await p.locator('.hero').evaluate((el) => getComputedStyle(el).position !== 'sticky'))
}
try {
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await checkSeated()
  await p.mouse.move(240, 650)
  await p.mouse.move(1390, 650)
  await scroll(370)
  await checkSeated()
  assert(
    await p
      .locator('.shore')
      .evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--draw')) > 0),
  )
  const box = await p.locator('.trail-rail').boundingBox()
  await p.mouse.move(box.x + 21, box.y + 2)
  await p.mouse.down()
  await p.mouse.move(box.x + 20, box.y + box.height, { steps: 12 })
  await p.mouse.up()
  await p.waitForFunction(() => document.querySelector('.waypoint:last-of-type[aria-current]'))
  assert.equal(await p.evaluate(() => location.hash), '')
  await p.locator('.waypoint[href="#work"]').click()
  await p.waitForFunction(
    () => Math.abs(document.querySelector('#work').getBoundingClientRect().top - 76) < 3,
  )
  await p.locator('.work-item').first().click()
  await p.waitForSelector('.case-start')
  assert.equal(await p.locator('.waypoint').count(), 4)
  assert.equal(await p.locator('.arrival').count(), 0)
  await p.locator('.waypoint').nth(2).click()
  await p.waitForFunction(
    () => Math.abs(document.querySelector('#demo').getBoundingClientRect().top - 76) < 4,
  )
  await p.evaluate(() => (location.hash = '#top'))
  await p.waitForSelector('.stage')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await scroll(170)
  await checkSeated()
  await scroll(0)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(150)
    await scroll(75)
    await scroll(0)
    await p.waitForTimeout(160)
    const a = await p.evaluate(() => {
      const actor = document.querySelector('.stage img').getBoundingClientRect()
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        width: actor.width,
        rail: getComputedStyle(document.querySelector('.trail-rail')).display !== 'none',
      }
    })
    assert.equal(a.overflow, 0)
    assert.equal(a.rail, width > 960 && height > 540)
    assert(a.width > 100)
  }
  await p.goto(url.split('#')[0] + '?hero=classic')
  await p.waitForSelector('.identity')
  await checkSeated()
  assert.equal(await p.locator('.journey').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Passed original seated artwork, scroll, ridge, drag, navigation, reduced motion, six layouts and classic route.',
  )
} finally {
  await browser.close()
}
