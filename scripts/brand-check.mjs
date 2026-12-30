import assert from 'node:assert/strict'

async function readBrand(page) {
  return page.evaluate(() => {
    const brand = document.querySelector('.brand')
    const first = brand.querySelector('.first')
    const second = brand.querySelector('.second')
    const b1 = first.querySelector('b')
    const b2 = second.querySelector('b')
    const rb = brand.getBoundingClientRect()
    const r1 = b1.getBoundingClientRect()
    const r2 = second.getBoundingClientRect()
    const tools = document.querySelector('.tools').getBoundingClientRect()
    const nav = document.querySelector('header nav')
    const navRect = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null
    const revealedRight = Math.max(r1.right, r2.right)
    const revealedLeft = first.getBoundingClientRect().left
    const outline = getComputedStyle(brand)
    return {
      hasUnfold: brand.classList.contains('unfold'),
      focused: document.activeElement === brand,
      focusVisible: brand.matches(':focus-visible'),
      outlineStyle: outline.outlineStyle,
      outlineWidth: parseFloat(outline.outlineWidth),
      b1Opacity: Number(getComputedStyle(b1).opacity),
      b2Opacity: Number(getComputedStyle(b2).opacity),
      b1Clip: getComputedStyle(b1).clipPath,
      b2Clip: getComputedStyle(b2).clipPath,
      firstTransform: getComputedStyle(first).transform,
      secondTransform: getComputedStyle(second).transform,
      brandRect: { left: rb.left, right: rb.right, top: rb.top, bottom: rb.bottom },
      revealedLeft,
      revealedRight,
      toolsLeft: tools.left,
      navLeft: navRect ? navRect.left : null,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }
  })
}

async function waitForBrandState(page, revealed, timeout = 3000) {
  await page.waitForFunction(
    (wantOpen) => {
      const brand = document.querySelector('.brand')
      const b = [...brand.querySelectorAll('b')]
      const first = getComputedStyle(brand.querySelector('.first')).transform
      const second = getComputedStyle(brand.querySelector('.second')).transform
      const wordsReady = b.every((el) => {
        const op = Number(getComputedStyle(el).opacity)
        const clip = getComputedStyle(el).clipPath
        return wantOpen ? op > 0.9 && clip === 'inset(0px)' : op === 0 && clip.includes('100%')
      })
      const posReady = wantOpen
        ? first === 'matrix(0.78, 0, 0, 0.78, -7, 0)' && second === 'matrix(0.78, 0, 0, 0.78, 69, 0)'
        : first === 'matrix(1, 0, 0, 1, 0, -4)' && second === 'matrix(1, 0, 0, 1, 16, 7)'
      return wordsReady && posReady
    },
    revealed,
    { timeout },
  )
  return readBrand(page)
}

function assertFolded(state, label) {
  assert.equal(state.b1Opacity, 0, `${label}: expected first word hidden`)
  assert.equal(state.b2Opacity, 0, `${label}: expected second word hidden`)
  assert.match(state.b1Clip, /100%/, `${label}: expected first word clipped`)
  assert.match(state.b2Clip, /100%/, `${label}: expected second word clipped`)
  assert.equal(state.firstTransform, 'matrix(1, 0, 0, 1, 0, -4)', `${label}: first transform`)
  assert.equal(state.secondTransform, 'matrix(1, 0, 0, 1, 16, 7)', `${label}: second transform`)
}

function assertRevealed(state, label) {
  assert(state.b1Opacity > 0.9, `${label}: expected first word visible (${state.b1Opacity})`)
  assert(state.b2Opacity > 0.9, `${label}: expected second word visible (${state.b2Opacity})`)
  assert.equal(state.b1Clip, 'inset(0px)', `${label}: expected first word unclipped`)
  assert.equal(state.b2Clip, 'inset(0px)', `${label}: expected second word unclipped`)
  assert.equal(
    state.firstTransform,
    'matrix(0.78, 0, 0, 0.78, -7, 0)',
    `${label}: unfolded first transform`,
  )
  assert.equal(
    state.secondTransform,
    'matrix(0.78, 0, 0, 0.78, 69, 0)',
    `${label}: unfolded second transform`,
  )
  assert(state.revealedLeft >= -1, `${label}: revealed name clips left (${state.revealedLeft})`)
  assert(
    state.revealedRight <= state.toolsLeft - 4,
    `${label}: revealed name overlaps tools (${state.revealedRight} vs ${state.toolsLeft})`,
  )
  if (state.navLeft !== null) {
    assert(
      state.revealedRight <= state.navLeft - 4,
      `${label}: revealed name overlaps nav (${state.revealedRight} vs ${state.navLeft})`,
    )
  }
  assert(state.overflow <= 1, `${label}: horizontal overflow ${state.overflow}px`)
}

export async function verifyBrand(browser, url) {
  // 1. Touch emulation with motion enabled at 320x644 and 390x844 (sticky-hover regression + restart).
  for (const [width, height] of [
    [320, 644],
    [390, 844],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'no-preference',
    })
    const page = await ctx.newPage()
    await page.goto(url)
    await page.locator('.identity').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assertFolded(await readBrand(page), `touch ${width} initial`)

    await page.locator('.brand').tap()
    await page.waitForTimeout(900)
    const during = await readBrand(page)
    assert(during.hasUnfold, `touch ${width} should have .unfold during reveal`)
    assertRevealed(during, `touch ${width} after 0.9s`)

    // Wait 3.7s total after tap: .unfold AND rendered letters must both be folded back.
    await page.waitForTimeout(2800)
    const after = await readBrand(page)
    assert.equal(after.hasUnfold, false, `touch ${width} should clear .unfold`)
    assertFolded(after, `touch ${width} after 3.7s`)

    // Second tap restarts the 2.4s timer.
    await page.locator('.brand').tap()
    await page.waitForTimeout(1400)
    await page.locator('.brand').tap()
    await page.waitForTimeout(1500)
    assertRevealed(await readBrand(page), `touch ${width} restarted timer still open`)
    await page.waitForTimeout(2200)
    assertFolded(await readBrand(page), `touch ${width} restarted timer folded back`)

    // Both mobile controls remain accessible after tapping the brand.
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en')
    await page.locator('.lang-btn').tap()
    await page.waitForSelector('.lang-popup[open]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.lang-btn:focus')
    await page.locator('.tools .mobile-only').tap()
    await page.waitForSelector('header.expanded')
    await page.locator('.tools .mobile-only').tap()
    await page.waitForSelector('header:not(.expanded)')
    await ctx.close()
  }

  // 2. Hybrid device: touch tap folds cleanly, then real mouse hover & leave still work.
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      hasTouch: true,
      reducedMotion: 'no-preference',
    })
    const page = await ctx.newPage()
    await page.goto(url)
    await page.locator('.identity').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.brand').tap()
    await page.waitForTimeout(900)
    assertRevealed(await readBrand(page), 'hybrid after tap')
    await page.waitForTimeout(2800)
    assertFolded(await readBrand(page), 'hybrid 3.7s after tap')
    const box = await page.locator('.brand').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    assertRevealed(await waitForBrandState(page, true), 'hybrid mouse hover after touch')
    await page.mouse.move(720, 450)
    assertFolded(await waitForBrandState(page, false), 'hybrid mouse leave after touch')
    await ctx.close()
  }

  // 3. Mouse sweep across revealed letters, both themes, 4 widths (default English).
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const page = await ctx.newPage()
    await page.goto(url)
    await page.locator('.identity').waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of [
      [320, 644],
      [390, 844],
      [768, 1024],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height })
      for (const theme of ['day', 'night']) {
        const isNight = await page.evaluate(() => document.documentElement.dataset.theme === 'night')
        if ((theme === 'night') !== isNight) {
          await page.locator('.theme').click()
          await page.waitForSelector(`html[data-theme="${theme}"]`)
        }
        const box = await page.locator('.brand').boundingBox()
        const midY = box.y + box.height / 2
        await page.mouse.move(box.x + box.width * 0.4, midY)
        const revealed = await waitForBrandState(page, true)
        assertRevealed(revealed, `mouse ${width} ${theme} on SS`)
        // Sweep from SS across "hantanu", inter-word gap, and "haw".
        for (const frac of [0.45, 0.72, 0.92]) {
          const x = revealed.revealedLeft + (revealed.revealedRight - revealed.revealedLeft) * frac
          await page.mouse.move(x, midY)
          await page.waitForTimeout(80)
          assertRevealed(await readBrand(page), `mouse ${width} ${theme} sweep ${frac}`)
        }
        await page.mouse.move(width * 0.5, height * 0.5)
        assertFolded(await waitForBrandState(page, false), `mouse ${width} ${theme} leave`)
      }
    }

    // 4. Keyboard focus, visible ring, no blur, Enter home link.
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en')
    await page.evaluate(() => {
      location.hash = '#/outstand'
    })
    await page.waitForSelector('.case.outstand')
    await page.keyboard.press('Tab') // Skip link or focused main -> move deterministically to brand.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.locator('.skip').focus()
    await page.keyboard.press('Tab')
    const focused = await waitForBrandState(page, true)
    assert(focused.focused && focused.focusVisible, 'keyboard Tab should focus-visible .brand')
    assert(
      focused.outlineStyle !== 'none' && focused.outlineWidth >= 2,
      `keyboard focus outline missing (${focused.outlineStyle} ${focused.outlineWidth}px)`,
    )
    await page.waitForTimeout(2600)
    const stillFocused = await readBrand(page)
    assert(stillFocused.focused, 'keyboard focus must not be blurred')
    assertRevealed(stillFocused, 'keyboard focus stays revealed')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.identity')
    await page.waitForURL('**#top')
    await page.locator('.skip').focus()
    await page.keyboard.press('Tab')
    assertRevealed(await waitForBrandState(page, true), 'keyboard focus on home')
    await page.keyboard.press('Tab')
    // Allow the 2.4 second reveal and closing transition to complete on slower machines.
    assertFolded(await waitForBrandState(page, false, 4000), 'keyboard blur folds back')
    await ctx.close()
  }

  // 5. Reduced motion: still reveals on touch/mouse/keyboard and folds back cleanly.
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    })
    const page = await ctx.newPage()
    await page.goto(url)
    await page.locator('.identity').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.brand').tap()
    assertRevealed(await waitForBrandState(page, true, 500), 'reduced-motion tap reveal')
    await page.waitForTimeout(2600)
    assertFolded(await waitForBrandState(page, false, 500), 'reduced-motion tap fold')
    await ctx.close()
  }
}
