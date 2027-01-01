// Inspect the release with scripting both off and on. This stays local.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const origin = 'https://shantanu-portfolio-in.pages.dev'
const routes = ['/', '/projects/outstand', '/projects/pro-fitness-gym', '/resume']
const sitemap = await readFile('dist/sitemap.xml', 'utf8')
assert.deepEqual(
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]),
  routes.map((path) => origin + path),
)
assert.ok((await readFile('dist/robots.txt', 'utf8')).includes('Sitemap: ' + origin + '/sitemap.xml'))
assert.match(await readFile('dist/404.html', 'utf8'), /name="robots" content="noindex"/)

const icon = await readFile('dist/favicon.svg', 'utf8')
assert.ok(icon.includes('<svg'))
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: process.env.BROWSER_CHANNEL || 'chrome' },
)
const server = await preview({
  configFile: false,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 4179 },
})
const base = server.resolvedUrls.local[0]
const failures = []
const signatures = new Map()
const headings = ['Shantanu Shaw', 'OUT-STAND', 'Pro Fitness Gym', 'Shantanu Shaw']
const covers = new Set()
async function inspect(p, path) {
  const signature = await p.evaluate(() => {
    const value = (selector) => document.querySelector(selector)?.content
    return {
      title: document.title,
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      description: value('meta[name=description]'),
      ogTitle: value('meta[property="og:title"]'),
      ogURL: value('meta[property="og:url"]'),
      image: value('meta[property="og:image"]'),
      twitter: value('meta[name="twitter:image"]'),
      schema: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
      h1: document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').trim(),
    }
  })
  assert.equal(signature.canonical, origin + path)
  assert.equal(signature.ogURL, signature.canonical)
  assert.equal(signature.ogTitle, signature.title)
  assert.equal(signature.schema.url, signature.canonical)
  assert.equal(signature.schema.description, signature.description)
  assert.ok(signature.description.length > 50)
  assert.equal(signature.image, signature.twitter)
  assert.ok(signature.image.startsWith(origin + '/social/'))
  assert.ok(signature.h1.includes(headings[routes.indexOf(path)]), signature.h1)
  for (const selector of [
    'h1',
    'head title',
    'link[rel="canonical"]',
    'meta[name=description]',
    'script[type="application/ld+json"]',
  ])
    assert.equal(await p.locator(selector).count(), 1, selector)
  assert.equal(await p.locator('a[href^="#/"],meta[name=robots][content*="noindex"]').count(), 0)
  if (signatures.has(path)) assert.deepEqual(signature, signatures.get(path))
  signatures.set(path, signature)
  covers.add(signature.image)
}
try {
  for (const javaScriptEnabled of [false, true]) {
    const p = await browser.newPage({
      javaScriptEnabled,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(10000)
    p.on('pageerror', (err) => failures.push(err.message))
    p.on('console', (msg) => {
      if (msg.type() === 'error' && /React|hydrat/i.test(msg.text())) failures.push(msg.text())
    })
    p.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) failures.push(r.url())
    })
    // Never send form data or call Turnstile from this check.
    await p.route('https://**/*', (r) => r.abort())
    for (const path of routes) {
      const res = await p.goto(new URL(path, base).href)
      assert.equal(res.status(), 200)
      if (javaScriptEnabled) await p.waitForSelector('html[data-theme=day]')
      await p.evaluate(() => document.fonts.ready)
      await inspect(p, path)
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
        false,
        path,
      )
      if (path === '/') {
        for (const href of routes.slice(1))
          assert.ok(await p.locator(`a[href="${href}"]`).count(), href)
        assert.equal(await p.locator('video').count(), 0)
        assert.equal(
          await p.evaluate(() =>
            performance.getEntriesByType('resource').some((e) => /\.mp4$|valley-scene-/.test(e.name)),
          ),
          false,
        )
      }
      if (path.startsWith('/projects/')) assert.equal(await p.locator('video[loop]').count(), 1)
    }
    if (!javaScriptEnabled) {
      assert.equal(new Set([...signatures.values()].map((v) => v.title)).size, 4)
      assert.equal(new Set([...signatures.values()].map((v) => v.description)).size, 4)
      assert.equal(covers.size, 3)
      for (const url of covers) {
        const local = new URL(new URL(url).pathname, base)
        const response = await p.request.get(local.href)
        assert.equal(response.headers()['content-type'], 'image/jpeg')
      }
    } else {
      for (const [index, target] of [
        [1, 'outstand'],
        [2, 'profitness'],
        [2, 'powerhouse'],
        [3, 'resume'],
      ]) {
        await p.goto(base + '#/' + target)
        await p.waitForURL(base + routes[index].slice(1))
        await p.waitForFunction(
          (s) => document.querySelector('link[rel=canonical]').href === s,
          origin + routes[index],
        )
        await inspect(p, routes[index])
      }
      await p.locator('.cv-actions a').first().click()
      await p.waitForSelector('.work-item')
      await p.locator('.work-item').first().click()
      await p.waitForSelector('.case.outstand')
      await inspect(p, routes[1])
      await p.locator('.next').click()
      await p.waitForSelector('.case.profitness')
      await inspect(p, routes[2])
      await p.goBack()
      await p.waitForSelector('.case.outstand')
      await inspect(p, routes[1])
      await p.goForward()
      await p.waitForSelector('.case.profitness')
      await inspect(p, routes[2])
    }
    await p.close()
    console.log('Checked four routes with JavaScript', javaScriptEnabled ? 'enabled' : 'disabled')
  }
  assert.deepEqual(failures, [])
  console.log('Passed canonical URLs, metadata, social cards, crawlable links, redirects and history.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
