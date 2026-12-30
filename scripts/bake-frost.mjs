// Optional. Precompute the two cold-weather materials from the original stage textures.
// This keeps millions of noise evaluations off visitors' phones. Run from the project root.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const script = await build({
  entryPoints: ['scripts/frost.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'materials',
  loader: { '.webp': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: script.outputFiles[0].text })
  const frames = await Promise.all(
    ['day', 'night'].map(
      async (key) =>
        'data:image/webp;base64,' + (await readFile('src/assets/' + key + '.webp')).toString('base64'),
    ),
  )
  for (const i of [0, 1]) {
    const texture = await page.evaluate(
      async ({ frames, i }) => {
        const images = await Promise.all(
          frames.map(async (url) => {
            const img = new Image()
            img.src = url
            await img.decode()
            return img
          }),
        )
        return materials.frost(images[i], Boolean(i), images[1]).toDataURL('image/webp', 0.91)
      },
      { frames, i },
    )
    if (!texture.startsWith('data:image/webp;')) throw Error('Cannot encode the winter texture')
    const file = 'src/assets/ice-' + (i ? 'night' : 'day') + '.webp'
    await writeFile(file, Buffer.from(texture.split(',')[1], 'base64'))
    console.log(file, texture.length)
  }
} finally {
  await browser.close()
}
