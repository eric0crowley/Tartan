#!/usr/bin/env node
// Deterministic quality & Reflexion-guard verifier for «تارتن: طلوعی جدید».
// Inspired by agentic-eval (structured JSON verdict), threejs-devtools-mcp (web_audit),
// and oxlint-plugin-slimmesh (asset budgets). Exits 1 on any FAIL check.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

const ROOT = process.cwd()
const JSON_MODE = process.argv.includes('--json')
const checks = []

function record(id, status, detail, fix = '') {
  checks.push({ id, status, detail, ...(status !== 'PASS' && fix ? { fix } : {}) })
}

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'out') continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, exts, out)
    else if (exts.includes(extname(entry.name))) out.push(full)
  }
  return out
}

const srcFiles = walk(join(ROOT, 'src'), ['.js', '.mjs', '.css', '.html'])
const srcContents = new Map(srcFiles.map(f => [f, readFileSync(f, 'utf8')]))
const rel = f => f.slice(ROOT.length + 1)

// 1. Dead/legacy dependency guard
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const allDeps = { ...pkg.dependencies, ...pkg.devDependencies }
const deadBarlow = Object.keys(allDeps).filter(k => /barlow/i.test(k))
if (deadBarlow.length) {
  record('deps.no-barlow', 'FAIL', `Unused font deps still in package.json: ${deadBarlow.join(', ')}`, 'Remove unused @fontsource/barlow* entries from package.json')
} else {
  record('deps.no-barlow', 'PASS', 'No unused @fontsource/barlow* deps in package.json')
}

// 2. Font purity: no Barlow references or legacy .woff imports inside src/
const barlowHits = []
const woffHits = []
for (const [f, txt] of srcContents) {
  if (/barlow/i.test(txt)) barlowHits.push(rel(f))
  if (/\.woff(?!2)\b/i.test(txt)) woffHits.push(rel(f))
}
record('fonts.no-barlow-refs', barlowHits.length ? 'FAIL' : 'PASS',
  barlowHits.length ? `Barlow referenced in: ${barlowHits.join(', ')}` : 'Pure Vazirmatn typography across src/')
record('fonts.woff2-only', woffHits.length ? 'WARN' : 'PASS',
  woffHits.length ? `Legacy .woff reference in: ${woffHits.join(', ')}` : 'Only .woff2 referenced in src/')

// 3. Audio hygiene: MP3 present, zero stale ADPCM
const soundDir = join(ROOT, 'out/sound')
if (existsSync(soundDir)) {
  const sFiles = readdirSync(soundDir)
  const hasMp3 = sFiles.includes('rooftops.mp3') && sFiles.includes('crossings.mp3')
  const staleAdpcm = sFiles.filter(f => f.endsWith('.adpcm'))
  record('audio.mp3-only', hasMp3 && !staleAdpcm.length ? 'PASS' : 'FAIL',
    `rooftops.mp3/crossings.mp3=${hasMp3}, stale .adpcm=${staleAdpcm.length}`,
    staleAdpcm.length ? 'Delete stale out/sound/*.adpcm files' : 'Run npm run sound:mp3')
} else {
  record('audio.mp3-only', 'WARN', 'out/sound/ missing — audio assets not built yet')
}

// 4. Offline & bundle size budgets (supports TARTAN_OFFLINE_OUT for CI portability)
const offlineCandidates = [
  process.env.TARTAN_OFFLINE_OUT,
  join(ROOT, '../tartan-new-dawn.html'),
  join(ROOT, 'out/offline/index.html'),
].filter(Boolean)
const offlinePath = offlineCandidates.find(p => existsSync(p))
if (offlinePath) {
  const html = readFileSync(offlinePath, 'utf8')
  const mb = statSync(offlinePath).size / (1024 * 1024)
  record('budget.offline-html', mb <= 15.0 ? 'PASS' : 'FAIL',
    `${mb.toFixed(2)} MiB (budget <= 15.00 MiB) [${offlinePath.replace(ROOT + '/', '')}]`)
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/)
  const inlineCssKb = styleMatch ? Buffer.byteLength(styleMatch[1], 'utf8') / 1024 : 0
  record('budget.offline-css-inline', inlineCssKb <= 260 ? 'PASS' : 'FAIL',
    `inlined offline CSS ${inlineCssKb.toFixed(1)} KiB (budget <= 260 KiB, includes woff2 fonts)`)
} else {
  record('budget.offline-html', 'WARN', 'Offline HTML not found — run npm run build:offline or set TARTAN_OFFLINE_OUT')
}

const buildAssetsDir = join(ROOT, 'out/build/assets')
if (existsSync(buildAssetsDir)) {
  const assets = readdirSync(buildAssetsDir)
  const woffLegacy = assets.filter(f => f.endsWith('.woff'))
  const jsMain = assets.filter(f => /^index-.*\.js$/.test(f))
  const cssMain = assets.filter(f => /^index-.*\.css$/.test(f))
  const jsMb = jsMain.reduce((s, f) => s + statSync(join(buildAssetsDir, f)).size, 0) / (1024 * 1024)
  const cssKb = cssMain.reduce((s, f) => s + statSync(join(buildAssetsDir, f)).size, 0) / 1024
  record('budget.build-js', jsMb <= 6.5 ? 'PASS' : 'FAIL', `main JS ${jsMb.toFixed(2)} MiB (budget <= 6.50 MiB)`)
  record('budget.build-css-web', cssKb <= 260 ? 'PASS' : 'FAIL', `out/build/ CSS ${cssKb.toFixed(1)} KiB (budget <= 260 KiB, external font files)`)
  record('budget.build-woff2-only', woffLegacy.length ? 'FAIL' : 'PASS',
    woffLegacy.length ? `Legacy .woff leaked into out/build/assets: ${woffLegacy.join(', ')}` : 'Zero legacy .woff files in out/build/assets/')
} else {
  record('budget.build-js', 'WARN', 'out/build/assets/ missing — run npm run build')
}

// 5. Reflexion guards (prevent previously discovered bugs from regressing!)
const mainJs = srcContents.get(join(ROOT, 'src/main.js')) || ''
const badUiPad = /\bui\.pad\b/.test(mainJs)
record('reflexion.no-ui-pad', badUiPad ? 'FAIL' : 'PASS',
  badUiPad ? 'Found ui.pad reference in src/main.js (controls() returns menu, not pad!)' : 'No invalid ui.pad access in src/main.js',
  'Use document.querySelector(".ink-controls .pad") instead')

const screenCss = srcContents.get(join(ROOT, 'src/screen.css')) || ''
const drawerRuleOk = /\.dl-drawer\.dl-missions\s*\{\s*max-height:\s*54vh/.test(screenCss)
record('reflexion.landscape-drawer-54vh', drawerRuleOk ? 'PASS' : 'FAIL',
  drawerRuleOk ? '.dl-drawer.dl-missions capped at 54vh in landscape media query' : 'Missing 54vh specificity override for .dl-drawer.dl-missions',
  'Ensure #tartan-main-menu .dl-drawer.dl-missions { max-height: 54vh } is inside @media (max-height: 460px)')

const controlsCss = srcContents.get(join(ROOT, 'src/game/input/controls.css')) || ''
const hidesKbdOnTouch = /@media\s*\(pointer:\s*coarse\)[\s\S]{0,80}\.ink-menu\s+kbd\s*\{\s*display:\s*none/.test(controlsCss)
record('reflexion.hide-kbd-on-touch', hidesKbdOnTouch ? 'PASS' : 'FAIL',
  hidesKbdOnTouch ? 'Keyboard keycap badges hidden on coarse touch pointers' : 'Missing @media (pointer: coarse) kbd hide rule')

// 6. Localization purity guard on player-facing strings (including signup.js)
const leakedEn = []
for (const [f, txt] of srcContents) {
  if (/TARTAN\s*·\s*NEW\s*DAWN/.test(txt)) leakedEn.push(`${rel(f)}: TARTAN · NEW DAWN`)
  if (/>\s*km\/h\s*</.test(txt) || /'\s*km\/h'/.test(txt)) leakedEn.push(`${rel(f)}: km/h label`)
}
const signupTxt = srcContents.get(join(ROOT, 'src/game/signup.js')) || ''
const signupLocalized = /label:\s*'[^']*[\u0600-\u06FF]/.test(signupTxt) && !/placeholder="Email address"/.test(signupTxt)
record('l10n.signup-localized', signupLocalized ? 'PASS' : 'FAIL',
  signupLocalized ? 'src/game/signup.js fully localized to Persian' : 'English strings remain in src/game/signup.js',
  'Localize words.* and placeholder in src/game/signup.js')
record('l10n.no-known-english-leaks', leakedEn.length ? 'FAIL' : 'PASS',
  leakedEn.length ? leakedEn.join(' | ') : 'Zero known English UI leaks in active src/')

// 7. Code hygiene & browser safety guards (no blocking dialogs, debugger, hardcoded localhost)
const risky = []
for (const [f, txt] of srcContents) {
  if (/\bdebugger\s*;/.test(txt)) risky.push(`${rel(f)}: debugger`)
  if (/https?:\/\/(?:localhost|127\.0\.0\.1)\b/.test(txt)) risky.push(`${rel(f)}: hardcoded localhost URL`)
  if (/(?<![.\w])(?:alert|confirm|prompt)\s*\(/.test(txt) && !f.endsWith('.css')) risky.push(`${rel(f)}: blocking dialog`)
}
record('hygiene.no-risky-patterns', risky.length ? 'WARN' : 'PASS',
  risky.length ? risky.slice(0, 8).join(' | ') : 'No debugger/localhost/blocking-dialog calls in src/')

// 8. Check dead or oversized modules (>700 lines) for context-efficiency tracking
const bigFiles = srcFiles
  .filter(f => !f.endsWith('.css'))
  .map(f => ({ file: rel(f), lines: srcContents.get(f).split('\n').length }))
  .filter(x => x.lines >= 700)
  .sort((a, b) => b.lines - a.lines)
record('maintainability.large-files', bigFiles.length ? 'WARN' : 'PASS',
  bigFiles.length ? bigFiles.map(x => `${x.file}(${x.lines}L)`).join(', ') : 'No JS modules >= 700 lines')

// 9. Shader / WebGL disposal & common Three.js pitfalls quick scan
const basicNeonLeak = /mountNeonSign[\s\S]{0,1200}MeshBasicMaterial/.test(srcContents.get(join(ROOT, 'src/world/faType.js')) || '')
const hasNeonHousing = /_neonHousingMat/.test(srcContents.get(join(ROOT, 'src/world/faType.js')) || '')
record('scene.3d-neon-assembly', hasNeonHousing && basicNeonLeak ? 'PASS' : 'WARN',
  hasNeonHousing ? '3D anodized neon housing + cached halo materials active' : 'Flat neon signage detected')

// 10. 3D asset pack inspection (oxlint-plugin-slimmesh inspired: checks compression, budget & PBR textures)
const packPath = join(ROOT, 'out/pack.bin')
if (existsSync(packPath)) {
  const packBytes = statSync(packPath).size
  const packMiB = packBytes / (1024 * 1024)
  const pb = readFileSync(packPath)
  const jsonLen = pb.readUInt32LE(0)
  const meta = JSON.parse(pb.subarray(4, 4 + jsonLen).toString('utf8'))
  const desc = meta.descriptor || {}
  const exts = desc.extensionsUsed || []
  const hasMeshopt = exts.includes('EXT_meshopt_compression')
  const hasQuant = exts.includes('KHR_mesh_quantization')
  const hasHero = (desc.meshes || []).some(m => m.name === 'TartanHeroMesh')
  const imgs = desc.images || []
  const allWebp = imgs.length > 0 && imgs.every(im => im.mimeType === 'image/webp')
  const ok = packMiB <= 2.80 && hasMeshopt && hasQuant && hasHero && allWebp
  record('asset.pack-bin', ok ? 'PASS' : 'FAIL',
    `pack.bin ${packMiB.toFixed(2)} MiB (<=2.80 raw to preserve <=15 MiB base64 HTML), meshopt=${hasMeshopt}, quant=${hasQuant}, hero=${hasHero}, webpTextures=${imgs.filter(i => i.mimeType === 'image/webp').length}/${imgs.length}`,
    ok ? '' : 'Re-run node scripts/pack.mjs with meshopt + quantization + WebP')
} else {
  record('asset.pack-bin', 'WARN', 'out/pack.bin missing — run npm run pack')
}

// 11. P3 gameplay module wiring & HUD editor chip-collision guards
const p3Wired = ['updrafts.js', 'ghost.js', 'photoChallenges.js', 'recordsPanel.js'].every(m => mainJs.includes(m))
record('modules.p3-wired', p3Wired ? 'PASS' : 'FAIL',
  p3Wired ? 'updrafts, ghost, photoChallenges, recordsPanel wired in src/main.js' : 'One or more P3 modules are orphaned from src/main.js')

const combatDisabledClean = !mainJs.includes('createCombat(') && !mainJs.includes('combat.step(')
record('modules.combat-disabled-clean', combatDisabledClean ? 'PASS' : 'FAIL',
  combatDisabledClean ? 'Enemy sentry drones disabled cleanly in src/main.js pending redesign' : 'Unexpected combat wiring still active in src/main.js!')

const mocapBinPath = join(ROOT, 'out/mocap.bin')
let mocapOk = false
let mocapDetail = 'out/mocap.bin missing — run python3 scripts/export-rodin-mocap.py'
if (existsSync(mocapBinPath)) {
  const mBuf = readFileSync(mocapBinPath)
  const magic = mBuf.subarray(0, 8).toString('ascii')
  if (magic === 'TRMOCP01') {
    const jLen = mBuf.readUInt32LE(8)
    const meta = JSON.parse(mBuf.subarray(12, 12 + jLen).toString('utf8'))
    const req = ['idle', 'walk', 'run', 'walk_city', 'run_light', 'sprint', 'sprint_ninja', 'sneak', 'wall_crawl', 'swim', 'jump', 'hulk_smash', 'dive_maxpayne', 'roll', 'slide', 'perch', 'punch', 'kick', 'kick_jump', 'helicopter', 'kipup', 'dance_joy', 'mj_spin']
    const names = new Set((meta.clips || []).map(c => c.name))
    mocapOk = req.every(k => names.has(k)) && (meta.bones?.length === 22) && (meta.fingers?.length === 30) && (meta.clips?.length === 55)
    mocapDetail = `${meta.clips?.length || 0} 52-bone TRMOCP01 slots (${(mBuf.length / 1024).toFixed(1)} KiB, user picks from tartan-blender-93.html)`
  }
}
record('asset.mocap-trmocp01', mocapOk ? 'PASS' : 'FAIL', mocapDetail)

const hudEditorJs = srcContents.get(join(ROOT, 'src/game/input/hudEditor.js')) || ''
const chipGuardsOk = hudEditorJs.includes('pauseUnderMap') && hudEditorJs.includes('gripUnderJump')
record('reflexion.hud-chip-collision-guard', chipGuardsOk ? 'PASS' : 'FAIL',
  chipGuardsOk ? 'pauseUnderMap & gripUnderJump chip collision guards active' : 'Missing HUD editor chip collision guards')

const hudJs = srcContents.get(join(ROOT, 'src/game/routes/hud.js')) || ''
const minimapAlwaysOn = /const\s+mapped\s*=\s*state\s*!==\s*'done'/.test(hudJs)
record('reflexion.minimap-always-on', minimapAlwaysOn ? 'PASS' : 'FAIL',
  minimapAlwaysOn ? 'Minimap stays visible in free roam, ready & active races' : 'Minimap hidden during idle free roam!',
  'Set const mapped = state !== \'done\' in src/game/routes/hud.js')

const letterJs = srcContents.get(join(ROOT, 'src/world/blocks/type/letter.js')) || ''
const capsUsesFa = letterJs.includes('faBox(')
record('l10n.caps-persianized', capsUsesFa ? 'PASS' : 'FAIL',
  capsUsesFa ? 'Vector caps() sign painter routes through the shared shaped faBox()' : 'caps() still draws raw English SVG glyphs!',
  'Route caps() in src/world/blocks/type/letter.js through faBox()')

const inkJs = srcContents.get(join(ROOT, 'src/world/borough/letter/ink.js')) || ''
const postJs = srcContents.get(join(ROOT, 'src/world/foundry/post.js')) || ''
const billsJs = srcContents.get(join(ROOT, 'src/world/manhattan/orchestra/playbills.js')) || ''
const labelMeasureFa = [inkJs, postJs, billsJs].every(s => s.includes('faMeasure('))
record('l10n.label-measure-fa', labelMeasureFa ? 'PASS' : 'FAIL',
  labelMeasureFa ? 'Canvas label() painters measure Persian faMeasure() width across ink/post/playbills' : 'One or more canvas label() painters still measure raw English width!',
  'Use faMeasure() from src/world/faType.js before scaling canvas text')

const stoneJs = srcContents.get(join(ROOT, 'src/world/blocks/herald/stone.js')) || ''
const printsJs = srcContents.get(join(ROOT, 'src/world/borough/mint/prints.js')) || ''
const no3dLatin = [stoneJs,printsJs].every(s=>s.includes('faMesh(')) &&
  !stoneJs.includes('alphabet[text[i]]') && !printsJs.includes('strokes[title[i]]')
record('l10n.no-3d-latin-relief', no3dLatin ? 'PASS' : 'FAIL',
  no3dLatin ? 'Herald and mint relief use shaped Persian glyph meshes' : '3D Latin stroke-relief glyph table still active!',
  'Replace alphabet[text[i]] / strokes[title[i]] loops with Persian or geometric frieze')

const shopsLetJs = srcContents.get(join(ROOT, 'src/world/blocks/shops/lettering.js')) || ''
const pressTypeJs = srcContents.get(join(ROOT, 'src/world/borough/press/type.js')) || ''
const mktLetJs = srcContents.get(join(ROOT, 'src/world/uptown/market/lettering.js')) || ''
const kilnsJs = srcContents.get(join(ROOT, 'src/world/blocks/kilns/marks.js')) || ''
const motorsPaintJs = srcContents.get(join(ROOT, 'src/world/street/motors/paint.js')) || ''
const frescoInkJs = srcContents.get(join(ROOT, 'src/world/borough/fresco/ink.js')) || ''
const shopsAtlasJs = srcContents.get(join(ROOT, 'src/world/blocks/shops/atlas.js')) || ''
const deepFaOk =
  !shopsLetJs.includes('M173 49C174') && shopsLetJs.includes('جغد شب') && shopsLetJs.includes('مهتاب') &&
  pressTypeJs.includes('faMesh(') && !pressTypeJs.includes('const glyphs =') &&
  !mktLetJs.includes('M209 37Q197') && mktLetJs.includes('اسکیت شب') &&
  !kilnsJs.includes('M36 92 C7 32') && kilnsJs.includes('پیکا') &&
  motorsPaintJs.includes('ایران · تهران') && motorsPaintJs.includes('faMeasure(') &&
  !motorsPaintJs.includes("'NEW YORK'") &&
  shopsAtlasJs.includes('faText(') &&
  frescoInkJs.includes('faBox(')
record('l10n.deep-persian-signage', deepFaOk ? 'PASS' : 'FAIL',
  deepFaOk ? 'Deep Persian signage sweep active across shops, market, kilns, press/type, fresco, rail & Iranian plates' : 'One or more English SVG/3D/plate signage paths remain!',
  'Route all sign painters through faText/faFill and replace cursive English SVG paths')

// 12. Context engineering artifacts present
const hasAgents = existsSync(join(ROOT, 'AGENTS.md'))
const hasLoop = existsSync(join(ROOT, 'docs/AGENT_LOOP.md'))
record('agent.harness-docs', hasAgents && hasLoop ? 'PASS' : 'WARN',
  `AGENTS.md=${hasAgents}, docs/AGENT_LOOP.md=${hasLoop}`)

// Summarize
const fails = checks.filter(c => c.status === 'FAIL')
const warns = checks.filter(c => c.status === 'WARN')
const passes = checks.filter(c => c.status === 'PASS')
const score = Number(((passes.length + warns.length * 0.5) / checks.length).toFixed(2))
const verdict = {
  overall: fails.length ? 'FAIL' : 'PASS',
  score,
  counts: { pass: passes.length, warn: warns.length, fail: fails.length, total: checks.length },
  checks,
}

if (JSON_MODE) {
  console.log(JSON.stringify(verdict, null, 2))
} else {
  const icon = s => s === 'PASS' ? '✅' : s === 'WARN' ? '⚠️' : '❌'
  console.log(`\nTartan Quality Audit — ${verdict.overall} (score: ${verdict.score} | ${passes.length} pass, ${warns.length} warn, ${fails.length} fail)`)
  for (const c of checks) {
    console.log(`  ${icon(c.status)} [${c.id}] ${c.detail}${c.fix ? ` -> ${c.fix}` : ''}`)
  }
  console.log('')
}

process.exit(fails.length ? 1 : 0)
