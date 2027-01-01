// Bundle the actual Vite entry and its assets for file:// review, with no server.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const inline = (source) => '<script>' + source.replace(/<\/script/gi, '<\\/script') + '</script>'

export async function writePreview(...targets) {
  const template = await readFile(resolve(root, 'index.html'), 'utf8')
  const entry = template.match(/<script type="module" src="\/([^"]+)"><\/script>/)
  if (!entry) throw new Error('Missing site entry in index.html')
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: [entry[1]],
    bundle: true,
    write: false,
    minify: true,
    outdir: 'offline',
    target: 'es2022',
    format: 'iife',
    jsx: 'automatic',
    loader: {
      '.webp': 'dataurl',
      '.pdf': 'dataurl',
      '.docx': 'dataurl',
      '.jpg': 'dataurl',
      '.woff2': 'dataurl',
      '.png': 'dataurl',
      '.mp4': 'dataurl',
      '.svg': 'dataurl',
    },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.DEV': 'false',
      'import.meta.env.VITE_TURNSTILE_SITE_KEY': '""',
    },
  })
  const output = (ext) => bundle.outputFiles.find((f) => f.path.endsWith(ext)).text
  const theme = await readFile(resolve(root, 'public/theme-init.js'), 'utf8')
  const icon = await readFile(resolve(root, 'public/favicon.svg'), 'utf8')
  const html = template
    .replace('href="/favicon.svg"', () => 'href="data:image/svg+xml,' + encodeURIComponent(icon) + '"')
    .replace(/<link rel="preload" as="font"[^>]*>/, '')
    .replace('<script src="/theme-init.js"></script>', () => inline(theme))
    .replace('</head>', () => '<style>' + output('.css') + '</style></head>')
    .replace(entry[0], () => inline(output('.js')))
  for (const filename of targets) {
    await mkdir(dirname(filename), { recursive: true })
    await writeFile(filename, html)
    console.log('Built', filename, Buffer.byteLength(html), 'bytes')
  }
}
