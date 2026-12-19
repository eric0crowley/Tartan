import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Bone, Group, Scene, Vector3 } from 'three'
import { createSparringBots, getComboRank, ARENA_RADIUS, PARRY_WINDOW } from '../src/game/sparring.js'
import { createMotor } from '../src/game/motor.js'
import { solids } from '../src/world/uptown/summit.js'
import { combatMove } from '../src/game/combatMoves.js'
import { CLIP_CATALOG, createRodinMocap } from '../src/player/rodinMocap.js'

const freshDeck = new Vector3(94, 460, 294)
const beat = 1 / 60
const light = combatMove('punch', 'combo')
const finisher = combatMove('kick_spin', 'combo')

function game(t) {
  // Real Three hierarchy and state machine; canvas paint is immaterial to the rules.
  const graphics = new Proxy({}, { get: () => () => {} })
  globalThis.document = { createElement: () => ({ getContext: () => graphics }) }
  const scene = new Scene()
  const arena = createSparringBots(scene, { random: () => 0 })
  arena.spawnNear(freshDeck, 0)
  t.after(() => { arena.destroy(); delete globalThis.document })
  const advance = (max, p = freshDeck, defense = null, until = () => false) => {
    for (let i = 0; i < max; i++) {
      const result = arena.update(beat, p, defense)
      if (result || until()) return result
    }
    return null
  }
  return { arena, advance, scene }
}

test('summit robots, including their recoil, stay on the real 460 m deck', t => {
  const { arena, advance } = game(t)
  const shapes = []
  solids({ solid(x, y, z, w, h, d, opts) { shapes.push({ x, y, z, w, h, d, ...opts }) } })
  const motor = createMotor({ shapes })
  for (let i = 0; i < 3; i++) {
    for (const unit of arena.group.children) {
      const p = unit.position
      assert.ok(Math.hypot(p.x - freshDeck.x, p.z - freshDeck.z) < ARENA_RADIUS)
      motor.reset([p.x, 460, p.z], 0)
      assert.equal(motor.position.y, 460)
      assert.equal(motor.action.mode, 'ground')
    }
    arena.tryHit(freshDeck, 0, finisher)
    advance(30)
  }
})

test('sparring is opt-in and a normal melee contact can score only one target', t => {
  const { arena, advance } = game(t)
  advance(240)
  assert.equal(arena.telegraph, 0)
  assert.deepEqual(arena.tryHit(freshDeck, 0, light), []) // player +Z; training units are toward camera forward (-Z)
  const hits = arena.tryHit(freshDeck, Math.PI, light)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].dmg, light.damage)
  assert.equal(arena.stats.combo, 1)
  assert.equal(arena.engaged, true)
  advance(100, freshDeck, null, () => arena.telegraph > 0)
  assert.ok(arena.telegraph > PARRY_WINDOW)
})

test('timed parry is distinct from guarding, and the next contact cashes in the counter once', t => {
  const { arena, advance } = game(t)
  arena.engage(freshDeck)
  advance(100, freshDeck, null, () => arena.telegraph > 0)
  assert.equal(arena.tryParry(freshDeck), null)
  advance(80, freshDeck, null, () => arena.telegraph > 0 && arena.telegraph <= PARRY_WINDOW)
  assert.equal(arena.tryParry(freshDeck.clone().add(new Vector3(0, 4, 0))), null)
  const target = arena.tryParry(freshDeck)
  assert.ok(target)
  assert.equal(arena.tryParry(freshDeck), null)
  assert.equal(arena.stats.parries, 1)
  const yaw = Math.atan2(target.x - freshDeck.x, target.z - freshDeck.z)
  const [counter] = arena.tryHit(freshDeck, yaw, light)
  assert.ok(counter.crit)
  assert.equal(counter.dmg, Math.round(light.damage * 1.8))
  const [normal] = arena.tryHit(freshDeck, yaw, light)
  assert.ok(normal && !normal.crit)
})

test('an early guard blocks without a counter; a missed defense drops the running combo', t => {
  const { arena, advance } = game(t)
  arena.tryHit(freshDeck, Math.PI, light)
  const guarded = advance(180, freshDeck, 'guard')
  assert.equal(guarded?.result, 'block')
  assert.equal(arena.stats.parries, 0)
  assert.equal(arena.stats.combo, 1)
  const opening = advance(260)
  assert.equal(opening?.result, 'hit')
  assert.equal(arena.stats.combo, 0)
})

test('the spin finisher sweeps the arena once, with KO, respawn and combo expiry', t => {
  const { arena, advance } = game(t)
  const first = arena.tryHit(freshDeck, 0, finisher)
  assert.equal(first.length, 3)
  assert.equal(arena.stats.combo, 1)
  const second = arena.tryHit(freshDeck, 0, finisher)
  assert.equal(second.filter(h => h.ko).length, 2)
  assert.equal(arena.stats.kos, 2)
  assert.ok(arena.stats.chain > 0.99)
  assert.notEqual(arena.stats.rank.code, 'D')
  // Quiet time outside the deck should never create more attacks.
  advance(540, new Vector3(95, 470, 294))
  assert.equal(arena.stats.combo, 0)
  assert.equal(arena.stats.chain, 0)
  assert.equal(arena.stats.rank.code, 'D')
  assert.equal(arena.tryHit(freshDeck, 0, finisher).length, 3)
  arena.setEnabled(false)
  assert.equal(arena.group.visible, false)
  assert.equal(arena.getNearestTarget(freshDeck, Math.PI), null)
})

test('bullet-time dive can launch the motor from a real support and land again', () => {
  const shapes = [{ x: 0, y: -1, z: 0, w: 40, d: 40, h: 2, tag: 'building' }]
  const motor = createMotor({ shapes })
  motor.reset([0, 0, 0], Math.PI)
  assert.equal(motor.action.mode, 'ground')
  assert.equal(motor.combatImpulse(Math.PI, 9.4, 4.8), true)
  motor.step(beat, beat, {})
  assert.equal(motor.action.mode, 'jump')
  assert.ok(motor.position.y > 0 && motor.position.z < 0)
  for (let i = 2; i < 90; i++) motor.step(i * beat, beat, {})
  assert.equal(motor.action.mode, 'ground')
  assert.equal(motor.position.y, 0)
})

test('accepted strikes play the curated attack windows; a preview never owns a damage profile', () => {
  const body = gunzipSync(readFileSync(new URL('../assets/hero/tartan.rodinrig', import.meta.url)))
  const rig = JSON.parse(body.subarray(16, 16 + body.readUInt32LE(8)))
  const scene = new Group(), root = new Group()
  root.name = 'TartanRodinRig'; scene.add(root)
  const bones = rig.bones.map(meta => {
    const b = new Bone()
    b.name = `r_${meta.name}`
    b.position.fromArray(meta.position).multiplyScalar(0.854)
    if (meta.parent < 0) b.position.y += 0.854
    b.quaternion.fromArray(meta.quaternion)
    return b
  })
  for (const [i, bone] of rig.bones.entries()) (bones[bone.parent] ?? root).add(bones[i])
  const events = []
  const bank = readFileSync(new URL('../out/mocap.bin', import.meta.url))
  const mocap = createRodinMocap(scene, bank, { onAction: e => events.push(e) })
  for (let i = 0; i < 6; i++) mocap.triggerStrike(false, 0, 'ground')
  assert.equal(events.at(-1).combo, 6)
  assert.equal(mocap.clip, 'kick_spin')
  assert.ok(mocap.phase > 0 && mocap.phase < finisher.at)
  for (let i = 0; i < 34; i++) mocap.update(scene, i * beat, beat, 0, false, { mode: 'ground' })
  assert.ok(mocap.phase >= finisher.at)
  assert.equal(mocap.triggerDodge(true), null)
  for (const [name, kind, trigger] of [
    ['kick_run', 'run_kick', () => mocap.triggerStrike(false, 8, 'ground')],
    ['kick_jump', 'air_kick', () => mocap.triggerStrike(false, 0, 'air')],
    ['kick_jump', 'air_kick', () => mocap.triggerStrike(true, 0, 'swing')],
  ]) {
    trigger()
    assert.equal(events.at(-1).kind, kind)
    assert.equal(mocap.clip, name)
    const profile = combatMove(name, kind)
    assert.ok(profile.at > (profile.lead ?? 0) && profile.damage > 0)
    for (let i = 0; i < 35; i++) mocap.update(scene, i * beat, beat, 0, false, { mode: 'ground' })
    trigger()
    assert.equal(mocap.phase, profile.lead ?? 0)
    mocap.triggerEmote(name)
    const ev = events.at(-1)
    assert.equal(combatMove(ev.name, ev.kind), null)
  }
})

test('the Persian move catalog and the style rank ladder are complete', () => {
  assert.equal(CLIP_CATALOG.length, 53)
  assert.equal(new Set(CLIP_CATALOG.map(c => c.idx)).size, 52)
  for (const c of CLIP_CATALOG) assert.doesNotMatch(c.label, /[A-Za-z]/, c.name)
  assert.deepEqual([0, 2, 4, 7, 10, 14, 19].map(n => getComboRank(n).code), ['D', 'C', 'B', 'A', 'S', 'SS', 'تارتن'])
})
