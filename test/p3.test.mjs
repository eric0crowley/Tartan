import test from 'node:test'
import assert from 'node:assert/strict'
import { UPDRAFTS } from '../src/game/updrafts.js'
import { PHOTO_SPOTS } from '../src/game/photoChallenges.js'
import { faText } from '../src/world/faType.js'

test('thermal wind updrafts are placed in safe finite air volumes', () => {
  assert.ok(UPDRAFTS.length >= 10)
  const ids = new Set()
  for (const u of UPDRAFTS) {
    assert.ok(!ids.has(u.id), `duplicate updraft id ${u.id}`)
    ids.add(u.id)
    assert.ok(Number.isFinite(u.x) && Number.isFinite(u.y) && Number.isFinite(u.z))
    assert.ok(u.r >= 8 && u.h >= 60 && u.boost >= 25)
    assert.ok(/[\u0600-\u06FF]/.test(u.label), `updraft label must be Persian: ${u.label}`)
  }
  for (const lm of ['summit_rise', 'west_tower', 'heart_east']) {
    assert.ok(ids.has(lm), `missing landmark updraft ${lm}`)
  }
})

test('photo challenge spots cover core city skyline viewpoints', () => {
  const ids = new Set(PHOTO_SPOTS.map(s => s.id))
  for (const req of ['west', 'heart', 'midtown', 'damavand', 'summit', 'bridge']) {
    assert.ok(ids.has(req), `missing photo spot ${req}`)
  }
  for (const s of PHOTO_SPOTS) {
    assert.ok(s.points >= 200 && s.maxDist > 200)
    assert.ok(/[\u0600-\u06FF]/.test(s.name), `photo spot name must be Persian: ${s.name}`)
  }
})

test('Tehran neon signage localization maps common labels to Persian', () => {
  assert.equal(faText('RADIO'), 'رادیو')
  assert.equal(faText('HOTEL'), 'هتل')
  assert.equal(faText('EAST RIVER'), 'رودخانه شرق')
  assert.equal(faText('8 PM    THUR TO SUN'), '۲۰ شب · پنجشنبه تا یکشنبه')
  assert.equal(faText('S P E E D   S H O P'), 'فروشگاه سرعت')
  assert.equal(faText('LAUNDRY'), 'خشکشویی')
  assert.ok(/[\u0600-\u06FF]/.test(faText('OBSERVATORY')))
})
