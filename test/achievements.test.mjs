import test from 'node:test'
import assert from 'node:assert/strict'

function makeDom() {
  const store = new Map()
  const localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
    clear: () => store.clear(),
  }
  const makeEl = () => ({
    id: '',
    dir: '',
    innerHTML: '',
    classList: { add() {}, remove() {} },
    setAttribute() {},
    remove() {},
  })
  const document = {
    createElement: makeEl,
    body: { append() {} },
  }
  return { store, localStorage, document }
}

const env = makeDom()
globalThis.localStorage = env.localStorage
globalThis.document = env.document
globalThis.window = { localStorage: env.localStorage }

const { storage } = await import('../src/game/storage.js')
const { MISSIONS, recordMissionResult } = await import('../src/game/missions.js')
const { ACHIEVEMENTS, createAchievements } = await import('../src/game/achievements.js')

function resetAll() {
  env.store.clear()
  if (typeof storage.reset === 'function') storage.reset()
  for (const k of ['achievements', 'districtsSeen', 'totalBoosts', 'totalUpdrafts', 'totalSwings', 'totalAirTime', 'maxSpeedKmh', 'bestTrickPoints', 'missionProgress']) {
    storage.set(k, k === 'achievements' || k === 'districtsSeen' ? [] : k === 'missionProgress' ? {} : 0)
  }
}

test('ACHIEVEMENTS defines 10 strict, unique Persian milestones', () => {
  assert.equal(ACHIEVEMENTS.length, 10)
  const ids = new Set(ACHIEVEMENTS.map(a => a.id))
  assert.equal(ids.size, 10)
  for (const a of ACHIEVEMENTS) {
    assert.match(a.title, /[\u0600-\u06FF]/)
    assert.match(a.desc, /[\u0600-\u06FF]/)
  }
})

test('achievements reject premature unlocks and trigger exactly at the per-session target', () => {
  resetAll()
  const ach = createAchievements()
  // Huge lifetime totals must NOT unlock anything — that was the old barrage bug.
  storage.set('totalSwings', 9999)
  storage.set('totalAirTime', 9999)
  storage.set('maxSpeedKmh', 999)
  storage.set('bestTrickPoints', 999999)
  ach.noteStats({ swings: 149, airTime: 599, maxSpeed: 249, comboPoints: 14999 })
  assert.equal(ach.count(), 0)

  ach.noteStats({ swings: 150, airTime: 600, maxSpeed: 250, comboPoints: 15000 })
  for (const id of ['web_150', 'air_600', 'speed_250', 'combo_15000']) {
    assert.equal(ach.has(id), true, `expected ${id}`)
  }

  for (let i = 0; i < 39; i++) ach.noteBoost()
  assert.equal(ach.has('boost_40'), false)
  ach.noteBoost()
  assert.equal(ach.has('boost_40'), true)

  for (let i = 0; i < 14; i++) ach.noteUpdraft()
  assert.equal(ach.has('updraft_15'), false)
  ach.noteUpdraft()
  assert.equal(ach.has('updraft_15'), true)
  ach.dispose()
})

test('achievements reset per session (no lifetime carry-over) and photo_all needs all 6', () => {
  resetAll()
  const a1 = createAchievements()
  for (let i = 0; i < 6; i++) a1.noteUpdraft()
  a1.notePhoto(5, 6)
  assert.equal(a1.has('photo_all'), false)
  assert.equal(a1.has('updraft_15'), false)
  a1.dispose()

  // A fresh session starts from zero — the 6 updrafts from a1 must NOT carry over.
  const a2 = createAchievements()
  for (let i = 0; i < 6; i++) a2.noteUpdraft()
  assert.equal(a2.has('updraft_15'), false)
  for (let i = 0; i < 9; i++) a2.noteUpdraft()
  assert.equal(a2.has('updraft_15'), true)
  a2.notePhoto(6, 6)
  assert.equal(a2.has('photo_all'), true)
  a2.dispose()
})

test('night_gold rejects bronze-at-night + gold-by-day false positive and unlocks on real night gold', () => {
  resetAll()
  const ach = createAchievements()
  const m = MISSIONS[0]

  const nightBronze = recordMissionResult(m, { elapsed: 999, metCombo: false, completedNight: true })
  assert.equal(nightBronze.medal, 'bronze')
  assert.equal(nightBronze.entry.nightGold, false)
  ach.noteMissionComplete({ completedNight: true, medal: nightBronze.medal })
  assert.equal(ach.has('night_gold'), false)

  const dayGold = recordMissionResult(m, { elapsed: 1, metCombo: true, completedNight: false })
  assert.equal(dayGold.medal, 'gold')
  assert.equal(dayGold.entry.nightGold, false)
  ach.noteMissionComplete({ completedNight: false, medal: dayGold.medal })
  assert.equal(ach.has('night_gold'), false)

  const nightGold = recordMissionResult(m, { elapsed: 1, metCombo: true, completedNight: true })
  assert.equal(nightGold.entry.nightGold, true)
  ach.noteMissionComplete({ completedNight: true, medal: nightGold.medal })
  assert.equal(ach.has('night_gold'), true)
  ach.dispose()
})

test('explorer_all needs 5 districts and campaign_master requires gold on all 6 missions', () => {
  resetAll()
  const ach = createAchievements()
  for (const d of ['summit', 'river', 'bridge', 'tehran']) ach.noteDistrict(d)
  assert.equal(ach.has('explorer_all'), false)
  ach.noteDistrict('uptown')
  assert.equal(ach.has('explorer_all'), true)

  for (let i = 0; i < MISSIONS.length - 1; i++) {
    recordMissionResult(MISSIONS[i], { elapsed: 1, remaining: 99, metCombo: true })
  }
  ach.noteMissionComplete({ medal: 'gold' })
  assert.equal(ach.has('campaign_master'), false)

  recordMissionResult(MISSIONS[MISSIONS.length - 1], { elapsed: 1, remaining: 99, metCombo: true })
  ach.noteMissionComplete({ medal: 'gold' })
  assert.equal(ach.has('campaign_master'), true)
  ach.dispose()
})
