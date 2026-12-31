import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.PORTFOLIO_URL || new URL('../dist/Shantanu-Preview.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  hasTouch: true,
  reducedMotion: 'reduce',
  offline: url.startsWith('file:'),
})
const errors = []
p.setDefaultTimeout(12000)
p.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
if (url.startsWith('file:'))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
const stops = ['top', 'about', 'work', 'achievement', 'services', 'beyond', 'contact']
const titles = [
  'Smart India Internal Hackathon',
  'Management Information System',
  'Programming in Java',
  'Hack Horizon 2.0',
]
const press = (key) => p.keyboard.press(key)
const visible = p.locator('.folio-paper[data-state=front] img')
const button = (name) => p.getByRole('button', { name, exact: true })
const active = async (i) => {
  assert.equal(await p.locator('.folio-current strong').textContent(), titles[i])
  assert.equal(await p.locator('.folio-list [aria-pressed=true] strong').textContent(), titles[i])
  assert.equal(await visible.count(), 1)
  await visible.evaluate((img) => img.decode())
  assert.ok(await visible.evaluate((el) => el.naturalWidth > 700 && el.naturalHeight > 700))
}
async function swipe(selector, dx) {
  const r = await p.locator(selector).boundingBox()
  const session = await p.context().newCDPSession(p)
  for (const [type, progress] of [
    ['touchStart', 0],
    ['touchMove', 0.6],
    ['touchMove', 1],
    ['touchEnd', 1],
  ]) {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd' ? [] : [{ x: r.x + r.width / 2 + dx * progress, y: r.y + r.height / 2 }],
    })
  }
  await session.detach()
  await p.waitForTimeout(100)
}
async function noOverflow() {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
}
try {
  await p.goto(url + '#achievement')
  await p.waitForSelector('#achievement')
  await p.evaluate(() => document.fonts.ready)
  await p.waitForSelector('.waypoint[href="#achievement"][aria-current]')
  for (const query of ['.waypoint', '#nav a:not([href="#/resume"])']) {
    assert.deepEqual(
      await p.locator(query).evaluateAll((links) => links.map((a) => a.hash.slice(1))),
      stops,
    )
  }
  assert.equal(await p.locator('.scroll').getAttribute('href'), '#about')
  assert.equal(await p.locator('.hero-actions a').first().getAttribute('href'), '#work')
  for (const id of stops) {
    await p.locator('.waypoint[href="#' + id + '"]').click()
    await p.waitForFunction(
      (id) => document.querySelector('.waypoint[aria-current]')?.hash === '#' + id,
      id,
    )
  }
  await p.locator('#nav [href="#achievement"]').click()
  await p.waitForSelector('#nav [href="#achievement"][aria-current]')
  const notes = new Set()
  for (let i = 0; i < 4; i++) {
    await p.locator('.folio-list button').nth(i).click()
    await active(i)
    notes.add(await p.locator('.folio-display blockquote').innerText())
    assert.equal(
      await p.locator('.folio-display').evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    )
  }
  assert.equal(notes.size, 4)
  await press('ArrowRight')
  await active(0)
  assert.ok(
    await p
      .locator('.folio-list button')
      .first()
      .evaluate((el) => el === document.activeElement),
  )
  await press('End')
  await active(3)
  await press('Home')
  await active(0)
  await p.locator('.folio-expand').click()
  await p.waitForSelector('dialog.folio-viewer[open]')
  await press('ArrowLeft')
  await active(3)
  await press('Escape')
  assert.ok(await p.locator('.folio-expand').evaluate((el) => el === document.activeElement))
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.locator('.folio-list button').nth(1).click()
  assert.ok(
    await p
      .locator('.folio-deck')
      .evaluate((el) =>
        el.getAnimations({ subtree: true }).some((a) => a.animationName === 'lay-down'),
      ),
  )
  await press('ArrowRight')
  await press('ArrowRight')
  await press('ArrowRight')
  await p.waitForTimeout(730)
  await active(0)
  assert.equal(
    await p
      .locator('.folio-paper')
      .evaluateAll((els) => els.filter((el) => Number(getComputedStyle(el).opacity) > 0.01).length),
    1,
  )
  await p.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [844, 390],
    [901, 680],
    [1024, 768],
    [1221, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height })
    await p.locator('#achievement').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
    await p.locator('.theme').first().click()
    if (width <= 900) {
      await button('Menu').tap()
      await p.locator('#nav a[href="#achievement"]').tap()
      assert.equal(await button('Menu').getAttribute('aria-expanded'), 'false')
    } else {
      const [navLeft, navRight, brandRight, toolsLeft] = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect()
        return [box('#nav').left, box('#nav').right, box('.brand').right + 70, box('.tools').left]
      })
      assert.ok(navLeft >= brandRight + 4 && navRight <= toolsLeft - 4, 'header clearance ' + width)
    }
    await noOverflow()
    if (width === 390) {
      await swipe('.folio-sheet', -95)
      await active(1)
      assert.equal(await p.locator('dialog[open]').count(), 0)
      await swipe('.folio-sheet', 95)
      await active(0)
    }
    await p.locator('.folio-sheet').tap()
    await p.waitForSelector('dialog.folio-viewer[open]')
    if (width === 390) {
      await swipe('.folio-scroll', -100)
      await active(1)
      await swipe('.folio-scroll', 100)
      await active(0)
    }
    for (let i = 0; i < 4; i++) {
      assert.equal(await p.locator('#folio-name').textContent(), titles[i])
      const media = p.locator('.folio-scroll img')
      await media.evaluate((el) => el.decode())
      const dims = await media.evaluate((el) => {
        const box = el.getBoundingClientRect(),
          parent = el.parentElement.getBoundingClientRect()
        return {
          ratio: Math.abs(box.width / box.height - el.naturalWidth / el.naturalHeight),
          within: box.height <= parent.height + 1 && box.width <= parent.width + 1,
          w: box.width,
        }
      })
      assert.ok(
        dims.ratio < 0.015 && dims.within,
        width + ' ' + i + ' image fit ' + JSON.stringify(dims),
      )
      await button('Zoom in').tap()
      assert.ok((await media.boundingBox()).width > dims.w * 1.2)
      await noOverflow()
      await p.locator('.folio-viewer [aria-label="Next certificate"]').tap()
      assert.equal(await p.locator('.folio-scroll').getAttribute('data-zoom'), 'false')
    }
    await button('Close certificate').tap()
    assert.ok(await p.locator('.folio-sheet').evaluate((el) => el === document.activeElement))
    await noOverflow()
    console.log('Verified gallery and zoom', width, height)
  }
  await p.goto(url + '#/profitness')
  await p.waitForSelector('.case.profitness')
  await p.locator('#nav [href="#achievement"]').click()
  await p.waitForSelector('#achievement')
  await p.waitForSelector('.waypoint[href="#achievement"][aria-current]')
  assert.deepEqual(errors, [])
  console.log(
    'Seven stops, links, button and swipe navigation, focus, zoom, themes, transitions and reduced motion passed.',
  )
} finally {
  await browser.close()
}
