import test from 'node:test'
import assert from 'node:assert/strict'
import { COMBAT_CONFIG, DRONE_SPAWNS, createCombatCore, findLockTarget } from '../src/game/combat.js'

test('findLockTarget selects the nearest living drone within range', () => {
  const drones = [
    { id: 'a', x: 30, y: 0, z: 0, alive: true },
    { id: 'b', x: 10, y: 0, z: 0, alive: false },
    { id: 'c', x: 18, y: 0, z: 0, alive: true },
    { id: 'd', x: 90, y: 0, z: 0, alive: true },
  ]
  const pick = findLockTarget({ x: 0, y: 0, z: 0 }, drones, 50)
  assert.equal(pick?.drone.id, 'c')
  assert.equal(pick?.dist, 18)
  assert.equal(findLockTarget({ x: 200, y: 0, z: 0 }, drones, 50), null)
})

test('web-strike deals normal damage, boost one-shots, and kills persist counter', () => {
  const events = { hits: 0, destroys: 0 }
  const spawns = [{ id: 's1', x: 0, y: 10, z: 0, orbitR: 0, speed: 0, label: 'تست' }]
  const core = createCombatCore({
    spawns,
    onHit: () => events.hits++,
    onDestroy: () => events.destroys++,
  })

  // Lock on from 12m away
  const st = core.step(0.016, { x: 12, y: 10, z: 0 })
  assert.equal(st.locked?.id, 's1')

  // First normal strike deals 1 damage (drone survives with 1 HP)
  const hit1 = core.damageDrone(core.drones[0], COMBAT_CONFIG.strikeDmgNormal)
  assert.equal(hit1, false)
  assert.equal(core.drones[0].hp, 1)
  assert.equal(events.hits, 1)

  // Second strike kills drone
  const hit2 = core.damageDrone(core.drones[0], COMBAT_CONFIG.strikeDmgNormal)
  assert.equal(hit2, true)
  assert.equal(core.drones[0].alive, false)
  assert.equal(events.destroys, 1)
  assert.equal(core.kills, 1)

  // Drone respawns after respawnSec
  core.step(COMBAT_CONFIG.respawnSec + 0.5, { x: 200, y: 10, z: 0 })
  assert.equal(core.drones[0].alive, true)
  assert.equal(core.drones[0].hp, COMBAT_CONFIG.droneMaxHp)

  // Boost body-slam one-shots drone (2 dmg)
  core.step(0.05, { x: 2, y: 10, z: 0 }, { boosting: true })
  assert.equal(core.drones[0].alive, false)
  assert.equal(core.kills, 2)
})

test('EMP telegraph damages player, zero HP triggers respawn, and out-of-combat regenerates', () => {
  let hits = 0
  let respawns = 0
  const spawns = [{ id: 'e1', x: 0, y: 0, z: 0, orbitR: 0, speed: 0, label: 'تست' }]
  const core = createCombatCore({
    spawns,
    onPlayerHit: () => hits++,
    onRespawn: () => respawns++,
  })

  // Step until first telegraph starts + fires EMP
  for (let i = 0; i < 40; i++) core.step(0.1, { x: 20, y: 0, z: 0 })
  assert.ok(hits >= 1, 'expected at least 1 EMP hit')
  assert.ok(core.hp < COMBAT_CONFIG.maxPlayerHp)

  // Step far away -> HP regenerates back to max
  for (let i = 0; i < 80; i++) core.step(0.2, { x: 500, y: 0, z: 0 })
  assert.equal(core.hp, COMBAT_CONFIG.maxPlayerHp)

  // Stay in range long enough to trigger zero-HP respawn
  for (let i = 0; i < 200 && respawns === 0; i++) core.step(0.2, { x: 20, y: 0, z: 0 })
  assert.equal(respawns, 1)
  assert.equal(core.hp, COMBAT_CONFIG.maxPlayerHp)
})

test('DRONE_SPAWNS defines 8 labeled Persian patrol stations', () => {
  assert.equal(DRONE_SPAWNS.length, 8)
  for (const s of DRONE_SPAWNS) {
    assert.match(s.label, /[\u0600-\u06FF]/)
  }
})

test('onTelegraph fires before EMP hit and dead drones are excluded from alive list', () => {
  let warned = 0
  const spawns = [{ id: 'w1', x: 0, y: 0, z: 0, orbitR: 0, speed: 0, label: 'هشدار' }]
  const core = createCombatCore({ spawns, onTelegraph: () => warned++ })
  for (let i = 0; i < 30 && warned === 0; i++) core.step(0.1, { x: 15, y: 0, z: 0 })
  assert.equal(warned, 1)
  core.damageDrone(core.drones[0], 2)
  assert.equal(core.drones.filter(d => d.alive).length, 0)
})

test('consecutive kills build combo multiplier and expire after window', () => {
  const awards = []
  const spawns = [
    { id: 'c1', x: 0, y: 0, z: 0, orbitR: 0, speed: 0, label: 'اول' },
    { id: 'c2', x: 10, y: 0, z: 0, orbitR: 0, speed: 0, label: 'دوم' },
  ]
  const core = createCombatCore({
    spawns,
    onDestroy: (_d, _t, combo, bonus) => awards.push({ combo, bonus }),
  })
  core.damageDrone(core.drones[0], 2)
  core.damageDrone(core.drones[1], 2)
  assert.deepEqual(awards, [
    { combo: 1, bonus: COMBAT_CONFIG.comboReward },
    { combo: 2, bonus: COMBAT_CONFIG.comboReward * 2 },
  ])
  for (let i = 0; i < 80; i++) core.step(0.2, { x: 200, y: 0, z: 0 })
  const st = core.step(0.1, { x: 200, y: 0, z: 0 })
  assert.equal(st.combo, 0)
})
