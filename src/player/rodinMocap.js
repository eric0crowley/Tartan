// Full-body 52-bone DRCRIG01 AAA mocap engine powered by the user's exact 52 curated
// animations from `tartan-blender-93.html` plus two gameplay gaits (`TRMOCP01`).
// Preserves canonical T-pose arm/hand/finger alignment, smooth zero-GC SLERP crossfades,
// context-aware parkour/combat combos, and single-arm web-line aiming IK.
import * as T from 'three'
import { combatMove } from '../game/combatMoves.js'
import { gaitSample, stanceFraction, strideMetres, groundBlend, stepRate } from './gait.js'
import { footPlant } from './footPlant.js'
import { traversalPose, landingCompression } from './traversalPose.js'

const { clamp, lerp, smoothstep } = T.MathUtils
const AXIS_X = new T.Vector3(1,0,0), AXIS_Z = new T.Vector3(0,0,1)
// #37 crawls across the studio in +X on a horizontal plane. Map that
// planar take onto +Y, with its contact plane in front of the hero (+Z).
const CLIMB_FRAME = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,1,0), new T.Vector3(0,0,-1), new T.Vector3(-1,0,0)))

const MAGIC = 'TRMOCP01'
const INV_I16 = 1 / 32767
const INV_POS = 1 / 4000

// Complete Persian catalog matching every clip the user hand-picked from tartan-blender-93.html
export const CLIP_CATALOG = [
  // Combat / Kicks / Punches / Guard / Signature
  { name: 'punch',              idx: 5,  cat: 'combat', label: 'مشت مستقیم' },
  { name: 'kick',               idx: 60, cat: 'combat', label: 'لگد جانانه' },
  { name: 'kick_push',          idx: 33, cat: 'combat', label: 'لگد هل‌دهنده' },
  { name: 'kick_low',           idx: 77, cat: 'combat', label: 'لگد سریع' },
  { name: 'kick_hi',            idx: 84, cat: 'combat', label: 'لگد بلند' },
  { name: 'kick_spin',          idx: 36, cat: 'combat', label: 'ضربه چرخشی پا' },
  { name: 'kick_run',           idx: 32, cat: 'combat', label: 'لگد وسط دویدن' },
  { name: 'kick_jump',          idx: 19, cat: 'combat', label: 'لگد پرشی مورتال کمبت' },
  { name: 'helicopter',         idx: 18, cat: 'combat', label: 'پای هلیکوپتری ۳۶۰°' },
  { name: 'hulk_smash',         idx: 39, cat: 'combat', label: 'پرش و ضربه هالک!' },
  { name: 'land_3pt',           idx: 39, cat: 'combat', label: 'فرود سه‌نقطه‌ای قهرمانی' },
  { name: 'punch_heavy',        idx: 22, cat: 'combat', label: 'مشت سنگین / پرتاب' },
  { name: 'kipup',              idx: 35, cat: 'combat', label: 'جهش بروس‌لی' },
  { name: 'guard',              idx: 8,  cat: 'combat', label: 'گارد بوکس و رقص پا' },
  // Parkour / Locomotion / NPC
  { name: 'dive_maxpayne',      idx: 3,  cat: 'parkour', label: 'شیرجه مکس پین' },
  { name: 'jump',               idx: 48, cat: 'parkour', label: 'پرش حین دویدن' },
  { name: 'slide',              idx: 49, cat: 'parkour', label: 'لیز خوردن سریع' },
  { name: 'roll',               idx: 43, cat: 'parkour', label: 'قل خوردن به جلو' },
  { name: 'sprint_ninja',       idx: 47, cat: 'parkour', label: 'دویدن نینجایی ناروتو' },
  { name: 'sprint',             idx: 68, cat: 'parkour', label: 'دویدن جدی' },
  { name: 'run',                idx: 50, cat: 'parkour', label: 'دویدن تاکتیکی' },
  { name: 'walk',               idx: 54, cat: 'parkour', label: 'راه‌رفتن (کاراکتر/دشمن)', role: 'npc' },
  { name: 'sneak',              idx: 74, cat: 'parkour', label: 'مخفی‌کاری هوشیار' },
  { name: 'walk_hurt',          idx: 29, cat: 'parkour', label: 'راه‌رفتن آسیب‌دیده' },
  { name: 'run_panic',          idx: 25, cat: 'parkour', label: 'فرار وحشت‌زده (شهروند)', role: 'npc' },
  { name: 'wall_crawl',         idx: 37, cat: 'parkour', label: 'خزیدن روی دیوار (عنکبوتی)' },
  { name: 'swim',               idx: 62, cat: 'parkour', label: 'شنا در آب' },
  // Dance / Workout
  { name: 'dance_joy',          idx: 28, cat: 'dance', label: 'رقص شادی' },
  { name: 'mj_spin',            idx: 40, cat: 'dance', label: 'چرخش مایکل جکسون' },
  { name: 'dance_cool',         idx: 52, cat: 'dance', label: 'رقص باحال' },
  { name: 'dance_foot',         idx: 63, cat: 'dance', label: 'رقص پا' },
  { name: 'dance_win',          idx: 67, cat: 'dance', label: 'رقص پیروزی خنده‌دار' },
  { name: 'karaoke',            idx: 56, cat: 'dance', label: 'آواز کارائوکه' },
  { name: 'situps',             idx: 58, cat: 'dance', label: 'ورزش دراز و نشست' },
  // Idle / Perch / Sit
  { name: 'idle',               idx: 91, cat: 'idle', label: 'آماده‌باش اصلی' },
  { name: 'idle_cool',          idx: 41, cat: 'idle', label: 'ایستادن خفن (استراحت)' },
  { name: 'idle_fan',           idx: 14, cat: 'idle', label: 'گرمشه / باد زدن' },
  { name: 'idle_watch',         idx: 64, cat: 'idle', label: 'نگاه به ساعت (وقت نداریم!)' },
  { name: 'perch',              idx: 81, cat: 'idle', label: 'نشستن ددپول روی لبه' },
  { name: 'sit',                idx: 57, cat: 'idle', label: 'نشستن عادی' },
  { name: 'sit_polite',         idx: 85, cat: 'idle', label: 'نشستن مؤدبانه' },
  // Hit Reactions & Knockouts
  { name: 'hit_body',           idx: 4,  cat: 'ko', label: 'ضربه‌خوردن' },
  { name: 'hit_guard_head',     idx: 27, cat: 'ko', label: 'ضربه به سر در گارد بوکس' },
  { name: 'hit_guard_shoulder', idx: 34, cat: 'ko', label: 'ضربه به شانه در گارد' },
  { name: 'hit_guard_back',     idx: 44, cat: 'ko', label: 'دفع ضربه با گارد' },
  { name: 'ko_gut',             idx: 6,  cat: 'ko', label: 'ضربه شکم و سقوط' },
  { name: 'ko_hit',             idx: 12, cat: 'ko', label: 'ضربه و ناک‌اوت' },
  { name: 'ko_fall',            idx: 15, cat: 'ko', label: 'افتادن بعد ضربه' },
  { name: 'ko_back',            idx: 55, cat: 'ko', label: 'پرت شدن به عقب' },
  { name: 'ko_faint',           idx: 61, cat: 'ko', label: 'غش کردن / بیهوشی' },
  { name: 'ko_heavy',           idx: 69, cat: 'ko', label: 'ضربه مرگبار' },
  { name: 'ko_cinema',          idx: 75, cat: 'ko', label: 'سقوط سینمایی' },
  { name: 'ko_head',            idx: 82, cat: 'ko', label: 'ضربه به ملاج!' },
]

export const CATALOG_BY_NAME = Object.fromEntries(CLIP_CATALOG.map(c => [c.name, c]))

const IDLE_CYCLE = ['idle', 'idle_cool', 'idle_fan', 'idle', 'idle_watch']
const LIGHT_COMBO = ['punch', 'kick', 'kick_push', 'kick_low', 'kick_hi', 'kick_spin']
const HEAVY_CYCLE = ['hulk_smash', 'helicopter', 'punch_heavy', 'kipup']
const GUARD_HITS = ['hit_guard_head', 'hit_guard_shoulder', 'hit_guard_back', 'hit_body']
const EMOTE_CYCLE = [
  'dance_joy', 'mj_spin', 'dance_cool', 'dance_win', 'dance_foot',
  'karaoke', 'situps', 'idle_watch', 'idle_fan', 'idle_cool',
  'perch', 'sit_polite', 'sit', 'kipup',
]
const SHOCKWAVE_CLIPS = new Set(['hulk_smash', 'helicopter', 'kick_jump', 'kick_run', 'dive_maxpayne', 'punch_heavy', 'land_3pt'])

export function parseMocapBank(buffer) {
  if (!buffer || buffer.byteLength < 16) return null
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  const magic = String.fromCharCode(...bytes.subarray(0, 8))
  if (magic !== MAGIC) return null
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const jsonLen = dv.getUint32(8, true)
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + jsonLen)))
  const baseOff = 12 + jsonLen
  const clips = {}
  for (const c of meta.clips) {
    clips[c.name] = {
      ...c,
      byteOffset: baseOff + c.offset,
    }
  }
  return {
    version: meta.version,
    bones: meta.bones,
    fingers: meta.fingers,
    mixamoHipY: meta.mixamoHipY || 1.0427,
    dv,
    clips,
    names: Object.keys(clips),
  }
}

export function createRodinMocap(assetScene, mocapBuffer, { onAction } = {}) {
  const bank = parseMocapBank(mocapBuffer)
  const rigRoot = assetScene.getObjectByName('TartanRodinRig')
  if (!bank || !rigRoot) return null

  const rBones = {}
  rigRoot.traverse(o => {
    if (o.isBone && o.name?.startsWith('r_')) rBones[o.name.slice(2)] = o
  })
  if (!rBones.Hips) return null

  // Capture pristine DRCRIG01 rest pose once before any animation runs
  assetScene.updateMatrixWorld(true)
  const bindLocalPos = {}
  const bindLocalQ = {}
  const bindWorldQ = {}
  const bindWorldPos = {}
  const parentName = {}
  const allNames = [...bank.bones, ...bank.fingers]
  for (const name of allNames) {
    const b = rBones[name]
    if (!b) continue
    bindLocalPos[name] = b.position.clone()
    bindLocalQ[name] = b.quaternion.clone()
    bindWorldQ[name] = new T.Quaternion()
    bindWorldPos[name] = new T.Vector3()
    b.getWorldQuaternion(bindWorldQ[name])
    b.getWorldPosition(bindWorldPos[name])
    parentName[name] = b.parent?.name?.startsWith('r_') ? b.parent.name.slice(2) : null
  }

  // Canonical T-pose alignment maps DRCRIG01's relaxed A-pose (-66° arms, -70° hands/fingers)
  // directly onto Mixamo's exact T-pose rest directions so delta quaternions land with 0° offset!
  const MIXAMO_CHILD = {
    LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'LeftHandMiddle1',
    RightArm: 'RightForeArm', RightForeArm: 'RightHand', RightHand: 'RightHandMiddle1',
    LeftHandThumb1: 'LeftHandThumb2', LeftHandThumb2: 'LeftHandThumb3',
    LeftHandIndex1: 'LeftHandIndex2', LeftHandIndex2: 'LeftHandIndex3',
    LeftHandMiddle1: 'LeftHandMiddle2', LeftHandMiddle2: 'LeftHandMiddle3',
    LeftHandRing1: 'LeftHandRing2', LeftHandRing2: 'LeftHandRing3',
    LeftHandPinky1: 'LeftHandPinky2', LeftHandPinky2: 'LeftHandPinky3',
    RightHandThumb1: 'RightHandThumb2', RightHandThumb2: 'RightHandThumb3',
    RightHandIndex1: 'RightHandIndex2', RightHandIndex2: 'RightHandIndex3',
    RightHandMiddle1: 'RightHandMiddle2', RightHandMiddle2: 'RightHandMiddle3',
    RightHandRing1: 'RightHandRing2', RightHandRing2: 'RightHandRing3',
    RightHandPinky1: 'RightHandPinky2', RightHandPinky2: 'RightHandPinky3',
  }
  const mixamoTargetDir = (name) => {
    if (name.startsWith('LeftHandThumb')) return new T.Vector3(0.775, -0.447, 0.447).normalize()
    if (name.startsWith('RightHandThumb')) return new T.Vector3(-0.775, -0.447, 0.447).normalize()
    if (name.startsWith('Left')) return new T.Vector3(1, 0, 0)
    if (name.startsWith('Right')) return new T.Vector3(-1, 0, 0)
    return null
  }
  const rAlign = {}
  const rTposeWorldQ = {}
  for (const name of allNames) {
    const bq = bindWorldQ[name]
    if (!bq) continue
    const child = MIXAMO_CHILD[name]
    const target = mixamoTargetDir(name)
    let al = new T.Quaternion()
    if (child && target && bindWorldPos[name] && bindWorldPos[child]) {
      const dir = bindWorldPos[child].clone().sub(bindWorldPos[name])
      if (dir.lengthSq() > 1e-8) al.setFromUnitVectors(dir.normalize(), target)
    } else if (name.endsWith('3') && parentName[name] && rAlign[parentName[name]]) {
      al.copy(rAlign[parentName[name]])
    }
    rAlign[name] = al
    rTposeWorldQ[name] = al.clone().multiply(bq).normalize()
  }

  const rodinHipY = bindWorldPos.Hips?.y || 0.959
  const hipScale = rodinHipY / bank.mixamoHipY
  const nCore = bank.bones.length
  const nFing = bank.fingers.length
  const nAll = allNames.length
  const parentIdx = allNames.map(n => {
    const p = parentName[n]
    return p ? allNames.indexOf(p) : -1
  })

  // Pre-allocated scratch buffers for zero-GC 60/120fps playback & smooth crossfade
  const poseCur = Array.from({ length: nAll }, () => new T.Quaternion())
  const posePrev = Array.from({ length: nAll }, () => new T.Quaternion())
  const poseTarget = Array.from({ length: nAll }, () => new T.Quaternion())
  const hipCur = new T.Vector3(bindLocalPos.Hips.x, bindLocalPos.Hips.y, bindLocalPos.Hips.z)
  const hipPrev = hipCur.clone()
  const hipTarget = hipCur.clone()
  const hipGait = hipCur.clone()
  const poseGait = Array.from({ length:nAll }, ()=>new T.Quaternion())
  const plants = footPlant(rBones)
  const gaitChoice = {a:null,b:null,mix:0}, stepA = {u:0,0:0,1:0}, stepB = {...stepA}
  const bodyQ = new T.Quaternion(), rootQ = new T.Quaternion()
  let steps = 0, gaitSpeed = 0, yaw = 0, lastGait = null, style = null
  let left = 0, right = 0, leftLift = 0, rightLift = 0, flightTime = 0

  for (let i = 0; i < nAll; i++) {
    const q = bindWorldQ[allNames[i]]
    if (q) { poseCur[i].copy(q); posePrev[i].copy(q); poseTarget[i].copy(q) }
  }

  const _q0 = new T.Quaternion()
  const _q1 = new T.Quaternion()
  const _qDelta = new T.Quaternion()
  const _qInvPar = new T.Quaternion()
  const _worldOut = {}
  for (const name of allNames) _worldOut[name] = new T.Quaternion()

  // Single-arm aim IK scratch vectors (keeps web-line literally glued to palm cuff!)
  const _shPos = new T.Vector3()
  const _elPos = new T.Vector3()
  const _haPos = new T.Vector3()
  const _aimDir = new T.Vector3()
  const _curDir = new T.Vector3()
  const _armDelta = new T.Quaternion()
  const _foreDelta = new T.Quaternion()
  const _rootInv = new T.Quaternion()
  const _anchorLocal = new T.Vector3()
  const _invQ = new T.Quaternion()

  let actionCb = onAction || null
  let activeName = 'idle'
  let phase = 0
  let blend = 1
  let blendDur = 0.22
  let idleIdx = 0
  let idleTimer = 0
  let idleDur = 6.0
  let comboIdx = 0
  let comboResetTimer = 0
  let heavyIdx = 0
  let guardHitIdx = 0
  let actionTimer = 0
  let actionClip = null
  let actionHoldLoop = false
  let actionRate = 1.05
  let actionKind = null
  let emoteIdx = -1
  let guardMode = false
  let crouchMode = false
  let hurtMode = false
  let lastSpeed = 0
  let lastMode = 'ground'
  let forceClip = null
  let forceTime = null
  let lastLandWasHeavy = false

  function notifyAction(name, kind, extra = {}) {
    if (!actionCb) return
    const meta = CATALOG_BY_NAME[name]
    actionCb({
      name,
      idx: meta?.idx ?? 0,
      label: meta?.label ?? name,
      kind,
      shockwave: SHOCKWAVE_CLIPS.has(name),
      ...extra,
    })
  }

  function startClip(nextName, dur = 0.18, restart = false) {
    const next = bank.clips[nextName]
    if (!next || (!restart && nextName === activeName)) return
    for (let i = 0; i < nAll; i++) posePrev[i].copy(poseCur[i])
    hipPrev.copy(hipCur)
    activeName = nextName
    phase = 0
    blend = 0
    blendDur = Math.max(0.06, dur)
  }

  function readQuat(dv, off, out) {
    const x = dv.getInt16(off, true) * INV_I16
    const y = dv.getInt16(off + 2, true) * INV_I16
    const z = dv.getInt16(off + 4, true) * INV_I16
    const wSq = 1 - (x * x + y * y + z * z)
    out.set(x, y, z, wSq > 0 ? Math.sqrt(wSq) : 0).normalize()
  }

  function sampleClip(clip, tSec) {
    const uRaw = tSec / Math.max(0.05, clip.dur)
    const u = clip.loop ? ((uRaw % 1) + 1) % 1 : Math.min(1, Math.max(0, uRaw))
    const f = u * (clip.n - 1)
    const i0 = Math.floor(f)
    const i1 = clip.loop ? (i0 + 1) % clip.n : Math.min(clip.n - 1, i0 + 1)
    const frac = f - i0
    const dv = bank.dv
    const base0 = clip.byteOffset + i0 * clip.stride
    const base1 = clip.byteOffset + i1 * clip.stride

    const hx = (dv.getInt16(base0, true) * (1 - frac) + dv.getInt16(base1, true) * frac) * INV_POS
    const hy = (dv.getInt16(base0 + 2, true) * (1 - frac) + dv.getInt16(base1 + 2, true) * frac) * INV_POS
    const hz = (dv.getInt16(base0 + 4, true) * (1 - frac) + dv.getInt16(base1 + 4, true) * frac) * INV_POS
    hipTarget.set(
      bindLocalPos.Hips.x + hx * hipScale,
      hy * hipScale,
      bindLocalPos.Hips.z + hz * hipScale,
    )

    for (let i = 0; i < nCore; i++) {
      const bName = bank.bones[i]
      const bq = rTposeWorldQ[bName]
      if (!bq) continue
      const o = 6 + i * 6
      readQuat(dv, base0 + o, _q0)
      readQuat(dv, base1 + o, _q1)
      if (_q0.dot(_q1) < 0) _q1.set(-_q1.x, -_q1.y, -_q1.z, -_q1.w)
      _qDelta.copy(_q0).slerp(_q1, frac).normalize()
      poseTarget[i].copy(_qDelta).multiply(bq).normalize()
    }

    const fBase = 6 + nCore * 6
    for (let j = 0; j < nFing; j++) {
      const idx = nCore + j
      const bName = bank.fingers[j]
      const bq = rTposeWorldQ[bName]
      if (!bq) continue
      if (clip.hasFingers) {
        const o = fBase + j * 6
        readQuat(dv, base0 + o, _q0)
        readQuat(dv, base1 + o, _q1)
        if (_q0.dot(_q1) < 0) _q1.set(-_q1.x, -_q1.y, -_q1.z, -_q1.w)
        _qDelta.copy(_q0).slerp(_q1, frac).normalize()
        poseTarget[idx].copy(_qDelta).multiply(bq).normalize()
      } else {
        const pIdx = parentIdx[idx]
        const pq = pIdx >= 0 ? poseTarget[pIdx] : bindWorldQ[bName]
        poseTarget[idx].copy(pq).multiply(bindLocalQ[bName]).normalize()
      }
    }
  }

  function applyWorldPoses() {
    rBones.Hips.position.copy(hipCur)
    for (let i = 0; i < nAll; i++) {
      const name = allNames[i]
      const b = rBones[name]
      if (!b) continue
      const wq = poseCur[i]
      _worldOut[name].copy(wq)
      const pName = parentName[name]
      if (pName && _worldOut[pName]) {
        _qInvPar.copy(_worldOut[pName]).invert()
        b.quaternion.copy(_qInvPar).multiply(wq).normalize()
      } else {
        b.quaternion.copy(wq)
      }
    }
  }

  function aimWebArm(playerRoot, anchorWorld, side, weight) {
    const shName = side === 'left' ? 'LeftArm' : 'RightArm'
    const elName = side === 'left' ? 'LeftForeArm' : 'RightForeArm'
    const haName = side === 'left' ? 'LeftHand' : 'RightHand'
    const sh = rBones[shName], el = rBones[elName], ha = rBones[haName]
    if (!sh || !el || !ha || weight <= 0.01) return

    playerRoot.updateMatrixWorld(true)
    _anchorLocal.copy(anchorWorld)
    playerRoot.worldToLocal(_anchorLocal)
    playerRoot.getWorldQuaternion(_rootInv).invert()

    sh.getWorldPosition(_shPos); playerRoot.worldToLocal(_shPos)
    el.getWorldPosition(_elPos); playerRoot.worldToLocal(_elPos)
    ha.getWorldPosition(_haPos); playerRoot.worldToLocal(_haPos)

    _aimDir.copy(_anchorLocal).sub(_shPos)
    if (_aimDir.lengthSq() < 0.04) return
    _aimDir.normalize()

    _curDir.copy(_elPos).sub(_shPos).normalize()
    _armDelta.setFromUnitVectors(_curDir, _aimDir)
    _q0.set(0, 0, 0, 1).slerp(_armDelta, weight)

    sh.getWorldQuaternion(_q1).premultiply(_rootInv)
    const shWorldNew = _q0.clone().multiply(_q1).normalize()
    const shPar = parentName[shName]
    if (shPar && rBones[shPar]) {
      rBones[shPar].getWorldQuaternion(_invQ).premultiply(_rootInv).invert()
      sh.quaternion.copy(_invQ).multiply(shWorldNew).normalize()
    }

    playerRoot.updateMatrixWorld(true)
    el.getWorldPosition(_elPos); playerRoot.worldToLocal(_elPos)
    ha.getWorldPosition(_haPos); playerRoot.worldToLocal(_haPos)
    _curDir.copy(_haPos).sub(_elPos).normalize()
    _aimDir.copy(_anchorLocal).sub(_elPos).normalize()
    _foreDelta.setFromUnitVectors(_curDir, _aimDir)
    _q0.set(0, 0, 0, 1).slerp(_foreDelta, weight * 0.92)

    el.getWorldQuaternion(_q1).premultiply(_rootInv)
    const elWorldNew = _q0.clone().multiply(_q1).normalize()
    sh.getWorldQuaternion(_invQ).premultiply(_rootInv).invert()
    el.quaternion.copy(_invQ).multiply(elWorldNew).normalize()
  }

  function playOneShot(name, durOverride = null, holdLoop = false, kind = 'action', extra = {}) {
    const c = bank.clips[name]
    if (!c) return null
    forceClip = null
    forceTime = null
    const move = combatMove(name, kind)
    actionClip = name
    actionKind = kind
    actionHoldLoop = holdLoop
    actionRate = move?.rate ?? 1.05
    actionTimer = durOverride ?? Math.max(0.65, c.dur)
    if (move && !holdLoop) actionTimer = Math.min(actionTimer, (c.dur - (move.lead ?? 0)) / actionRate + 0.08)
    startClip(name, 0.085, true)
    phase = move?.lead ?? 0
    notifyAction(name, kind, extra)
    return name
  }

  // Context-aware AAA Strike (X): ground combo, running kick (#32), or mid-air MK kick (#19)!
  function triggerStrike(heavy = false, speed = lastSpeed, mode = lastMode) {
    guardMode = false
    if (mode === 'air' || mode === 'jump' || mode === 'swing') {
      return playOneShot('kick_jump', 1.25, false, 'air_kick')
    }
    if (heavy) {
      const name = HEAVY_CYCLE[heavyIdx % HEAVY_CYCLE.length]
      heavyIdx++
      const dur = name === 'helicopter' ? 1.4 : bank.clips[name]?.dur ?? 2.0
      return playOneShot(name, dur, name === 'helicopter', 'heavy')
    }
    if (speed >= 6.0) {
      return playOneShot('kick_run', 1.15, false, 'run_kick')
    }
    const name = LIGHT_COMBO[comboIdx % LIGHT_COMBO.length]
    const hitNum = (comboIdx % LIGHT_COMBO.length) + 1
    comboIdx++
    comboResetTimer = 2.6
    return playOneShot(name, Math.min(1.5, bank.clips[name]?.dur ?? 1.2), name === 'kick_spin', 'combo', { combo: hitNum })
  }

  // Dodge / Guard / Max Payne Dive (J & Shift+J)
  function triggerDodge(dive = false, speed = lastSpeed) {
    if (dive) return null
    if (speed >= 4.2) {
      guardMode = false
      const name = speed >= 8.5 ? 'slide' : 'roll'
      return playOneShot(name, 1.35, false, 'evade')
    }
    guardMode = true
    forceClip = forceTime = null
    actionTimer = 0
    actionClip = null
    actionHoldLoop = false
    startClip('guard', 0.13)
    notifyAction('guard', 'guard')
    return 'guard'
  }

  function triggerReaction(kind = 'hit') {
    const name = kind === 'parry' ? 'hit_guard_back' : kind === 'block' ? GUARD_HITS[guardHitIdx++ % GUARD_HITS.length] : 'hit_body'
    guardMode = kind !== 'hit'
    comboIdx = 0
    return playOneShot(name, kind === 'parry' ? 0.50 : 0.49, false, 'reaction')
  }

  function cancelAction() {
    guardMode = crouchMode = false
    forceClip = forceTime = actionKind = actionClip = null
    actionTimer = comboIdx = comboResetTimer = 0
    actionHoldLoop = lastLandWasHeavy = false
    plants.reset()
  }

  // Quick Emote / Dance / Workout cycle (G) or play specific clip from the 52-clip Persian Drawer (K)
  function triggerEmote(name = null) {
    if (name && bank.clips[name]) {
      guardMode = false
      const meta = CATALOG_BY_NAME[name]
      if (name === 'walk_hurt') {
        hurtMode = !hurtMode
        notifyAction(name, 'mode')
        return name
      }
      const isLoop = bank.clips[name].loop
      const dur = meta?.cat === 'ko' ? Math.max(3.3, bank.clips[name].dur/1.05+.12) : isLoop ? 6.5 : Math.max(1.2, bank.clips[name].dur)
      return playOneShot(name, dur, isLoop, meta?.cat || 'emote')
    }
    emoteIdx = (emoteIdx + 1) % EMOTE_CYCLE.length
    const next = EMOTE_CYCLE[emoteIdx]
    const c = bank.clips[next]
    guardMode = false
    const duration = c?.loop ? clamp(c.dur,2.6,7.5) : Math.max(2.6,(c?.dur ?? 3.5)/1.05+.1)
    return playOneShot(next,duration,!!c?.loop,'emote')
  }

  function toggleCrouch() {
    crouchMode = !crouchMode
    if (crouchMode) {
      guardMode = false
      hurtMode = false
      notifyAction('sneak', 'mode')
    }
    return crouchMode
  }

  function previewClip(name, tSec = null) {
    if (!name) { forceClip = null; forceTime = null; return false }
    if (!bank.clips[name]) return false
    forceClip = name
    forceTime = tSec
    activeName = name
    phase = tSec ?? 0
    blend = 1
    return true
  }

  // Capture live bone world quaternions & hip position written externally (e.g. from the
  // original aerial web-swing rig) so exiting a web-swing crossfades seamlessly into TRMOCP01.
  function captureExternalPose(playerRoot) {
    if (playerRoot) playerRoot.updateMatrixWorld(true)
    const _rqInv = new T.Quaternion()
    if (playerRoot) playerRoot.getWorldQuaternion(_rqInv).invert()
    else _rqInv.identity()
    const _tmpQ = new T.Quaternion()
    for (let i = 0; i < nAll; i++) {
      const b = rBones[allNames[i]]
      if (!b) continue
      b.getWorldQuaternion(_tmpQ)
      posePrev[i].copy(_rqInv).multiply(_tmpQ).normalize()
      poseCur[i].copy(posePrev[i])
    }
    hipPrev.copy(rBones.Hips.position)
    hipCur.copy(hipPrev)
    blend = 0
    blendDur = 0.16
  }

  function chooseState(speed, dt, reset, action) {
    if (forceClip && bank.clips[forceClip]) {
      return { name: forceClip, rate: forceTime == null ? 1 : 0, blend: 0.1 }
    }
    const mode = action?.mode || 'ground'
    const move = action?.move || null
    const moving = speed > 0.35
    lastSpeed = speed
    lastMode = mode

    // Cancel non-combat emotes immediately when the player runs/jumps/swings
    if (actionTimer > 0 && actionKind !== 'reaction' && (moving || mode !== 'ground') && (['dance','idle','ko','emote','parkour','combat'].includes(actionKind))) {
      actionTimer = 0
      actionClip = null
    }
    if (guardMode && (moving || mode !== 'ground')) guardMode = false
    if (moving || mode !== 'ground') idleTimer = 0

    if (actionTimer > 0 && actionClip) {
      return {
        name: actionClip,
        rate: actionRate,
        blend: actionClip === 'guard' ? 0.14 : 0.10,
      }
    }

    if (guardMode && mode === 'ground') {
      return { name: 'guard', rate: 1.0, blend: 0.16 }
    }

    const travel = traversalPose(action, speed)
    if (travel?.style === 'heavyLand') {
      if (!lastLandWasHeavy) notifyAction('land_3pt', 'land')
      lastLandWasHeavy = true
    } else if(mode!=='land') lastLandWasHeavy = false
    if (travel) return travel

    if (action?.perched || move === 'perch') return { name: 'perch', rate: 0.95, blend: 0.25 }

    if (crouchMode) {
      if (!moving) return { name:'sneak', time:.38, blend:.2, style:'crouch' }
      if(bank.clips.sneak) return { name:'sneak', gait:'sneak', blend:.16 }
    }
    if (hurtMode && moving) {
      return { name: 'walk_hurt', rate: Math.max(0.75, Math.min(1.4, speed / 2.5)), blend: 0.20 }
    }

    if (!moving) {
      idleTimer += reset ? 0 : dt
      if (idleTimer >= idleDur) {
        idleTimer = 0
        idleIdx = (idleIdx + 1) % IDLE_CYCLE.length
        const nextIdle = IDLE_CYCLE[idleIdx]
        idleDur = Math.max(4.5, Math.min(10.0, bank.clips[nextIdle]?.dur || 6.0))
      }
      return { name: IDLE_CYCLE[idleIdx], rate: 0.95, blend: 0.32 }
    }

    groundBlend(gaitSpeed,gaitChoice)
    if(bank.clips[gaitChoice.a] && bank.clips[gaitChoice.b]) {
      return { name:gaitChoice.mix < .5 ? gaitChoice.a : gaitChoice.b, gait:true, blend:.16 }
    }
    // Version 2 packs made before these two supplemental takes still load.
    return { name:speed<3.6?'walk':speed>13.8?'sprint_ninja':'sprint', rate:clamp(speed/4.9,.7,1.8), blend:.17 }
  }

  const swingClearance=u=>smoothstep(u,-.055,.132)*(1-smoothstep(u,.81,1))

  function sampleGait(pick, speed, turn, dt) {
    const {a,b,mix} = gaitChoice
    const clipA=bank.clips[pick.gait===true?a:pick.gait]
    const clipB=pick.gait===true&&mix>0?bank.clips[b]:null
    const paceA=strideMetres(clipA.name,clipA,hipScale)
    const pace=clipB?lerp(paceA,strideMetres(clipB.name,clipB,hipScale),mix):paceA
    const rate=stepRate(speed,pace,turn)
    steps=(steps+dt*rate)%1024
    const n=Math.floor(steps), k=(n+1023)%1024, f=steps-n
    // If a burst outruns the nominal cadence, spend the extra time in
    // flight rather than dragging a planted foot to catch up to the motor.
    const room=Math.min(1,pace*rate/Math.max(.1,speed))
    const thisStance=stanceFraction(clipA.name,n), priorStance=stanceFraction(clipA.name,k)
    const duty=clamp((clipB?lerp(thisStance,stanceFraction(clipB.name,n),mix):thisStance)*room,.26,.96)
    const lastDuty=clamp((clipB?lerp(priorStance,stanceFraction(clipB.name,k),mix):priorStance)*room,.26,.96)
    const clearance=lerp(.11,.25,smoothstep(speed,3,16))
    const own=clearance*swingClearance((f-duty)/(2-duty))
    const other=clearance*swingClearance((1+f-lastDuty)/(2-lastDuty))
    leftLift=n&1?other:own; rightLift=n&1?own:other
    gaitSample(clipA.name,steps,duty,stepA)
    left=stepA[0]; right=stepA[1]
    sampleClip(clipA,stepA.u*clipA.dur)
    phase=stepA.u*clipA.dur
    if(!clipB) return
    hipGait.copy(hipTarget)
    for(let i=0;i<nAll;i++) poseGait[i].copy(poseTarget[i])
    gaitSample(clipB.name,steps,duty,stepB)
    sampleClip(clipB,stepB.u*clipB.dur)
    hipTarget.lerp(hipGait,1-mix)
    for(let i=0;i<nAll;i++) poseTarget[i].slerp(poseGait[i],1-mix).normalize()
    if(mix>=.5) phase=stepB.u*clipB.dur
  }

  function orientBody(q) {
    for(let i=0;i<nAll;i++) poseTarget[i].premultiply(q)
  }

  function fitTraversal(pick,root,action,speed) {
    const vy=action?.velocity?.y ?? 0
    switch (pick.style) {
      case 'climb':
        orientBody(CLIMB_FRAME)
        hipTarget.set(-hipTarget.z,.74,.48-hipTarget.y)
        break
      case 'wallrun': {
        const side=action.runWall.x*Math.cos(root.rotation.y)-action.runWall.z*Math.sin(root.rotation.y)
        orientBody(bodyQ.setFromAxisAngle(AXIS_Z,clamp(side,-1,1)*.32))
        break
      }
      case 'swim': {
        const surface=clamp(action.immersion ?? .72,.45,.88)
        const treading=1-smoothstep(speed,.25,3.2)
        orientBody(bodyQ.setFromAxisAngle(AXIS_X,-.76*treading))
        hipTarget.y=surface-lerp(.14,.31,treading)+(hipTarget.y-.64)*.58
        break
      }
      case 'glide':
        orientBody(bodyQ.setFromAxisAngle(AXIS_X,clamp(Math.atan2(-vy,Math.max(3,Math.abs(action.speed ?? speed))),.13,.81)))
        hipTarget.y=.79
        break
      case 'vault':
        orientBody(bodyQ.setFromAxisAngle(AXIS_X,.12+.25*pick.tuck))
        hipTarget.y=.83-.22*pick.tuck
        break
      case 'boost':
        // Angle into the surge. No extra displacement is baked into the
        // hip and the ordinary flight pose takes over at the apex.
        orientBody(bodyQ.setFromAxisAngle(AXIS_X,.34*pick.bank))
        hipTarget.y=.81
        break
      case 'flight':
        hipTarget.y=Math.min(hipTarget.y,.88)
        break
      case 'fall':
        hipTarget.y=clamp(hipTarget.y,.76,.92)
        break
    }
  }

  function update(playerRoot, t, dt, speed, reset, action) {
    const stepDt = reset ? 0 : Math.max(0, Math.min(0.08, dt || 0))
    if (comboResetTimer > 0) {
      comboResetTimer -= stepDt
      if (comboResetTimer <= 0) comboIdx = 0
    }
    if (actionTimer > 0) {
      actionTimer -= stepDt
      if (actionTimer <= 0) {
        actionTimer = 0
        actionClip = null
        actionHoldLoop = false
      }
    }

    const turnDelta = Math.atan2(Math.sin(playerRoot.rotation.y-yaw),Math.cos(playerRoot.rotation.y-yaw))
    const turn = reset || !stepDt ? 0 : clamp(turnDelta/stepDt,-12,12)
    yaw = playerRoot.rotation.y
    gaitSpeed = reset || !lastGait && speed>4 ? speed : lerp(gaitSpeed,speed,1-Math.exp(-stepDt*23))
    const pick = chooseState(speed, stepDt, reset, action)
    const clip = bank.clips[pick.name] || bank.clips.idle
    const nextStyle = pick.style || null
    const newStyle = style !== nextStyle
    if (reset) {
      activeName = clip.name
      steps = phase = 0
      blend = 1
      plants.reset()
    } else if (pick.gait && pick.gait===lastGait) {
      activeName = clip.name // gaits in the same blend share a live step clock
    } else if (clip.name !== activeName || newStyle) {
      startClip(clip.name,pick.blend,newStyle || pick.gait!==lastGait)
    }
    if (!pick.gait) plants.reset()
    if (pick.gait) {
      if(!lastGait) steps=0
      sampleGait(pick,speed,turn,stepDt)
    } else {
      const active = bank.clips[activeName] || clip
      if (forceClip && forceTime != null) phase = forceTime
      else if (pick.time != null) {
        if(nextStyle==='flight' || nextStyle==='fall') {
          flightTime = newStyle||reset ? pick.time : lerp(flightTime,pick.time,1-Math.exp(-stepDt*21))
          phase = flightTime
        } else phase = pick.time
      } else if (active.loop || actionHoldLoop) phase = (phase + stepDt * (pick.rate ?? 1)) % active.dur
      else phase = Math.min(active.dur, phase + stepDt * (pick.rate ?? 1))
      sampleClip(active, phase)
    }
    style = nextStyle
    lastGait = pick.gait ?? null
    if(style && !forceClip) fitTraversal(pick,playerRoot,action,speed)
    const squash = !forceClip && !style && !actionClip ? landingCompression(action) : 0
    hipTarget.y -= squash
    if (blend < 1) {
      blend = Math.min(1, blend + stepDt / Math.max(0.04, blendDur))
      const k = blend * blend * (3 - 2 * blend)
      hipCur.lerpVectors(hipPrev, hipTarget, k)
      for (let i = 0; i < nAll; i++) poseCur[i].copy(posePrev[i]).slerp(poseTarget[i], k).normalize()
    } else {
      hipCur.copy(hipTarget)
      for (let i = 0; i < nAll; i++) poseCur[i].copy(poseTarget[i])
    }

    applyWorldPoses()

    const mode = action?.mode || 'ground'
    const floorOnly = style==='skid' || style==='roll' || style==='heavyLand'
    if (!forceClip && (lastGait || squash || floorOnly)) {
      const strength = (lastGait ? smoothstep(speed,.4,1.65) : floorOnly ? .85 : smoothstep(squash,0,.045)) *
        (1-.72*smoothstep(Math.abs(turn),2,9)) * smoothstep(blend,.08,.68)
      plants.update(playerRoot,action,stepDt,lastGait?left:floorOnly?0:1,lastGait?right:floorOnly?0:1,strength,Math.abs(turn)>6.4,lastGait?leftLift:0,lastGait?rightLift:0,lerp(.29,.48,smoothstep(speed,4,16)))
      // Capture the actual solved leg pose (not the pre-IK target) for the
      // next blend out of a gait, e.g. releasing into a jump or arrest.
      playerRoot.getWorldQuaternion(rootQ).invert()
      for(let i=14;i<nCore;i++)rBones[allNames[i]]?.getWorldQuaternion(poseCur[i]).premultiply(rootQ)
    }
    if (mode === 'swing' && action?.anchor) {
      const side = action.hand === 'left' || action.hand === -1 ? 'left' : 'right'
      aimWebArm(playerRoot, action.anchor, side, 0.92)
    }
    return true
  }

  return {
    bones: rBones,
    bank,
    catalog: CLIP_CATALOG,
    bindLocalPos,
    bindLocalQ,
    bindWorldQ,
    hipY: rodinHipY,
    update,
    setActionCallback(fn) { actionCb = fn },
    triggerStrike,
    triggerDodge,
    triggerReaction,
    cancelAction,
    triggerEmote,
    toggleCrouch,
    previewClip,
    captureExternalPose,
    get previewing() { return !!forceClip },
    get airAttacking() { return actionTimer > 0 && actionKind === 'air_kick' },
    get clip() { return activeName },
    get clipInfo() { return bank.clips[activeName] },
    get phase() { return phase },
    get crouch() { return crouchMode },
    get guard() { return guardMode },
    get hurt() { return hurtMode },
    get count() { return bank.names.length },
  }
}
