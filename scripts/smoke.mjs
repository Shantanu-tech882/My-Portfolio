import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifyValley } from './valley-check.mjs'
import { verifyBrand } from './brand-check.mjs'
const distDir = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const distIndex = resolve(distDir, 'index.html')
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain; charset=utf-8',
}
let server
let siteUrl = process.env.PORTFOLIO_URL
if (!siteUrl) {
  await access(distIndex).catch(() => {
    throw new Error('Run npm run build before npm test.')
  })
  server = createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
      const rel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '')
      const filePath = resolve(distDir, !rel ? 'index.html' : extname(rel) ? rel : rel + '.html')
      if (filePath !== distIndex && !filePath.startsWith(distDir + sep)) {
        res.writeHead(403).end()
        return
      }
      const data = await readFile(filePath)
      const type = mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream'
      const range = req.headers.range
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range)
        if (!match) {
          res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }).end()
          return
        }
        const start = match[1] ? Number(match[1]) : 0
        const end = match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= data.length) {
          res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }).end()
          return
        }
        const slice = data.subarray(start, end + 1)
        res.writeHead(206, {
          'Content-Type': type,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${data.length}`,
          'Content-Length': slice.length,
        })
        res.end(slice)
        return
      }
      res.writeHead(200, {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Content-Length': data.length,
      })
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((res, rej) => {
    server.once('error', rej)
    server.listen(0, '127.0.0.1', res)
  })
  siteUrl = `http://127.0.0.1:${server.address().port}/`
}
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: process.env.BROWSER_CHANNEL || 'chrome'}),
  headless: true,
})
async function dispatchSwipe(page, startX, startY, endX, endY, fingers = 1) {
  await page.evaluate(
    ({ startX, startY, endX, endY, fingers }) => {
      const target = document.querySelector('.lightbox-media')
      const makeTouches = (x, y) => {
        const list = [
          new Touch({
            identifier: 1,
            target,
            clientX: x,
            clientY: y,
            pageX: x,
            pageY: y,
          }),
        ]
        if (fingers > 1) {
          list.push(
            new Touch({
              identifier: 2,
              target,
              clientX: x + 40,
              clientY: y + 10,
              pageX: x + 40,
              pageY: y + 10,
            }),
          )
        }
        return list
      }
      const startTouches = makeTouches(startX, startY)
      target.dispatchEvent(
        new TouchEvent('touchstart', {
          bubbles: true,
          cancelable: true,
          touches: startTouches,
          changedTouches: startTouches,
        }),
      )
      const moveTouches = makeTouches(endX, endY)
      target.dispatchEvent(
        new TouchEvent('touchmove', {
          bubbles: true,
          cancelable: true,
          touches: moveTouches,
          changedTouches: moveTouches,
        }),
      )
      const endTouches = [moveTouches[0]]
      target.dispatchEvent(
        new TouchEvent('touchend', {
          bubbles: true,
          cancelable: true,
          touches: [],
          changedTouches: endTouches,
        }),
      )
    },
    { startX, startY, endX, endY, fingers },
  )
}

async function verifyLightbox(page, { total, nextLabel, prevLabel, endLabel }) {
  const opener = page.locator('.gallery-open')
  const dialog = page.locator('dialog.lightbox[open]')
  const name = () => dialog.locator('.lightbox-name').textContent()
  const count = () => dialog.locator('.lightbox-count').textContent()
  const checkUncropped = async () => {
    await page.waitForFunction(() => {
      const img = document.querySelector('dialog.lightbox[open] .lightbox-media img')
      return Boolean(img && img.complete && img.naturalWidth > 0)
    })
    const m = await dialog.locator('.lightbox-media img').evaluate((img) => {
      const r = img.getBoundingClientRect()
      const natRatio = img.naturalWidth / img.naturalHeight
      const renRatio = r.width / r.height
      return {
        natW: img.naturalWidth,
        natH: img.naturalHeight,
        fit: getComputedStyle(img).objectFit,
        ratioDiff: Math.abs(natRatio - renRatio) / natRatio,
        inView: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
        touchAction: getComputedStyle(img.parentElement).touchAction,
      }
    })
    assert(m.natW > 0 && m.natH > 0, 'Expected loaded screenshot')
    assert.equal(m.fit, 'contain')
    assert(m.ratioDiff < 0.02, 'Screenshot aspect ratio drifted: ' + m.ratioDiff)
    assert(m.inView, 'Screenshot clipped outside viewport')
    assert.equal(m.touchAction, 'pan-y pinch-zoom')
  }

  await opener.click()
  await dialog.waitFor()
  await page.waitForSelector('.lightbox-close:focus', { state: 'attached', timeout: 3000 })
  await checkUncropped()
  const startCount = await count()
  await dialog.locator('.lightbox-next').click()
  assert.equal(await name(), nextLabel)
  await checkUncropped()
  await dialog.locator('.lightbox-prev').click()
  assert.equal(await count(), startCount)
  assert.equal(await name(), prevLabel)
  await page.keyboard.press('ArrowRight')
  assert.equal(await name(), nextLabel)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await name(), prevLabel)
  await page.keyboard.press('End')
  assert.equal(await count(), `${total} / ${total}`)
  assert.equal(await name(), endLabel)
  // Horizontal swipe wraps End -> 1; vertical swipe and two-finger gesture are ignored.
  await dispatchSwipe(page, 200, 300, 196, 120, 1)
  assert.equal(await count(), `${total} / ${total}`)
  await dispatchSwipe(page, 260, 300, 100, 305, 2)
  assert.equal(await count(), `${total} / ${total}`)
  await dispatchSwipe(page, 260, 300, 100, 305, 1)
  assert.equal(await count(), `1 / ${total}`)
  await dispatchSwipe(page, 100, 300, 260, 304, 1)
  assert.equal(await count(), `${total} / ${total}`)
  await page.keyboard.press('Escape')
  await page.locator('dialog.lightbox').waitFor({ state: 'detached' })
  await page.waitForSelector('.gallery-open:focus', { state: 'attached', timeout: 3000 })
  assert.match(
    await page.locator('.gallery figcaption').textContent(),
    new RegExp(`${total} / ${total} · ${endLabel}`),
  )
  // Reopen via keyboard and close with button, preserving sync and focus.
  await page.keyboard.press('Enter')
  await dialog.waitFor()
  assert.equal(await count(), `${total} / ${total}`)
  await dialog.locator('.lightbox-close').click()
  await page.locator('dialog.lightbox').waitFor({ state: 'detached' })
  await page.waitForSelector('.gallery-open:focus', { state: 'attached', timeout: 3000 })

  // The visible instruction and the screenshot share one native button.
  await page.locator('.gallery-hint').click()
  await dialog.waitFor()
  assert.equal(await count(), `${total} / ${total}`)
  await page.keyboard.press('Home')
  assert.equal(await count(), `1 / ${total}`)
  await page.keyboard.press('Escape')
  await page.locator('dialog.lightbox').waitFor({ state: 'detached' })
  await page.waitForSelector('.gallery-open:focus', { state: 'attached', timeout: 3000 })
}

try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const click = (selector) => page.locator(selector).first().click()
  page.setDefaultTimeout(12000)
  await page.goto(siteUrl)
  await page.locator('.identity').waitFor()
  // The usual dev, preview and offline URLs must all open the same homepage.
  assert.equal(await page.locator('.hero .stage').count(), 1, 'Expected the original seated scene')
  assert.equal(await page.locator('.arrival,.arrival-stage,.hero video').count(), 0)
  await page.waitForFunction(() => {
    const frames = [...document.querySelectorAll('.stage img')]
    return (
      frames.length === 3 &&
      frames.every((img) => img.naturalWidth === 1672 && img.naturalHeight === 941)
    )
  })
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('.work-item').count(), 2)
  await click('.theme')
  await page.reload()
  await page.waitForSelector('html[data-theme=night]')
  await click('.theme')
  await click('.hero-actions a')
  await page.waitForURL('**#work')
  await click('.work-item')
  await click('.case-intro .pill')
  await click('.gallery-choices button:nth-child(3)')
  assert.match(await page.locator('figcaption').textContent(), /AI tutor/)
  await click('.gallery .icon:last-child')
  assert.match(await page.locator('figcaption').textContent(), /Quizzes/)
  await verifyLightbox(page, {
    total: 6,
    prevLabel: 'Quizzes',
    nextLabel: 'Focus mode',
    endLabel: 'Timer',
  })
  assert.equal(await page.locator('.case-intro video[loop]').count(), 1)
  assert.equal(await page.locator('#demo .timer').count(), 0)
  await click('.poster')
  await page.waitForSelector('.binding[data-page="2"]')
  assert.equal(await page.locator('.book-link').getAttribute('href'), 'https://out-stand.vercel.app')
  await click('.book-nav button:first-child')
  await page.waitForSelector('.binding[data-page="1"]')
  await click('.next')
  await verifyLightbox(page, {
    total: 12,
    prevLabel: 'Homepage',
    nextLabel: 'Opening hours',
    endLabel: 'Trial visit',
  })
  assert.equal(await page.locator('.profitness .film video[loop]').count(), 1)
  await page.locator('#bmi-cm').fill('175')
  await page.locator('#bmi-kg').fill('70')
  await click('.bmi-submit')
  assert.equal(await page.locator('#bmi-score').textContent(), '22.9')
  assert.equal(await page.locator('.routine li').count(), 3)
  assert.equal(
    await page.locator('.bmi-visit').getAttribute('href'),
    'https://profitness-foryou.netlify.app/',
  )
  await click('.case .line-link')
  await page.waitForSelector('.work-item')
  await click('a[href="#services"]')
  await click('.services details:last-child summary')
  assert(await page.locator('.services details:last-child').evaluate((x) => x.open))
  await click('#services .project-action')
  await page.waitForSelector('#contact-name:focus', { state: 'attached', timeout: 3000 })
  assert.equal(await page.locator('#contact-subject').inputValue(), 'Project enquiry')
  const contactCheck = await page.evaluate(() => {
    const html = document.documentElement.innerHTML
    const form = document.querySelector('#contact form.contact-form')
    const hp = document.querySelector('#contact-company')
    const inputs = [...form.querySelectorAll('input, textarea')]
    const fallbackLinks = [...form.querySelectorAll('.contact-fallback a')].map((a) => ({
      href: a.href,
      target: a.target,
      rel: a.rel,
    }))
    return {
      hasEmail: html.includes('shawshantanu69@gmail.com'),
      gmailLinks: document.querySelectorAll('a[href*="mail.google.com"], a[href^="mailto:"]').length,
      allNoTranslate: inputs.every((el) => el.getAttribute('translate') === 'no'),
      hpHidden: hp?.closest('.contact-hp')?.getAttribute('aria-hidden') === 'true',
      hpTabIndex: hp?.tabIndex,
      hpAutoComplete: hp?.getAttribute('autoComplete') || hp?.getAttribute('autocomplete'),
      hasRequired:
        Boolean(document.querySelector('#contact-name[required][maxlength="100"]')) &&
        Boolean(document.querySelector('#contact-email[required][type="email"][maxlength="160"]')) &&
        Boolean(document.querySelector('#contact-subject[maxlength="150"]')) &&
        Boolean(
          document.querySelector('#contact-message[required][minlength="10"][maxlength="2500"]'),
        ),
      fallbackLinks,
    }
  })
  assert.equal(contactCheck.hasEmail, false, 'Email must not appear in DOM')
  assert.equal(contactCheck.gmailLinks, 0, 'No Gmail or mailto links allowed')
  assert.equal(contactCheck.allNoTranslate, true, 'All contact fields need translate="no"')
  assert.equal(contactCheck.hpHidden, true, 'Honeypot container must be aria-hidden')
  assert.equal(contactCheck.hpTabIndex, -1, 'Honeypot must have tabIndex -1')
  assert.equal(contactCheck.hpAutoComplete, 'off', 'Honeypot must disable autocomplete')
  assert.equal(contactCheck.hasRequired, true, 'Contact fields must enforce length constraints')
  if (contactCheck.fallbackLinks.length) {
    assert.deepEqual(
      contactCheck.fallbackLinks.map((l) => l.href),
      ['https://www.linkedin.com/in/shantanu-shaw-', 'https://github.com/Shantanu-tech882'],
    )
    assert(contactCheck.fallbackLinks.every((l) => l.target === '_blank' && /noopener/.test(l.rel) && /noreferrer/.test(l.rel)))
  }
  await click('.resume-link')
  await page.waitForSelector('.cv')
  assert.equal(
    await page.evaluate(() => document.documentElement.innerHTML.includes('shawshantanu69@gmail.com')),
    false,
    'Email must not appear on résumé DOM',
  )
  assert.equal(
    await page.locator('a[href*="mail.google.com"], a[href^="mailto:"]').count(),
    0,
    'No Gmail or mailto links allowed on résumé',
  )
  const pdf = await page.pdf({ preferCSSPageSize: true })
  assert.equal(
    pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,
    1,
    'Expected one résumé page',
  )
  await click('.cv-actions a')
  const interactive = await verifyValley(page)
  await click('.endline a[href="#top"]')
  await page.setViewportSize({ width: 375, height: 812 })
  for (const [saved, label] of [
    ['hi', 'मेरे बारे में'],
    ['bn', 'আমার সম্পর্কে'],
    ['en', 'About me'],
  ]) {
    await click('.lang-btn')
    await click('.lang-row[data-lang="' + saved + '"]')
    await page.waitForSelector('html[lang="' + saved + '"]')
    assert.equal((await page.locator('header nav a[href="#about"]').textContent()).trim(), label)
    await page.reload()
    await page.waitForSelector('html[lang="' + saved + '"]')
    assert.equal(await page.evaluate(() => localStorage.getItem('ss-language')), saved)
  }
  assert.deepEqual(
    (await page.locator('header nav a').allTextContents()).map((label) => label.trim()),
    ['Home', 'About me', 'Work', 'Achievement', 'Services', 'Beyond Code', 'Contact', 'Résumé'],
  )
  assert.deepEqual(
    await page
      .locator('main > section,footer')
      .evaluateAll((nodes) => nodes.map((el) => el.id || 'top')),
    ['top', 'about', 'work', 'achievement', 'services', 'beyond', 'contact'],
  )
  await click('.tools .mobile-only')
  await click('nav [href="#work"]')
  await click('.work-item:nth-child(2)')
  for (const [width, height] of [
    [320, 644],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [hash, selector] of [
      ['#/profitness', '.case.profitness'],
      ['#/outstand', '.case.outstand'],
      ['#top', '.identity'],
    ]) {
      await page.evaluate((hash) => {
        location.hash = hash
      }, hash)
      await page.waitForSelector(selector)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert(overflow <= 1, 'Horizontal overflow on ' + hash + ' at ' + width + 'px')
      const headerCheck = await page.evaluate(() => {
        const brand = document.querySelector('.brand').getBoundingClientRect()
        const tools = document.querySelector('.tools').getBoundingClientRect()
        const nav = document.querySelector('header nav')
        const navRect =
          nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null
        return {
          brandLeft: brand.left,
          brandRight: brand.right,
          toolsLeft: tools.left,
          toolsRight: tools.right,
          navLeft: navRect ? navRect.left : null,
          navRight: navRect ? navRect.right : null,
          innerWidth,
        }
      })
      assert(headerCheck.brandLeft >= -1, 'Brand clipped left at ' + width + 'px')
      assert(
        headerCheck.toolsRight <= headerCheck.innerWidth + 1,
        'Tools clipped right at ' + width + 'px',
      )
      assert(
        headerCheck.brandRight <= headerCheck.toolsLeft - 4,
        'Brand overlaps tools at ' + width + 'px',
      )
      if (headerCheck.navLeft !== null) {
        assert(
          headerCheck.brandRight <= headerCheck.navLeft - 4,
          'Brand overlaps nav at ' + width + 'px',
        )
        assert(
          headerCheck.navRight <= headerCheck.toolsLeft - 4,
          'Nav overlaps tools at ' + width + 'px',
        )
      }
      if (hash === '#/profitness' || hash === '#/outstand') {
        await click(width === 390 ? '.gallery-hint' : '.gallery-open')
        const lb = page.locator('dialog.lightbox[open]')
        await lb.waitFor()
        await page.waitForFunction(() => {
          const img = document.querySelector('dialog.lightbox[open] .lightbox-media img')
          return Boolean(img && img.complete && img.naturalWidth > 0)
        })
        const fit = await lb.locator('.lightbox-media img').evaluate((img) => {
          const r = img.getBoundingClientRect()
          const nav = document.documentElement.scrollWidth - innerWidth
          return {
            nav,
            inView:
              r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
            natRatio: img.naturalWidth / img.naturalHeight,
            renRatio: r.width / r.height,
          }
        })
        assert(fit.nav <= 1, 'Lightbox overflow on ' + hash + ' at ' + width + 'px')
        assert(fit.inView, 'Lightbox image clipped on ' + hash + ' at ' + width + 'px')
        assert(
          Math.abs(fit.natRatio - fit.renRatio) / fit.natRatio < 0.02,
          'Lightbox ratio off on ' + hash,
        )
        if (width <= 390) {
          await lb.locator('.lightbox-bottom button:last-child').click()
          assert.match(await lb.locator('.lightbox-count').textContent(), /^2 \/ /)
        }
        await page.keyboard.press('Escape')
        await page.locator('dialog.lightbox').waitFor({ state: 'detached' })
      }
    }
  }
  await verifyBrand(browser, siteUrl)
  assert.deepEqual(errors, [])
  console.log(
    'Passed navigation, theme, language switching, demos, galleries, brand, résumé, layout and valley (' +
      (interactive ? 'WebGL' : 'static fallback') +
      ').',
  )
} finally {
  await browser.close()
  if (server) await new Promise((res) => server.close(res))
}
