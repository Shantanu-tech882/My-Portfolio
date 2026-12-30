import assert from 'node:assert/strict'

// The scene can stop drawing and still keep scheduling frames. Watch the
// callbacks themselves, including in the minified, single-file preview.
async function checkContextLoss(page) {
  const result = await page.evaluate(async () => {
    const canvas = document.querySelector('.valley-view canvas')
    const original = window.requestAnimationFrame
    const counts = new Map()
    window.requestAnimationFrame = function (callback) {
      counts.set(callback, (counts.get(callback) ?? 0) + 1)
      return original.call(window, callback)
    }
    async function sample() {
      counts.clear()
      for (let i = 0; i < 5; i++) await new Promise((resolve) => original.call(window, resolve))
      return [...counts].filter(([, count]) => count >= 3).map(([callback]) => callback)
    }
    try {
      const running = await sample()
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
      const afterLoss = await sample()
      return {
        observed: running.length,
        stillRunning: afterLoss.filter((callback) => running.includes(callback)).length,
      }
    } finally {
      window.requestAnimationFrame = original
    }
  })
  assert(result.observed > 0, 'Expected an active animation before context loss')
  assert.equal(result.stillRunning, 0, 'Valley kept requesting frames after context loss')
  await page.locator('.valley-view[hidden]').waitFor({ state: 'attached' })
  assert.equal(await page.locator('.valley-controls, .valley canvas').count(), 0)
}

export async function verifyValley(page) {
  const opener = page.locator('.beyond button')
  const dialog = page.locator('dialog.valley')
  async function open() {
    await opener.click()
    await dialog.waitFor()
    await dialog.locator('.valley-controls, .valley-view[hidden]').waitFor({
      state: 'attached',
      timeout: 30000,
    })
    return (await dialog.locator('.valley-controls').count()) === 1
  }
  async function checkClosed() {
    await dialog.waitFor({ state: 'detached' })
    await page.waitForSelector('.beyond button:focus', { state: 'attached', timeout: 3000 })
  }

  const interactive = await open()
  if (interactive) {
    await dialog.locator('.valley-controls button:last-child').click()
    await dialog.locator('.valley-guide .guide-actions button').first().click()
  }
  await dialog.locator('.valley-top button:first-of-type').click()
  await page.keyboard.press('Escape')
  await checkClosed()

  assert.equal(await open(), interactive, 'Reopening the valley changed its rendering mode')
  if (interactive) {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await checkContextLoss(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
  await dialog.locator('.valley-top button:last-of-type').click()
  await checkClosed()
  assert.equal(await open(), interactive, 'A fresh visit should recover after context loss')
  await page.keyboard.press('Escape')
  await checkClosed()
  return interactive
}
