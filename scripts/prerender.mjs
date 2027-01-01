// Render with the same Vite asset URLs as the browser build. No browser,
// external API or runtime server is needed on Cloudflare Pages.
import { build } from 'vite'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'

const scratch = await mkdtemp(resolve('node_modules/.portfolio-render-'))
try {
  await build({
    logLevel: 'warn',
    build: {
      ssr: 'scripts/render.tsx',
      outDir: scratch,
      copyPublicDir: false,
      rollupOptions: { output: { entryFileNames: 'render.mjs' } },
    },
  })
  const { render, pages, pageIds, origin } = await import(
    pathToFileURL(resolve(scratch, 'render.mjs')).href
  )
  const template = await readFile('dist/index.html', 'utf8')
  // Two Pages projects build main. Only verify the primary project's homepage.
  const host = new URL(origin).hostname
  const deployHost = process.env.CF_PAGES_URL && new URL(process.env.CF_PAGES_URL).hostname
  const verifyPortfolio =
    process.env.CF_PAGES_BRANCH === 'main' && (deployHost === host || deployHost?.endsWith(`.${host}`))
  const verificationTag =
    '<meta name="google-site-verification" content="SKrB1uDI9rm8Din3e81Pnkolq0ZqtbiNLQuAJPTfJ2g" />'
  const slot = '<div id="root"></div>'
  if (!template.includes(slot)) throw new Error('Cannot find the empty React root in dist/index.html')
  const locs = []
  for (const id of pageIds) {
    const { head, body, season } = render(id)
    const { path } = pages[id]
    const verification = verifyPortfolio && path === '/' ? verificationTag : ''
    const html = template
      .replace(/<title>.*?<\/title>/, '')
      .replace(/<meta name="description"[^>]*>/, '')
      .replace('</head>', () => head + verification + '\n</head>')
      .replace(slot, () => `<div id="root" data-page="${id}" data-season="${season}">${body}</div>`)
    const filename = resolve('dist', path === '/' ? 'index.html' : path.slice(1) + '.html')
    await mkdir(dirname(filename), { recursive: true })
    await writeFile(filename, html)
    locs.push(`  <url><loc>${origin}${path}</loc></url>`)
  }
  await writeFile(
    'dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.join('\n')}
</urlset>
`,
  )
  await writeFile(
    'dist/robots.txt',
    `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`,
  )
  console.log('Pre-rendered', pageIds.length, 'pages and generated sitemap.xml and robots.txt')
} finally {
  await rm(scratch, { recursive: true, force: true })
}
