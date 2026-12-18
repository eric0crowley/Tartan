// Build the self-contained single-file offline bundle (`out/offline/index.html`
// and `../tehran-flight-offline.html`) using esbuild in < 2 seconds with low RAM.
import * as esbuild from 'esbuild'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

if (!existsSync('out/pack.bin')) throw Error('Run npm run pack to prepare the scene.')
const hasMp3 = ['rooftops', 'crossings'].every(n => existsSync(`out/sound/${n}.mp3`))
const hasAdpcm = ['rooftops', 'crossings'].every(n => existsSync(`out/sound/${n}.adpcm`))
if (!hasMp3 && !hasAdpcm) throw Error('Run npm run sound:offline or npm run sound first.')
const audioExt = hasMp3 ? 'mp3' : 'adpcm'

const offlineStubsPlugin = {
  name: 'swing-offline-stubs',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, args => ({
      path: resolve(args.resolveDir, args.path.slice(0, -4)),
      namespace: 'raw-text',
    }))
    build.onLoad({ filter: /.*/, namespace: 'raw-text' }, args => ({
      contents: readFileSync(args.path, 'utf8'),
      loader: 'text',
    }))
    build.onLoad({ filter: /@fontsource[/\\].*\.css$/ }, args => ({
      contents: readFileSync(args.path, 'utf8').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/gi, ''),
      loader: 'css',
    }))
    build.onLoad({ filter: /[/\\]src[/\\]sound-urls\.js$/ }, () => ({
      contents: 'export const musicUrl = ""; export const cityUrl = "";',
      loader: 'js',
    }))
    build.onLoad({ filter: /[/\\]src[/\\]world[/\\]worker-factory\.js$/ }, () => ({
      contents: 'export function createWorkshopWorker() { return null; }',
      loader: 'js',
    }))
  },
}

const define = {
  __SCENE_PARTS__: '[]',
  __CAPTURE__: 'false',
  __EDGE__: 'false',
  __OFFLINE__: 'true',
  __SITE__: JSON.stringify({ origin: 'https://tartan.local', title: 'تارتن: طلوعی جدید' }),
  __PLAY_ORIGIN__: '""',
  __SIGNUP__: 'false',
  __SIGNUP_URL__: '""',
}

const t0 = performance.now()
const [jsResult, baseCssResult] = await Promise.all([
  esbuild.build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'SwingCity',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    define,
    outdir: 'out/offline-tmp',
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl' },
    plugins: [offlineStubsPlugin],
  }),
  esbuild.build({
    entryPoints: ['src/screen.css'],
    bundle: true,
    write: false,
    minify: true,
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl' },
  }),
])

const jsOut = jsResult.outputFiles.find(f => f.path.endsWith('.js'))
const appCssOut = jsResult.outputFiles.find(f => f.path.endsWith('.css'))
const baseCssOut = baseCssResult.outputFiles[0]
if (!jsOut) throw Error('Missing compiled JS bundle')

const css = (baseCssOut?.text || '') + '\n' + (appCssOut?.text || '')
const js = jsOut.text.replace(/<\/script/gi, '<\\/script')

const iconB64 = readFileSync('share/icon-32.png').toString('base64')
const packB64 = readFileSync('out/pack.bin').toString('base64')
const musicB64 = readFileSync(`out/sound/rooftops.${audioExt}`).toString('base64')
const cityB64 = readFileSync(`out/sound/crossings.${audioExt}`).toString('base64')

let html = readFileSync('index.html', 'utf8')
  .replace(/<link rel="icon"[^>]*>/i, () => `<link rel="icon" href="data:image/png;base64,${iconB64}" sizes="32x32">`)
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/i, '')
  .replace(/<link rel="manifest"[^>]*>\s*/i, '')
  .replace(/<link rel="stylesheet"[^>]*>\s*/gi, '')
  .replace(/<script\b[^>]*src="[^"]*"[^>]*><\/script>\s*/gi, '')
  .replace('</head>', () => `<style>${css}</style>\n</head>`)
  .replace('</body>', () =>
    `<script id="swing-pack" type="application/octet-stream">${packB64}</script>\n` +
    `<script id="swing-audio-music" type="application/octet-stream">${musicB64}</script>\n` +
    `<script id="swing-audio-city" type="application/octet-stream">${cityB64}</script>\n` +
    `<script>${js}</script>\n</body>`)

mkdirSync('out/offline', { recursive: true })
writeFileSync('out/offline/index.html', html)
const outRoot = resolve(process.env.TARTAN_OFFLINE_OUT || resolve('..', 'tartan-new-dawn.html'))
mkdirSync(dirname(outRoot), { recursive: true })
writeFileSync(outRoot, html)
console.log(
  'Built offline HTML:', (html.length / 1024 / 1024).toFixed(2), 'MiB',
  '(JS:', (js.length / 1024).toFixed(0), 'KiB, CSS:', (css.length / 1024).toFixed(0), 'KiB)',
  'in', Math.round(performance.now() - t0), 'ms ->', outRoot
)
