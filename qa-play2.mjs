import { chromium } from 'playwright-core'
import { writeFileSync, appendFileSync } from 'fs'

const EXEC = '/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome'
const URL = (process.env.QA_URL || 'http://localhost:8080/') + '?quality=low'
const LOG = '/home/user/qa-play2.log'
writeFileSync(LOG, '')
const log = (...a) => { const s = a.join(' '); appendFileSync(LOG, s + '\n') }
const sleep = ms => new Promise(r => setTimeout(r, ms))

log('launching', URL)
const browser = await chromium.launch({
  executablePath: EXEC, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
const logs = []
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`))
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`))
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url().slice(0, 80)} ${r.failure()?.errorText}`))

await page.goto(URL, { waitUntil: 'domcontentloaded' })
log('dom loaded')

let menuVisible = false
for (let i = 0; i < 25; i++) {
  await sleep(3000)
  const s = await Promise.race([
    page.evaluate(() => ({
      pct: document.querySelector('.tl-pct')?.textContent || '',
      menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
      btns: [...document.querySelectorAll('#tartan-main-menu button, .tl-center button, [data-mm]')]
        .map(b => (b.getAttribute('data-mm') || '') + '|' + (b.textContent || '').trim().slice(0, 16)),
    })),
    new Promise(r => setTimeout(() => r({ blocked: true }), 2500)),
  ])
  log(`t=${((i + 1) * 3)}s`, JSON.stringify(s))
  if (s && s.menuHidden === false) { menuVisible = true; break }
}
log('menuVisible=' + menuVisible)

if (menuVisible) {
  await page.screenshot({ path: '/home/user/qa-menu.png' })
  // List the menu buttons to find the play control.
  const btnInfo = await page.evaluate(() =>
    [...document.querySelectorAll('button')].map(b => ({
      mm: b.getAttribute('data-mm') || '', txt: (b.textContent || '').trim().slice(0, 20),
      id: b.id, cls: b.className,
    })))
  log('BUTTONS: ' + JSON.stringify(btnInfo.slice(0, 20)))

  // Click the play/new button.
  for (const sel of ['[data-mm="play"]', '[data-mm="newKeep"]', 'button.mm-play', '.mm-start']) {
    const el = await page.$(sel)
    if (el) { await el.click().catch(e => log('click err ' + e.message)); log('clicked ' + sel); break }
  }
  await sleep(5000)
  const playState = await page.evaluate(() => ({
    menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
    phantoms: document.querySelectorAll('.hud-phantom').length,
    editable: document.querySelectorAll('.hud-editable').length,
    editing: document.body.classList.contains('hud-editing'),
    combatBar: !!document.getElementById('tartan-combat-bar'),
    touchCombat: !!document.getElementById('tartan-touch-combat'),
    compass: !!document.getElementById('tartan-compass'),
  })).catch(e => ({ err: e.message }))
  log('playState', JSON.stringify(playState))
  await page.screenshot({ path: '/home/user/qa-play.png' })

  // Try to open HUD editor via settings/gear.
  for (const sel of ['[data-set="hudEditor"]', '[data-mm="hud"]', 'button[data-set]']) {
    const el = await page.$(sel)
    if (el) { await el.click().catch(() => {}); log('opened editor via ' + sel); break }
  }
  await sleep(3000)
  const edState = await page.evaluate(() => ({
    phantoms: document.querySelectorAll('.hud-phantom').length,
    editable: document.querySelectorAll('.hud-editable').length,
    editing: document.body.classList.contains('hud-editing'),
  })).catch(e => ({ err: e.message }))
  log('editorState', JSON.stringify(edState))
  await page.screenshot({ path: '/home/user/qa-editor.png' })
}

log('LOGS(' + logs.length + '):')
log(logs.slice(0, 40).join('\n'))
await browser.close()
log('done')
