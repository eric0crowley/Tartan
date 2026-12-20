// The Persian-native pause menu card for «تارتن: طلوعی جدید».
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { markup, SETTINGS, setting, offered } from '../src/game/input/menu.js'

const css = readFileSync(new URL('../src/game/input/controls.css', import.meta.url), 'utf8')
const everything = { pulse: true, fullscreen: true, rumble: true }
const html = markup({ state: { sound: true, night: false, quality: 'auto', assist: true, comfort: true, haptics: true }, device: everything, mode: 'touch' })
const order = text => [...text.matchAll(/<button\b([^>]*)>/g)].map(([, attrs]) =>
  attrs.match(/data-do="([^"]+)"/)?.[1] || attrs.match(/class="([^"]+)"/)?.[1])
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)))

test('the pause card contains Resume, 5 core actions, warp strip, and settings in order', () => {
  assert.deepEqual(
    order(html),
    [
      'resume',
      'missionsMenu', 'saveMenu', 'board', 'reset', 'mainMenu',
      'warpWest', 'warpHeart', 'warpMidtown', 'warpFarbank', 'hudEditor', 'photoMode',
      ...SETTINGS.map(s => s.do),
    ]
  )
  const at = needle => html.indexOf(needle)
  assert(at('<header>') < at('class="actions"'))
  assert(at('class="actions"') < at('class="warp-strip"'))
  assert(at('class="warp-strip"') < at('class="settings"'))
  assert(at('class="settings"') < at('class="credit"'))
  const actions = between(html, 'class="actions"', 'class="warp-strip"')
  assert.match(actions, /data-do="reset"[^>]*aria-keyshortcuts="R"[\s\S]*<span>شروع از قله<\/span><kbd>R<\/kbd>/)
  assert.match(actions, /data-do="board"[^>]*aria-keyshortcuts="Tab"[\s\S]*<span>کارنامه<\/span><kbd>Tab<\/kbd>/)
  assert.match(actions, /data-do="mainMenu"[\s\S]*<span>منوی اصلی<\/span>/)
})

test('each setting is a labelled Persian switch or choice that shows its state', () => {
  for (const entry of SETTINGS) {
    for (const state of [
      { sound: true, night: true, quality: 'high', assist: true, comfort: true, haptics: true, fullscreen: true },
      { sound: false, night: false, quality: 'low', assist: false, comfort: false, haptics: false, fullscreen: false },
    ]) {
      const button = setting(entry, state, everything)
      const look = entry.show(state)
      assert.match(button, new RegExp('^<button data-do="' + entry.do + '" type="button"'), entry.do)
      assert.match(button, /aria-label="[^"]+"/, entry.do + ' has no label')
      assert.match(button, new RegExp('<span>' + entry.name + '</span><b>' + look.value + '</b>'), entry.do)
      assert(look.icon && button.includes('<svg'), entry.do + ' has no mark')
      if ('on' in look) assert(button.includes('aria-pressed="' + look.on + '"'), entry.do)
      if (!entry.choice) {
        const expected = entry.do === 'toggleAssist' ? (look.on ? 'فعال' : 'دستی') : (look.on ? 'روشن' : 'خاموش')
        assert.equal(look.value, expected, entry.do)
      }
    }
  }
  const pick = name => SETTINGS.find(s => s.do === name)
  assert.equal(pick('toggleNight').show({ night: true }).value, 'شب')
  assert.equal(pick('toggleNight').show({ night: false }).value, 'غروب')
  assert.deepEqual(['auto', 'high', 'low'].map(quality => pick('quality').show({ quality }).value), ['خودکار', 'بالا', 'سبک'])
  assert(!('on' in pick('quality').show({ quality: 'auto' })), 'Graphics is a choice, not a switch')
  assert.match(setting(pick('quality'), { quality: 'low' }), /aria-label="گرافیک: سبک"/)
  assert.match(setting(pick('toggleAssist'), { assist: true }), /aria-label="دوربین|کمک دوربین/)
})

test('a setting is one entry in the list', () => {
  const entry = { do: 'toggleTest', name: 'آزمایش', show: s => s.test ? { on: true, value: 'روشن', icon: 'sound' } : { on: false, value: 'خاموش', icon: 'muted' } }
  SETTINGS.push(entry)
  try {
    const card = markup({ state: { test: true } })
    assert.match(between(card, 'class="settings"', 'class="credit"'), /<button data-do="toggleTest" type="button" class="switch" aria-pressed="true" aria-label="آزمایش">/)
    entry.only = ['controller']
    assert.match(markup({ state: {}, mode: 'keys' }), /data-do="toggleTest"[^>]* hidden>/)
    assert.doesNotMatch(markup({ state: {}, mode: 'controller' }), /data-do="toggleTest"[^>]* hidden>/)
  } finally { SETTINGS.pop() }
})

test('each setting shows only to the players it is for, where the device can do it', () => {
  const pick = name => SETTINGS.find(s => s.do === name)
  const assist = pick('toggleAssist'), vibrate = pick('toggleHaptics'), full = pick('fullscreen')
  assert.deepEqual(['touch', 'keys', 'controller'].map(mode => offered(assist, mode, everything)), [true, false, false])
  assert.equal(offered(vibrate, 'touch', { pulse: true }), true)
  assert.equal(offered(vibrate, 'touch', { pulse: false, rumble: true }), false)
  assert.equal(offered(vibrate, 'controller', { rumble: true }), true)
  assert.equal(offered(vibrate, 'controller', { pulse: true, rumble: false }), false)
  assert.equal(offered(vibrate, 'keys', { pulse: true, rumble: true }), false)
  for (const mode of ['keys', 'controller']) {
    assert.equal(offered(full, mode, { fullscreen: true }), true)
    assert.equal(offered(full, mode, { fullscreen: false }), false)
  }
  assert.equal(offered(full, 'touch', { fullscreen: true }), false)
  assert.deepEqual(SETTINGS.filter(s => /sound|music|effects/i.test(s.do)).map(s => s.do), ['toggleSound'])
  const shown = (mode, device) => SETTINGS.filter(s => offered(s, mode, device)).map(s => s.name)
  assert.deepEqual(shown('touch', everything), ['صدا', 'زمان آسمان', 'گرافیک', 'کاهش حرکت دوربین', 'دوربین', 'لرزش'])
  assert.deepEqual(shown('touch', { pulse: false, fullscreen: true }), ['صدا', 'زمان آسمان', 'گرافیک', 'کاهش حرکت دوربین', 'دوربین'])
  assert.deepEqual(shown('keys', { ...everything, rumble: true }), ['صدا', 'زمان آسمان', 'گرافیک', 'کاهش حرکت دوربین', 'تمام‌صفحه'])
  assert.deepEqual(shown('controller', { ...everything, rumble: true }), ['صدا', 'زمان آسمان', 'گرافیک', 'کاهش حرکت دوربین', 'لرزش', 'تمام‌صفحه'])
  assert.deepEqual(shown('controller', { ...everything, rumble: false }), ['صدا', 'زمان آسمان', 'گرافیک', 'کاهش حرکت دوربین', 'تمام‌صفحه'])
})

test('the settings icons are circular discs of equal width and height', () => {
  const disc = css.match(/\.ink-controls \.settings svg \{([^}]+)\}/)?.[1]
  assert.ok(disc, 'missing .ink-controls .settings svg rule')
  const size = name => Number(disc.match(new RegExp('(?:^|;|\\s)' + name + ':(\\d+)px'))?.[1])
  assert.equal(size('width'), size('height'))
  assert(size('width') >= 40)
  assert.match(disc, /border-radius:50%/)
})

test('the menu includes Persian warp controls and HUD editor entry', () => {
  assert.match(html, /data-do="hudEditor"/)
  assert.match(html, /data-do="photoMode"/)
  assert.doesNotMatch(html, /More controls|Move into walls/)
})

test('the main-menu controls guide documents current gameplay bindings, not retired combat controls', () => {
  const source = readFileSync(new URL('../src/game/mainMenu.js', import.meta.url), 'utf8')
  const guide = source.slice(source.indexOf('function renderControls()'), source.indexOf('function renderRecords()'))
  for (const binding of ['WASD', 'Shift', 'Space', 'E (نگه‌داشتن)', 'Q یا Ctrl', 'B یا Z', 'P / Esc', 'Tab']) {
    assert.ok(guide.includes(binding), `controls guide is missing ${binding}`)
  }
  assert.match(guide, /در تمرین قله/)
  assert.match(guide, /J جاخالی، ⇧J تمرکز زمان/)
  assert.match(guide, /Q یا Ctrl:<\/b> شیرجه/)
  assert.doesNotMatch(guide, /Q[^<]{0,12}تمرکز|مبارزه و تمرکز زمان/)
  const overlay = readFileSync(new URL('../src/game/input/overlay.js', import.meta.url), 'utf8')
  assert.match(overlay, /key\('Q'\)\} شیرجه/)
  assert.match(overlay, /touch\('dive','شیرجه','شیرجه'\)/)
  assert.match(overlay, /key\('B'\)\} جهش شتاب‌دهنده/)
  const controls = readFileSync(new URL('../src/game/controls.js', import.meta.url), 'utf8')
  assert.match(controls, /KeyE:'grip', Space:'jump', KeyQ:'dive'/)
  const boost = readFileSync(new URL('../src/game/acrobatic.js', import.meta.url), 'utf8')
  assert.match(boost, /e\.code === 'KeyB' \|\| e\.code === 'KeyZ'/)
})
