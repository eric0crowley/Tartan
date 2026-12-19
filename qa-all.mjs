import { chromium } from 'playwright-core'
import { writeFileSync, appendFileSync } from 'fs'

const EXEC = '/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome'
const BASE = (process.env.QA_URL || 'http://localhost:8080/') + '?quality=low'
const LOG = '/home/user/qa-all.log'
writeFileSync(LOG, '')
const log = (...a) => { appendFileSync(LOG, a.join(' ') + '\n') }
const sleep = ms => new Promise(r => setTimeout(r, ms))

const browser = await chromium.launch({
  executablePath: EXEC, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
const errors = []
const sectionErrors = {}
page.on('pageerror', e => { errors.push('[pageerror] ' + e.message); log('  !! pageerror: ' + e.message) })
page.on('console', m => { if (m.type() === 'error') { errors.push('[console] ' + m.text()); log('  !! console.error: ' + m.text()) } })
page.on('requestfailed', r => { const t = '[reqfail] ' + r.url().slice(0, 70) + ' ' + r.failure()?.errorText; errors.push(t); log('  ' + t) })

const step = async (name, fn) => {
  const before = errors.length
  try { await fn() } catch (e) { log(`  (${name}) threw: ${e.message}`) }
  const delta = errors.length - before
  sectionErrors[name] = delta
  log(`STEP ${name}: ${delta === 0 ? 'OK' : delta + ' errors'}`)
  await page.screenshot({ path: `/home/user/qa-${name}.png` }).catch(() => {})
}

log('=== loading (patient) ===')
await page.goto(BASE, { waitUntil: 'domcontentloaded' })
let menu = false, lastPct = ''
for (let i = 0; i < 90; i++) {
  await sleep(3000)
  const s = await Promise.race([
    page.evaluate(() => ({
      pct: document.querySelector('.tl-pct')?.textContent || '',
      menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
      stage: (document.querySelector('.tl-stage')?.textContent || '').trim().slice(0, 22),
    })),
    new Promise(r => setTimeout(() => r({ blocked: true }), 2500)),
  ])
  if (s && s.menuHidden === false) { menu = true; log(`menu visible at t=${((i + 1) * 3)}s pct=${s.pct}`); break }
  if (s && s.pct && s.pct !== lastPct) { lastPct = s.pct; log(`t=${((i + 1) * 3)}s pct=${s.pct} stage=${s.stage || ''}`) }
  else if (i % 4 === 0) log(`t=${((i + 1) * 3)}s ${s?.blocked ? 'BLOCKED' : 'pct=' + (s?.pct || '?')}`)
}
log('menuReached=' + menu)
if (!menu) { log('NEVER REACHED MENU'); log('ERRORS(' + errors.length + '): ' + errors.slice(0, 20).join(' | ')); await browser.close(); process.exit(0) }

const menuBtns = await page.evaluate(() =>
  [...document.querySelectorAll('#tartan-main-menu [data-mm], #tartan-main-menu [data-set]')]
    .map(b => (b.dataset.mm || b.dataset.set) + ':' + (b.textContent || '').trim().slice(0, 16)))
log('menu buttons: ' + JSON.stringify(menuBtns))

// --- Phase B: every menu section ---
for (const sec of ['missions', 'slots', 'records', 'settings', 'controls']) {
  await step(sec, async () => {
    await page.click(`#tartan-main-menu [data-mm="${sec}"]`, { timeout: 4000 })
    await sleep(1500)
    const txt = await page.evaluate(() => document.getElementById('tartan-main-menu')?.innerText.slice(0, 50))
    log(`  ${sec} text: ${JSON.stringify(txt)}`)
  })
}
await step('time-toggle', async () => {
  const before = await page.evaluate(() => document.querySelector('[data-clock-chip]')?.textContent)
  await page.click('#tartan-main-menu [data-set="time"]', { timeout: 4000 })
  await sleep(800)
  const after = await page.evaluate(() => document.querySelector('[data-clock-chip]')?.textContent)
  log(`  time chip: ${before} -> ${after}`)
})
await step('home', async () => { await page.click('#tartan-main-menu [data-mm="home"]', { timeout: 4000 }).catch(() => {}); await sleep(800) })

// --- Phase C: HUD editor from settings ---
await step('hud-editor-settings', async () => {
  await page.click('#tartan-main-menu [data-mm="settings"]', { timeout: 4000 })
  await sleep(1200)
  await page.click('#tartan-main-menu [data-set="hudEditor"]', { timeout: 4000 })
  await sleep(2000)
  const ed = await page.evaluate(() => ({
    editing: document.body.classList.contains('hud-editing'),
    phantoms: document.querySelectorAll('.hud-phantom').length,
    editable: document.querySelectorAll('.hud-editable').length,
  }))
  log('  HUD editor state: ' + JSON.stringify(ed))
})

// --- Phase D: start a real session ---
await step('start-game', async () => {
  await page.evaluate(() => { document.body.classList.remove('hud-editing') })
  await page.click('#tartan-main-menu [data-mm="home"]', { timeout: 4000 }).catch(() => {})
  await sleep(600)
  await page.click('#tartan-main-menu [data-mm="new"]', { timeout: 5000 })
  await sleep(6000)
  const g = await page.evaluate(() => ({
    menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
    canvas: !!document.querySelector('canvas'),
    hudChildren: document.querySelectorAll('#tartan-hud > *, .hud-layer > *').length,
    combatBar: !!document.getElementById('tartan-combat-bar'),
    compass: !!document.getElementById('tartan-compass'),
  }))
  log('  gameplay state: ' + JSON.stringify(g))
})
await step('movement', async () => {
  for (const k of ['KeyW', 'KeyA', 'KeyD', 'Space']) { await page.keyboard.down(k); await sleep(250); await page.keyboard.up(k) }
  await sleep(800)
})
await step('pause-hud', async () => {
  await page.keyboard.press('Escape').catch(() => {})
  await sleep(1500)
  const paused = await page.evaluate(() => ({
    pauseVisible: !!document.querySelector('[data-do="hudEditor"], .mm-pause, [data-menu="pause"]'),
    hasHudEditorBtn: !!document.querySelector('[data-do="hudEditor"]'),
  }))
  log('  pause state: ' + JSON.stringify(paused))
  if (paused.hasHudEditorBtn) {
    await page.click('[data-do="hudEditor"]', { timeout: 4000 })
    await sleep(2000)
    const ed = await page.evaluate(() => ({ editing: document.body.classList.contains('hud-editing'), phantoms: document.querySelectorAll('.hud-phantom').length }))
    log('  in-game HUD editor: ' + JSON.stringify(ed))
  }
})

log('\n=== SECTION ERRORS ===')
log(JSON.stringify(sectionErrors, null, 1))
log('TOTAL ERRORS: ' + errors.length)
log(errors.slice(0, 40).join('\n'))
await browser.close()
log('done')
