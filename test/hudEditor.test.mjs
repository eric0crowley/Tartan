import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HUD_WIDGETS,
  HUD_PRESETS,
  clampWidget,
  normalizeHudLayout,
  presetHudLayout,
  isDefaultLayout,
  getStickZone,
  getOrientation,
  extractHudLayout,
  setHudLayoutForOrientation,
} from '../src/game/input/hudLayout.js'

test('clampWidget constrains offset, scale and opacity safely', () => {
  const res = clampWidget({ dx: 999, dy: -999, scale: 5, opacity: 0.01 })
  assert.equal(res.dx, 85)
  assert.equal(res.dy, -85)
  assert.equal(res.scale, 1.6)
  assert.equal(res.opacity, 0.3)

  const bad = clampWidget({ dx: NaN, dy: 'oops', scale: Infinity, opacity: undefined })
  assert.deepEqual(bad, { dx: 0, dy: 0, scale: 1, opacity: 1 })
})

test('normalizeHudLayout fills missing widgets cleanly', () => {
  const norm = normalizeHudLayout({ grip: { dx: -12.345, scale: 1.25 } })
  assert.equal(Object.keys(norm).length, HUD_WIDGETS.length)
  assert.deepEqual(norm.grip, { dx: -12.34, dy: 0, scale: 1.25, opacity: 1 })
  assert.deepEqual(norm.jump, { dx: 0, dy: 0, scale: 1, opacity: 1 })
})

test('presets are valid, normalized and leftHand mirrors stick zone', () => {
  assert.ok(HUD_PRESETS.length >= 4)
  assert.equal(isDefaultLayout(presetHudLayout('default')), true)
  const left = presetHudLayout('leftHand')
  assert.equal(isDefaultLayout(left), false)
  assert.ok(left.grip.dx < -50)
  assert.ok(left.stick.dx > 50)
  const zDef = getStickZone(presetHudLayout('default'), 400, 800)
  const zLeft = getStickZone(left, 400, 800)
  assert.equal(zDef.minX, 0)
  assert.ok(zLeft.minX > 200)
})

test('separate landscape and portrait HUD profiles migrate and persist independently', () => {
  assert.equal(getOrientation(844, 390), 'landscape')
  assert.equal(getOrientation(390, 844), 'portrait')

  const legacyFlat = presetHudLayout('bigRight')
  assert.deepEqual(extractHudLayout(legacyFlat, 'landscape'), legacyFlat)
  assert.deepEqual(extractHudLayout(legacyFlat, 'portrait'), legacyFlat)

  const compact = presetHudLayout('compact')
  const profiled = setHudLayoutForOrientation(legacyFlat, 'portrait', compact)
  assert.deepEqual(extractHudLayout(profiled, 'landscape'), legacyFlat)
  assert.deepEqual(extractHudLayout(profiled, 'portrait'), compact)

  const left = presetHudLayout('leftHand')
  const updated = setHudLayoutForOrientation(profiled, 'landscape', left)
  assert.deepEqual(extractHudLayout(updated, 'landscape'), left)
  assert.deepEqual(extractHudLayout(updated, 'portrait'), compact)
})

test('all five combat controls are independent persisted widgets', () => {
  const ids = ['strike', 'heavy', 'guard', 'emote', 'moves'].map(id => `combat-${id}`)
  const combat = HUD_WIDGETS.filter(w => w.id.startsWith('combat-'))
  assert.deepEqual(combat.map(w => w.id), ids)
  assert.equal(new Set(combat.map(w => w.selector)).size, 5)
  const portrait = normalizeHudLayout(Object.fromEntries(ids.map((id, i) => [id, { dx: i * 3, dy: -i, scale: 1.2, opacity: 0.5 }])))
  const layouts = setHudLayoutForOrientation(null, 'portrait', portrait)
  assert.deepEqual(extractHudLayout(layouts, 'portrait'), portrait)
  assert.equal(extractHudLayout(layouts, 'landscape')['combat-heavy'].dx, 0)
})
