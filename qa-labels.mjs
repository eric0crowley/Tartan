import { chromium } from 'playwright-core'
import { writeFileSync, appendFileSync } from 'fs'

const EXEC = '/home/user/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome'
const URL = (process.env.QA_URL || 'http://localhost:8080/') + '?quality=low'
const LOG = '/home/user/qa-labels.log'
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
page.on('pageerror', e => errors.push('[pageerror] ' + e.message))
page.on('console', m => { if (m.type() === 'error') errors.push('[console.error] ' + m.text()) })

await page.goto(URL, { waitUntil: 'domcontentloaded' })
const labels = new Set()
let reached = false
for (let i = 0; i < 18; i++) {
  await sleep(2000)
  const s = await Promise.race([
    page.evaluate(() => ({
      pct: document.querySelector('.tl-pct')?.textContent || '',
      stage: (document.querySelector('.tl-stage')?.textContent
        || document.querySelector('.tl-bar-head')?.textContent || '').trim().slice(0, 40),
      menuHidden: document.getElementById('tartan-main-menu')?.hasAttribute('hidden'),
    })),
    new Promise(r => setTimeout(() => r({ blocked: true }), 2000)),
  ])
  if (s && s.stage) labels.add(s.stage)
  log(`t=${((i + 1) * 2)}s`, JSON.stringify(s))
  if (s && s.menuHidden === false) { reached = true; break }
}
log('distinct loading labels seen: ' + JSON.stringify([...labels]))
log('reachedMenu=' + reached)
log('ERRORS(' + errors.length + '): ' + errors.slice(0, 10).join(' | '))
await browser.close()
log('done')
