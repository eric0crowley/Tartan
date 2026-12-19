import { chromium } from 'playwright-core'
import { writeFileSync, appendFileSync } from 'fs'

const EXEC = '/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome'
const URL = process.env.QA_URL || 'http://localhost:8080/'
const LOG = '/home/user/qa-load.log'
writeFileSync(LOG, '')
const log = (...a) => { const s = a.join(' '); appendFileSync(LOG, s + '\n'); console.log(s) }

log('launching', new Date().toISOString())
const browser = await chromium.launch({
  executablePath: EXEC, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
log('launched')
const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
const logs = []
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`))
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`))
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url().slice(0, 80)} ${r.failure()?.errorText}`))

await page.goto(URL, { waitUntil: 'domcontentloaded' })
log('dom loaded')

let reachedMenu = false
for (let i = 0; i < 30; i++) {
  await page.waitForTimeout(3000)
  const s = await Promise.race([
    page.evaluate(() => ({
      pct: document.querySelector('.tl-pct')?.textContent || '',
      stage: (document.querySelector('.tl-stage')?.textContent || '').slice(0, 30),
      menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
      canvasW: document.querySelector('canvas')?.width || 0,
      playBtn: !!document.querySelector('[data-mm="play"]'),
    })),
    new Promise(r => setTimeout(() => r({ blocked: true }), 2500)),
  ])
  log(`t=${((i + 1) * 3)}s`, JSON.stringify(s))
  if (s && s.menuHidden === false) { reachedMenu = true; break }
  if (s && s.playBtn) { reachedMenu = true; break }
}

log('reachedMenu=' + reachedMenu)
if (reachedMenu) {
  await page.screenshot({ path: '/home/user/qa-menu.png' })
  // Try to start playing.
  for (const sel of ['[data-mm="play"]', 'button.mm-play', 'button[data-mm="newKeep"]', '.mm-start']) {
    const el = await page.$(sel)
    if (el) { await el.click().catch(() => {}); log('clicked ' + sel); break }
  }
  await page.waitForTimeout(4000)
  const after = await page.evaluate(() => ({
    menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
    phantoms: document.querySelectorAll('.hud-phantom').length,
    editable: document.querySelectorAll('.hud-editable').length,
    editing: document.body.classList.contains('hud-editing'),
    combatBar: !!document.getElementById('tartan-combat-bar'),
    touchCombat: !!document.getElementById('tartan-touch-combat'),
    compass: !!document.getElementById('tartan-compass'),
  })).catch(e => ({ err: e.message }))
  log('after-start', JSON.stringify(after))
  await page.screenshot({ path: '/home/user/qa-play.png' })
}
log('LOGS(' + logs.length + '):')
log(logs.slice(0, 30).join('\n'))
await browser.close()
log('done')
