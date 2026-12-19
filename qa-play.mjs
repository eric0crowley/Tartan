import { chromium } from 'playwright-core'

const EXEC = '/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome'
const URL = process.env.QA_URL || 'http://localhost:8080/'

const browser = await chromium.launch({
  executablePath: EXEC,
  headless: true,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=430,900'],
})
const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
const logs = []
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`))
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`))
page.on('requestfailed', r => logs.push(`[reqfail] ${r.url().slice(0, 90)} ${r.failure()?.errorText}`))

const diag = async (label) => {
  const d = await page.evaluate(() => ({
    canvas: !!document.querySelector('canvas'),
    cw: document.querySelector('canvas')?.width || 0,
    ch: document.querySelector('canvas')?.height || 0,
    menu: !!document.getElementById('tartan-main-menu'),
    phantoms: document.querySelectorAll('.hud-phantom').length,
    editable: document.querySelectorAll('.hud-editable').length,
    editing: document.body.classList.contains('hud-editing'),
    combatBar: !!document.getElementById('tartan-combat-bar'),
    touchCombat: !!document.getElementById('tartan-touch-combat'),
    compass: !!document.getElementById('tartan-compass'),
    bodyLen: document.body.innerHTML.length,
    title: document.title,
  })).catch(e => ({ err: e.message }))
  console.log(`DIAG ${label}:`, JSON.stringify(d))
}

await page.goto(URL, { waitUntil: 'load', timeout: 30000 }).catch(e => logs.push('[goto] ' + e.message))
await page.waitForTimeout(5000)
await diag('menu')
await page.screenshot({ path: '/home/user/qa-menu.png' })

// Try to start / dismiss the menu.
for (const sel of ['[data-mm="play"]', 'button.mm-play', 'button[data-mm="newKeep"]', '.mm-start', 'button[data-mm="home"]']) {
  const el = await page.$(sel)
  if (el) { await el.click().catch(() => {}); break }
}
await page.mouse.click(215, 450).catch(() => {})
await page.waitForTimeout(5000)
await diag('play')
await page.screenshot({ path: '/home/user/qa-play.png' })

// Open the HUD layout editor to verify phantoms + editability.
const editorBtn = await page.$('[data-set="hudEditor"]')
if (editorBtn) {
  await editorBtn.click().catch(() => {})
  await page.waitForTimeout(2500)
  await diag('editor')
  await page.screenshot({ path: '/home/user/qa-editor.png' })
} else {
  console.log('DIAG editor: no [data-set="hudEditor"] button found')
}

console.log('\n=== LOGS (' + logs.length + ') ===')
console.log(logs.slice(0, 250).join('\n'))
await browser.close()
