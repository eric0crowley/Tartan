import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseMocapBank, CLIP_CATALOG } from '../src/player/rodinMocap.js'

const USER_REQUIRED = [
  'idle', 'idle_cool', 'idle_fan', 'idle_watch', 'perch', 'sit', 'sit_polite',
  'walk', 'run', 'sprint', 'sprint_ninja', 'sneak', 'walk_hurt', 'run_panic',
  'jump', 'slide', 'roll', 'dive_maxpayne', 'wall_crawl', 'swim',
  'punch', 'punch_heavy', 'guard', 'kick', 'kick_push', 'kick_low', 'kick_hi',
  'kick_run', 'kick_jump', 'kick_spin', 'helicopter', 'hulk_smash', 'land_3pt', 'kipup',
  'hit_body', 'hit_guard_head', 'hit_guard_shoulder', 'hit_guard_back',
  'ko_gut', 'ko_hit', 'ko_fall', 'ko_back', 'ko_faint', 'ko_heavy', 'ko_cinema', 'ko_head',
  'dance_joy', 'mj_spin', 'dance_cool', 'karaoke', 'situps', 'dance_foot', 'dance_win',
]

test('TRMOCP01 bank contains all curated slots and the two supplemental gaits with valid unit quats', () => {
  const path = resolve('out/mocap.bin')
  assert.ok(existsSync(path), 'missing out/mocap.bin — run python3 scripts/export-rodin-mocap.py')
  const raw = readFileSync(path)
  const bank = parseMocapBank(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  assert.ok(bank, 'failed to parse TRMOCP01 header')
  assert.equal(bank.bones.length, 22)
  assert.equal(bank.fingers.length, 30)
  assert.equal(bank.names.length, 55)
  assert.equal(CLIP_CATALOG.length, 53)

  assert.deepEqual(CLIP_CATALOG.map(c=>c.name).sort(), [...USER_REQUIRED].sort())
  for (const name of [...USER_REQUIRED,'walk_city','run_light']) {
    const clip = bank.clips[name]
    assert.ok(clip, `missing user-selected clip: ${name}`)
    assert.ok(clip.dur > 0.4, `${name} dur too short: ${clip.dur}`)
    assert.ok(clip.n >= 6, `${name} too few frames: ${clip.n}`)
    assert.ok(Number.isFinite(clip.byteOffset) && clip.byteOffset + clip.n * clip.stride <= raw.byteLength)

    const dv = bank.dv
    for (let fi = 0; fi < clip.n; fi++) {
      const base = clip.byteOffset + fi * clip.stride
      const boneCount = 22 + (clip.hasFingers ? 30 : 0)
      for (let bi = 0; bi < boneCount; bi++) {
        const o = base + 6 + bi * 6
        const x = dv.getInt16(o, true) / 32767
        const y = dv.getInt16(o + 2, true) / 32767
        const z = dv.getInt16(o + 4, true) / 32767
        const normSq = x * x + y * y + z * z
        assert.ok(Number.isFinite(normSq) && normSq <= 1.005, `${name}[${fi}].bone[${bi}] invalid q=${normSq}`)
      }
    }
  }

  for (const [name,idx,travel] of [['walk_city',89,1.8452],['run_light',45,2.0068],['sprint',68,6.7832]]) {
    const c=bank.clips[name]
    assert.equal(c.idx,idx)
    assert.ok(c.loop && c.hasFingers && c.fps>=25, `full-speed gameplay gait: ${name}`)
    assert.equal(c.travel,travel)
    const {byteOffset:b,stride,n}=c
    for(const axis of [0,4]){
      assert.equal(bank.dv.getInt16(b+axis,true),0,'horizontal root starts detrended')
      assert.equal(bank.dv.getInt16(b+(n-1)*stride+axis,true),0,'horizontal root ends detrended')
    }
  }
  assert.ok(bank.clips.sprint_ninja.hasFingers && bank.clips.sprint_ninja.fps>=25)
  assert.equal(bank.clips.dance_foot.loop,false)
  assert.equal(bank.clips.dance_foot.dur,11.5)
  assert.ok(bank.clips.dance_foot.fps>=20)

  // Verify yaw-aligned diagonal sprint/sneak/kick_run corrections baked cleanly
  assert.ok(Math.abs(bank.clips.sprint.yawAlign) > 10, `sprint #68 yaw-align missing: ${bank.clips.sprint.yawAlign}`)
  assert.ok(Math.abs(bank.clips.sneak.yawAlign) > 25, `sneak #74 yaw-align missing: ${bank.clips.sneak.yawAlign}`)
  assert.ok(Math.abs(bank.clips.kick_run.yawAlign) > 10, `kick_run #32 yaw-align missing: ${bank.clips.kick_run.yawAlign}`)
  // Verify exact clip indices match tartan-blender-93.html
  assert.equal(bank.clips.idle.idx, 91)
  assert.equal(bank.clips.sprint_ninja.idx, 47)
  assert.equal(bank.clips.dive_maxpayne.idx, 3)
  assert.equal(bank.clips.hulk_smash.idx, 39)
  assert.equal(bank.clips.swim.idx, 62)
  assert.equal(bank.clips.wall_crawl.idx, 37)
  assert.equal(bank.clips.perch.idx, 81)
})
