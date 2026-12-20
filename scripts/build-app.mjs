// Build the full multi-file runnable distribution in `out/build/` (compatible
// with `npm run preview` / `worker/index.js`) using esbuild cleanly inside low-RAM
// environments, with parallel module Workers, ECDH/static scene blocks, and ADPCM audio.
import * as esbuild from 'esbuild'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { framed, fullGame } from '../src/card.js'
import { originForBuild, shareMetadata } from './share-metadata.mjs'

const mode = process.argv.includes('--capture') ? 'capture' : process.argv.includes('--edge') ? 'edge' : process.argv.includes('--test') ? 'test' : 'build'
const capture = mode === 'capture'
const edge = mode === 'edge'
const outDir = `out/${mode}`

if (!existsSync('out/pack.bin')) throw Error('Run npm run pack to prepare the scene.')
const hasMp3 = ['rooftops', 'crossings'].every(n => existsSync(`out/sound/${n}.mp3`))
const hasAdpcm = ['rooftops', 'crossings'].every(n => existsSync(`out/sound/${n}.adpcm`))
if (!hasMp3 && !hasAdpcm) throw Error('Run npm run sound:offline or npm run sound first.')
const audioExt = hasMp3 ? 'mp3' : 'adpcm'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const esc = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const site = {
  origin: originForBuild(process.env.TARTAN_SITE_ORIGIN),
  title: 'تارتن: طلوعی جدید',
  description: 'A Persian-localized, third-person web-swinging game through a stylized Tehran skyline, with suit selection and aerial style scoring.',
  image: 'share/card.jpg',
  imageAlt: 'Rook swings on a line over a painted city at sunset, the sun low above the river and its bridge.',
  icon: 'share/icon',
  color: '#18152f',
  handle: process.env.TARTAN_TWITTER_HANDLE || '',
  player: { width: 1200, height: 630 },
}

const pack = readFileSync('out/pack.bin')
const slug = hash(pack).slice(0, 16)
const parts = [], step = 4 * 1024 * 1024
for (let offset = 0; offset < pack.length; offset += step) {
  parts.push({ url: `./scene/${slug}-${parts.length}`, offset, length: Math.min(step, pack.length - offset) })
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(`${outDir}/assets`, { recursive: true })
mkdirSync(`${outDir}/scene`, { recursive: true })

for (const { url, offset, length } of parts) {
  writeFileSync(`${outDir}/${url}`, pack.subarray(offset, offset + length))
}

const musicBytes = readFileSync(`out/sound/rooftops.${audioExt}`)
const cityBytes = readFileSync(`out/sound/crossings.${audioExt}`)
const musicAsset = `rooftops-${hash(musicBytes).slice(0, 8)}.${audioExt}`
const cityAsset = `crossings-${hash(cityBytes).slice(0, 8)}.${audioExt}`
writeFileSync(`${outDir}/assets/${musicAsset}`, musicBytes)
writeFileSync(`${outDir}/assets/${cityAsset}`, cityBytes)

const define = {
  __SCENE_PARTS__: JSON.stringify(parts),
  __CAPTURE__: JSON.stringify(capture),
  __EDGE__: 'false',
  __OFFLINE__: 'false',
  __SITE__: JSON.stringify({ origin: site.origin, title: site.title }),
  __PLAY_ORIGIN__: JSON.stringify(edge ? process.env.PLAY_ORIGIN || '' : ''),
  __SIGNUP__: 'false',
  __SIGNUP_URL__: '""',
}

// Build dedicated workshop worker bundle first so its hashed filename can be injected cleanly
const rawPlugin = {
  name: 'swing-raw-assets',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, args => ({
      path: resolve(args.resolveDir, args.path.slice(0, -4)),
      namespace: 'raw-text',
    }))
    build.onLoad({ filter: /.*/, namespace: 'raw-text' }, args => ({
      contents: readFileSync(args.path, 'utf8'),
      loader: 'text',
    }))
  },
}

const t0 = performance.now()
const workerRes = await esbuild.build({
  entryPoints: ['src/world/workshop-worker.js'],
  loader: { '.woff2': 'dataurl' },
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  minify: true,
  legalComments: 'none',
  define,
  plugins: [rawPlugin],
})
const workerCode = workerRes.outputFiles[0].contents
const workerAsset = `workshop-worker-${hash(workerCode).slice(0, 8)}.js`
writeFileSync(`${outDir}/assets/${workerAsset}`, workerCode)

const mainPlugin = {
  name: 'swing-app-urls',
  setup(build) {
    rawPlugin.setup(build)
    build.onLoad({ filter: /@fontsource[/\\].*\.css$/ }, args => ({
      contents: readFileSync(args.path, 'utf8').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/gi, ''),
      loader: 'css',
    }))
    build.onLoad({ filter: /[/\\]src[/\\]sound-urls\.js$/ }, () => ({
      contents:
        `export const musicUrl = new URL('./${musicAsset}', import.meta.url).href;\n` +
        `export const cityUrl = new URL('./${cityAsset}', import.meta.url).href;\n`,
      loader: 'js',
    }))
    build.onLoad({ filter: /[/\\]src[/\\]world[/\\]worker-factory\.js$/ }, () => ({
      contents: `export function createWorkshopWorker() { return new Worker(new URL('./${workerAsset}', import.meta.url), { type: 'module' }); }`,
      loader: 'js',
    }))
  },
}

const [appRes, screenRes] = await Promise.all([
  esbuild.build({
    entryPoints: ['src/main.js'],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    define,
    outdir: `${outDir}/assets`,
    assetNames: '[name]-[hash]',
    loader: { '.woff2': 'file', '.woff': 'file', '.png': 'file', '.webp': 'dataurl' },
    plugins: [mainPlugin],
  }),
  esbuild.build({
    entryPoints: ['src/screen.css'],
    bundle: true,
    write: false,
    minify: true,
  }),
])

let jsName, cssParts = [screenRes.outputFiles[0].text]
for (const f of appRes.outputFiles) {
  if (f.path.endsWith('.js')) {
    jsName = `index-${hash(f.contents).slice(0, 8)}.js`
    writeFileSync(`${outDir}/assets/${jsName}`, f.contents)
  } else if (f.path.endsWith('.css')) {
    cssParts.push(f.text)
  } else {
    writeFileSync(f.path, f.contents)
  }
}
const mergedCss = Buffer.from(cssParts.join('\n'))
const cssName = `index-${hash(mergedCss).slice(0, 8)}.css`
writeFileSync(`${outDir}/assets/${cssName}`, mergedCss)

const card = readFileSync(site.image)
const version = hash(card).slice(0, 10)
writeFileSync(`${outDir}/share.jpg`, card)

// Generate favicon & icons matching vite.config.js
const sizes = [16, 32, 48]
const imgs = sizes.map(s => readFileSync(`${site.icon}-${s}.png`))
const hdr = Buffer.alloc(6 + 16 * sizes.length)
hdr.writeUInt16LE(1, 2)
hdr.writeUInt16LE(sizes.length, 4)
let off = hdr.length
sizes.forEach((s, i) => {
  const at = 6 + 16 * i
  hdr.writeUInt8(s, at); hdr.writeUInt8(s, at + 1)
  hdr.writeUInt16LE(1, at + 4); hdr.writeUInt16LE(32, at + 6)
  hdr.writeUInt32LE(imgs[i].length, at + 8); hdr.writeUInt32LE(off, at + 12)
  off += imgs[i].length
})
writeFileSync(`${outDir}/favicon.ico`, Buffer.concat([hdr, ...imgs]))
const large = readFileSync(`${site.icon}-512.jpg`)
const draw = size => sharp(large).resize(size, size, { kernel: 'lanczos3' }).removeAlpha()
  .png({ compressionLevel: 9, palette: true, quality: 92, dither: 0.6 }).toBuffer()
writeFileSync(`${outDir}/apple-touch-icon.png`, await draw(180))
for (const size of [192, 512]) writeFileSync(`${outDir}/icon-${size}.png`, await draw(size))
writeFileSync(`${outDir}/manifest.webmanifest`, JSON.stringify({
  name: site.title, short_name: 'تارتن', start_url: '/', display: 'standalone',
  background_color: site.color, theme_color: site.color,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2) + '\n')

let html = readFileSync('index.html', 'utf8')
  .replace(/<link rel="stylesheet" href="\/src\/screen\.css">/, () => `<link rel="stylesheet" crossorigin href="./assets/${cssName}">`)
  .replace(/<script type="module" src="\/src\/main\.js"><\/script>/, () => `<script type="module" crossorigin src="./assets/${jsName}"></script>`)
  .replace('</head>', () => `${shareMetadata({...site, version})}
<style>
#poster{position:fixed;inset:0;z-index:20;display:grid;place-items:center;width:100%;border:0;padding:0;cursor:pointer;
  background:${site.color} url(./share.jpg?v=${version}) center/cover no-repeat}
#poster span{display:flex;align-items:center;gap:.5em;padding:.55em 1.2em .55em 1em;border-radius:2em;
  background:#ffce94;color:${site.color};font:700 clamp(16px,3.4vmin,24px)/1 system-ui,sans-serif;
  box-shadow:0 .2em 1.4em #18152f88}
#poster span::before{content:"";border-style:solid;border-width:.5em 0 .5em .8em;border-color:transparent ${site.color}}
#poster:hover span,#poster:focus-visible span{background:#ffe0a8}
#open-full{position:fixed;z-index:30;top:env(safe-area-inset-top,0px);right:env(safe-area-inset-right,0px);
  display:flex;align-items:center;min-width:44px;height:44px;padding:0 6px;color:#ffedcf;text-decoration:none;
  font:600 14px/1 system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#open-full>span{display:flex;align-items:center;gap:6px;padding:7px 11px 7px 9px;border-radius:2em;
  background:#161328c4;box-shadow:0 1px 6px #18152f66}
#open-full svg{width:16px;height:16px;flex:none;color:#ffbd75}
#open-full:hover>span,#open-full:focus-visible>span{background:#161328f2}
@media (max-width:419px){
  #open-full{width:44px;padding:0;justify-content:center}
  #open-full>span{padding:7px;gap:0}
  #open-full .label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
}
@media (max-width:419px) and (max-height:260px){#open-full{height:34px}}
</style>
</head>`)
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>\s*/i, '')
  .replace('</body>', () => `<script>
{
  const start=()=>{
    const game=document.createElement('script')
    game.type='module'
    game.src=${JSON.stringify(`./assets/${jsName}`)}
    document.head.append(game)
  }
  let isFramed=false
  try { isFramed=window.top!==window.self } catch { isFramed=true }
  if(isFramed){
    document.body.insertAdjacentHTML('beforeend',${JSON.stringify(fullGame(site.origin))})
    const poster=document.createElement('button')
    poster.id='poster'
    poster.type='button'
    poster.setAttribute('aria-label','برای شروع بازی لمس کنید')
    poster.innerHTML='<span>برای بازی لمس کنید</span>'
    document.body.append(poster)
    poster.addEventListener('click',()=>{poster.remove();start()},{once:true})
  } else start()
}
</script>
</body>`)

writeFileSync(`${outDir}/index.html`, html)
console.log(`Built multi-file ${outDir}/ in ${Math.round(performance.now() - t0)} ms (${jsName}, ${cssName}, ${workerAsset})`)
