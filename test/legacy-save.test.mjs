import test from 'node:test'
import assert from 'node:assert/strict'
const data = new Map()
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, String(value)),
  removeItem: key => data.delete(key),
}
const { storage } = await import('../src/game/storage.js')
const { saveManager } = await import('../src/game/save.js')
const { MISSIONS, recordMissionResult } = await import('../src/game/missions.js')

test('legacy achievement fields do not interfere with saves and unrelated records', () => {
  const missionProgress = { legacy: { medal: 'gold' } }
  const runs = [{ time: 42.1, date: 5, suit: 2 }]
  localStorage.setItem('tartan_saves_v2', JSON.stringify({ slot1: {
    savedAt: 100, achievements: ['old'], bestTrickPoints: 456, bestCombo: 8,
    maxSpeedKmh: 121, totalSwings: 50, totalAirTime: 20, totalBoosts: 7,
    missionProgress, runs, position: [1, 2, 3],
  }}))
  const loaded = saveManager.loadSlot('slot1')
  assert.deepEqual(loaded.position, [1, 2, 3])
  assert.equal(storage.get('bestTrickPoints'), 456)
  assert.equal(storage.get('bestCombo'), 8)
  assert.equal(storage.get('maxSpeedKmh'), 121)
  assert.deepEqual(storage.get('missionProgress'), missionProgress)
  assert.deepEqual(storage.get('runs'), runs)
  const next = saveManager.saveToSlot('slot2', { position: [1, 2, 3] })
  assert.equal('achievements' in next, false)
  assert.deepEqual(next.missionProgress, missionProgress)
  assert.deepEqual(next.runs, runs)
  assert.deepEqual(saveManager.getSlot('slot1').achievements, ['old'])
})

test('night gold remains distinct from bronze at night and gold by day', () => {
  storage.set('missionProgress', {})
  const m = MISSIONS[0]
  const bronze = recordMissionResult(m, { elapsed: 999, metCombo: false, completedNight: true })
  assert.equal(bronze.medal, 'bronze')
  assert.equal(bronze.entry.nightGold, false)
  const day = recordMissionResult(m, { elapsed: 1, metCombo: true, completedNight: false })
  assert.equal(day.medal, 'gold')
  assert.equal(day.entry.nightGold, false)
  const night = recordMissionResult(m, { elapsed: 1, metCombo: true, completedNight: true })
  assert.equal(night.entry.nightGold, true)
})
