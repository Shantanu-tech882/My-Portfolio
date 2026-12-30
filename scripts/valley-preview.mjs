// Bundle the real game with its existing styles. No portfolio video data or network requests.
import { build } from 'esbuild'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(root, 'dist/Shantanu-Dream-Valley.html')
const result = await build({
  stdin: {
    resolveDir: root,
    loader: 'tsx',
    contents: `
  import {useState} from 'react'
  import {createRoot} from 'react-dom/client'
  import './src/style.css'
  import './src/cases.css'
  import {Valley} from './src/Valley'
  import {Mountain,ArrowUpRight} from 'lucide-react'
  function Preview(){
    const [running,start]=useState(true)
    const [night,light]=useState(false)
    const toggle=()=>{document.documentElement.dataset.theme=night?'day':'night';light(!night)}
    return <>
      <main id="beyond" className="beyond">
        <div className="land night-land" /><div className="land day-land" />
        <div className="container">
         <div className="eyebrow">Shantanu Shaw &nbsp; / &nbsp; Beyond Code</div>
         <h2>Dream Valley</h2>
         <p>Follow the river to North Landing and drive the winding trail to Sunset Point.</p>
         <button autoFocus className="pill" aria-haspopup="dialog" onClick={()=>start(true)}><Mountain size={19}/>Explore the valley<ArrowUpRight size={17}/></button>
        </div>
      </main>
      {running&&<Valley dark={night} toggleTheme={toggle} close={()=>start(false)}/>}
    </>
  }
  createRoot(document.getElementById('root')).render(<Preview/>)
 `,
  },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  outdir: 'offline',
  minify: true,
  jsx: 'automatic',
  loader: { '.webp': 'dataurl', '.woff2': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const data = (ext) => result.outputFiles.find((file) => file.path.endsWith(ext)).text
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#071321"><title>Dream Valley · Shantanu Shaw</title><style>' +
  data('.css') +
  'main.beyond{min-height:100vh;min-height:100dvh;display:flex;align-items:center}</style></head><body><div id="root"></div><script>' +
  data('.js').replace(/<\/script/gi, '<\\/script') +
  '</script></body></html>'
await mkdir(dirname(output), { recursive: true })
await writeFile(output, html)
console.log('Built', output, Buffer.byteLength(html), 'bytes')
