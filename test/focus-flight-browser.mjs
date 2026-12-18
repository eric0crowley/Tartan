import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/opt/playwright/browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage', '--single-process'], headless: true,
})
try {
  const page = await browser.newPage({ viewport: { width: 768, height: 432 }, hasTouch: true, isMobile: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(process.cwd() + '/out/r22-focus-fixture.html').href + '?quality=low')
  await page.waitForFunction(() => document.querySelector('#dawn')?.hidden && window.__qa, { timeout: 60000 })
  await page.locator('.primary[data-mm="new"]').click()
  await page.waitForFunction(() => !document.querySelector('#tartan-main-menu')?.checkVisibility())
  const focusButton = page.locator('.ink-controls .pad [data-hold="dive"]')
  await focusButton.tap()
  await page.waitForFunction(() => __qa.game.timeScale === .43, null, { timeout: 5000 })
  const slowStart = await page.evaluate(() => ({ t: __qa.game.t, now: performance.now(), remain: __tartanMocap.bulletTime() }))
  await page.waitForFunction(start => __qa.game.t >= start + .2, slowStart.t, { timeout: 10000 })
  const slowMeasure = await page.evaluate(() => ({ t: __qa.game.t, now: performance.now(), remain: __tartanMocap.bulletTime(), mode: __qa.game.motor.action.mode }))
  assert.ok(slowMeasure.remain < slowStart.remain)
  await page.waitForFunction(() => __tartanMocap.bulletTime() === 0, null, { timeout: 15000 })
  const focusEnd = await page.evaluate(() => performance.now())
  assert.ok(focusEnd - slowStart.now < 9000, `focus failed to expire in real time: ${focusEnd - slowStart.now} ms`)
  assert.equal(await page.evaluate(() => __qa.game.timeScale), 1)
  const launch = await page.evaluate(() => {
    const g = __qa.game
    g.summit(); g.boost()
    const before = { mode: g.motor.action.mode, vy: g.motor.velocity.y }
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', key: 'x', bubbles: true }))
    return { before, clip: g.actor.mocap.clip, attack: g.actor.mocap.airAttacking, mode: g.motor.action.mode }
  })
  assert.equal(launch.before.mode, 'air'); assert.ok(launch.before.vy > 0)
  assert.equal(launch.clip, 'kick_jump'); assert.equal(launch.attack, true)
  await page.waitForFunction(() => __qa.game.actor.mocap.phase > .1, null, { timeout: 10000 })
  const during = await page.evaluate(() => ({ phase: __qa.game.actor.mocap.phase, mode: __qa.game.motor.action.mode, clip: __qa.game.actor.mocap.clip }))
  assert.equal(during.mode, 'air'); assert.equal(during.clip, 'kick_jump')
  await page.waitForFunction(() => !__qa.game.actor.mocap.airAttacking, null, { timeout: 10000 })
  assert.deepEqual(errors, [])
  console.log('TOUCH FOCUS EXPIRY AND LIVE AIR KICK PASS', JSON.stringify({ slowStart, slowMeasure, launch, during }))
} finally { await browser.close() }
