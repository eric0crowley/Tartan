// Connect the curated motion capture to the summit sparring match. Contact,
// bot telegraphs and the buffer advance on sim ticks; hit-stop and VFX age in
// real time so a frozen frame always releases, even when the sim does not step.
import { createActionHud } from './actionHud.js'
import { applyHudLayout, extractHudLayout } from './input/hudLayout.js'
import { storage } from './storage.js'
import { createCombatVfx } from './combatVfx.js'
import { createSparringBots } from './sparring.js'
import { combatMove } from './combatMoves.js'

const combatModes = new Set(['ground', 'land', 'jump', 'air', 'swing'])
const foot = mode => mode === 'ground' || mode === 'land'
const clamp01 = n => Math.max(0, Math.min(1, n))
const deltaAngle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const toward = (from, to) => Math.atan2(to.x - from.x, to.z - from.z)
const CYAN = 0x65f1e6, GOLD = 0xffd166

export function createSummitCombat({ ctx, actor, motor, state, routes }) {
  if (!actor.mocap || typeof window === 'undefined') return null
  const { scene, canvas } = ctx
  const mocap = actor.mocap
  const arena = createSparringBots(scene)
  const vfx = createCombatVfx(scene)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const sound = (kind, info) => ctx.onCombatSound?.(kind, info)
  const emit = kind => ctx.onCombatFx?.(kind)
  const inFreeRoam = () => !routes.mission && !routes.active
  const playing = () => inFreeRoam() && !state.paused && !state.titleOrbit && !state.photoMode
  const canFight = () => playing() && combatModes.has(motor.action.mode)
  let active = null, buffer = null, defenseLock = 0, evade = 0
  let slow = 0, stop = 0, punch = 0, shake = 0
  let warning = 0
  let moveIntent = false
  const hud = createActionHud({
    onPick: name => { if (playing()) actor.triggerEmote(name) },
    onStrike: () => strike(false),
    onHeavy: () => strike(true),
    onDodge: () => dodge(false),
    onDive: focus,
    onEmote: emote,
    onToggleSparring() {
      arena.setEnabled(!arena.enabled)
      hud.showToast(arena.enabled ? 'میدان تمرین قله فعال شد' : 'میدان تمرین قله غیرفعال شد')
    },
    getSparringEnabled: () => arena.enabled,
  })

  // The combat HUD is created independently of the main HUD; replay saved layout on mount.
  applyHudLayout(extractHudLayout(storage.get('hudLayout')))

  function reset() {
    active = buffer = null
    slow = stop = punch = shake = defenseLock = evade = warning = 0
    moveIntent = false
    mocap.cancelAction()
    vfx.clear()
    hud.resetFeedback()
  }

  function strike(heavy = false) {
    if (!canFight() || hud.open) return false
    if (active || defenseLock > 0) {
      // Only one follow-up. Mashing cannot fast-forward the contact frame.
      buffer = { heavy, left: 0.28 }
      return false
    }
    return Boolean(mocap.triggerStrike(heavy, motor.runSpeed, motor.action.mode))
  }

  function focus() {
    if (!playing() || hud.open) return false
    slow = slow > 0 ? 0 : 3
    hud.showToast(slow ? 'تمرکز فعال شد' : 'تمرکز پایان یافت', 0, 'slow')
    return true
  }

  function dodge(dive = false) {
    if (dive) return focus()
    if (!canFight() || hud.open || !foot(motor.action.mode)) return false
    if (!dive && foot(motor.action.mode)) {
      const p = arena.tryParry(motor.position)
      if (p) {
        active = buffer = null
        defenseLock = 0.17
        motor.yaw = toward(motor.position, p)
        mocap.triggerReaction('parry')
        stop = 0.075; punch = 0.86; shake = 0.16
        sound('parry'); emit('parry')
        vfx.spawnStreaks(p, GOLD, 16, 8.2)
        vfx.spawnCrater(motor.position, true)
        vfx.spawnPopup(p, 'دفع بی‌نقص!', '#ffe294', true)
        hud.showToast('دفع بی‌نقص! · ضدحملهٔ طلایی', arena.stats.combo, 'gold')
        return true
      }
    }
    if (defenseLock > 0 || (dive && (active || slow > 0))) return false
    // Guard can interrupt the recovery, but does not grant a perfect parry
    // for an early press. Holding a stance through impact is just a block.
    if (active && !active.resolved && !dive && !arena.telegraph) return false
    active = buffer = null
    defenseLock = dive ? 0.18 : 0.14
    const speed = motor.runSpeed
    const clip = mocap.triggerDodge(dive, arena.telegraph && foot(motor.action.mode) ? 0 : speed)
    if (clip === 'slide' || clip === 'roll') {
      evade = 0.43
      motor.combatImpulse(motor.yaw, clip === 'slide' ? 4.4 : 2.7, 0, 0.64)
    }
    return Boolean(clip)
  }

  function emote() {
    if (playing() && !active && !arena.telegraph) actor.triggerEmote()
  }

  function onAction(ev) {
    if (!playing() || ev.kind === 'reaction') return
    const move = combatMove(ev.name, ev.kind)
    if (!move) {
      if (ev.kind === 'guard') sound('guard')
      hud.showToast(ev.label)
      return
    }
    if (ev.kind === 'land') {
      if (!active) impact(ev, move)
      return
    }
    const p = motor.position
    arena.engage(p)
    const target = arena.getNearestTarget(p, motor.yaw)
    active = { ev, move, target, resolved: false, swung: false, nudge: 0.13 }
    if (move.finisher) {
      hud.showToast('ضربهٔ چرخشیِ پایانی', ev.combo, 'gold')
    } else hud.showToast(ev.label, ev.combo)
  }
  mocap.setActionCallback(onAction)

  function beforeStep(dt, input) {
    if (input.focusDown) focus()
    moveIntent = Math.hypot(input.x || 0, input.y || 0) > 0.31 || input.jump || input.grip || input.dive
    if (!active?.target || active.resolved || active.nudge <= 0 || !canFight() || moveIntent) return
    const { target, move } = active
    active.nudge -= dt
    const p = motor.position
    const d = Math.hypot(target.x - p.x, target.z - p.z)
    if (!move.area && !move.dive && d > 1.58 && foot(motor.action.mode) && arena.inside(p, 3.55, 1.1)) {
      motor.combatImpulse(toward(p, target), Math.min(4.4, (d - 1.22) * 2.5), 0, 0.15)
    }
  }

  function steer(dt) {
    if (!active?.target || active.resolved || !canFight() || active.move.area || moveIntent) return
    const p = motor.position, target = active.target
    if (Math.hypot(p.x - target.x, p.z - target.z) < 0.18) return
    motor.yaw += deltaAngle(toward(p, target), motor.yaw) * (1 - Math.exp(-17 * dt))
  }

  function impact(ev, move) {
    const p = motor.position, yaw = motor.yaw
    if (move.ground && !foot(motor.action.mode)) return
    if (!move.ground) {
      const side = (ev.combo || 1) % 2 === 0 ? -1 : 1
      vfx.spawnSlash(p, yaw, { isGold: move.heavy || move.dive, tilt: move.area ? 0.12 : side * 0.33,
        spin: side, height: move.height, scale: move.area ? 1.18 : move.heavy ? 1.08 : 0.89 })
    }
    if (move.area && foot(motor.action.mode)) vfx.spawnCrater(p, true)
    if (move.ground) {
      punch = Math.max(0.48, punch)
      sound('hit', { heavy: true })
    }
    const hitList = arena.tryHit(p, yaw, move)
    if (!hitList.length) return
    const ko = hitList.some(h => h.ko), crit = hitList.some(h => h.crit)
    const big = ko || crit || move.heavy
    stop = Math.max(stop, big ? 0.061 : 0.036)
    punch = Math.max(punch, big ? 0.89 : 0.43)
    shake = Math.max(shake, big ? 0.20 : 0.093)
    sound('hit', { heavy: big, ko })
    if (ko) emit('ko')
    else if (big) emit('impact')
    for (const h of hitList) {
      const gold = h.ko || h.crit || move.heavy
      vfx.spawnStreaks(h.pos, gold ? GOLD : CYAN, h.ko ? 17 : big ? 11 : 7, big ? 8.5 : 6.2, h.dx, h.dz)
      if (h.ko) vfx.spawnCrater(h.pos, true)
      vfx.spawnPopup(h.pos, h.ko ? 'ناک‌اوت!' : h.crit ? `طلایی · ${h.dmg}` : h.dmg, gold ? '#ffe294' : '#8cf7ea', gold)
    }
    if (crit || ko) hud.showToast(crit ? 'ضدحملهٔ طلایی!' : 'ناک‌اوت!', arena.stats.combo, 'gold')
  }

  function afterStep(dt) {
    if (!playing()) return
    defenseLock = Math.max(0, defenseLock - dt)
    evade = Math.max(0, evade - dt)
    if (buffer && (buffer.left -= dt) <= 0) buffer = null
    if (active) {
      const { ev, move } = active
      if (!canFight() || mocap.clip !== ev.name || mocap.previewing) active = null
      else {
        if (!active.swung && mocap.phase >= move.at - 0.12) {
          active.swung = true
          sound('whoosh', { heavy: move.heavy })
        }
        if (!active.resolved && mocap.phase >= move.at) {
          active.resolved = true
          impact(ev, move)
        }
        if (mocap.phase >= move.link) active = null
      }
    }
    const pos = motor.position
    const event = arena.update(dt, pos, evade > 0 ? 'evade' : mocap.guard ? 'guard' : null)
    if (event?.result === 'hit') {
      active = buffer = null
      defenseLock = 0.20
      shake = Math.max(0.16, shake)
      const angle = toward(pos, event.pos)
      if (arena.inside(pos, 3.0, 0.9)) motor.combatImpulse(angle + Math.PI, 2.9, 0, 0.40)
      mocap.triggerReaction()
      sound('hit', { heavy: false }); emit('damage')
      hud.showToast('ضربه خوردی · با روشن شدن نشان طلایی، دفع کن')
    } else if (event?.result === 'block') {
      mocap.triggerReaction('block'); sound('guard')
      vfx.spawnStreaks(pos, CYAN, 6, 4.1)
      hud.showToast('ضربه مهار شد')
    } else if (event?.result === 'evade') hud.showToast('جا خالی!')
    const next = arena.telegraph
    if (next > 0 && warning === 0) sound('warning')
    warning = next
    if (!active && buffer && defenseLock <= 0 && canFight() && !hud.open) {
      const { heavy } = buffer
      buffer = null
      strike(heavy)
    }
  }

  function draw(dt, hidden, elapsed = dt) {
    const played = playing()
    if (played) {
      // Focus and hit-stop are wall-clock effects, not animation updates: a
      // slow renderer must not stretch three seconds into half a minute.
      const realDt = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0
      slow = Math.max(0, slow - realDt)
      stop = Math.max(0, stop - realDt)
      punch *= Math.exp(-dt * 9.0)
      shake *= Math.exp(-dt * 15)
    }
    const inArena = played && arena.enabled && arena.inside(motor.position, 13.5, 10)
    arena.setVisible(inArena)
    vfx.setArena(arena.center, inArena)
    vfx.setVisible(played)
    vfx.update(dt)
    const close = inArena && arena.inside(motor.position, 4.60, 2.6)
    hud.update(dt, hidden || !played)
    hud.updateScore(arena.stats, close)
    hud.setSparWarning(close ? arena.telegraph : 0, close && foot(motor.action.mode) && arena.canParry(motor.position))
  }

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey
      || e.target?.isContentEditable || e.target?.matches?.('input, textarea, select')) return
    if (!playing()) return
    if (e.code === 'Escape' && hud.open) { e.preventDefault(); e.stopPropagation(); hud.hide(); return }
    if (e.code === 'KeyK') { e.preventDefault(); hud.toggle(); return }
    if (hud.open) return
    if (e.code === 'KeyG') emote()
    else if (e.code === 'KeyX') strike(e.shiftKey)
    else if (e.code === 'KeyJ') e.shiftKey ? focus() : dodge()
    else if (e.code === 'KeyU') {
      if (actor.toggleCrouch()) hud.showToast('حالت مخفی‌کاری فعال شد')
      else hud.showToast('حالت مخفی‌کاری غیرفعال شد')
    }
  }, { capture: true })

  // The same click works with free-look and pointer lock, but never a drag.
  let pointer = null
  canvas?.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || ![0, 2].includes(e.button) || !canFight() || hud.open) return
    pointer = { id: e.pointerId, button: e.button, t: performance.now(), x: e.clientX, y: e.clientY, travel: 0 }
  })
  addEventListener('pointermove', e => {
    if (e.pointerId !== pointer?.id) return
    if (document.pointerLockElement === canvas) pointer.travel += Math.hypot(e.movementX, e.movementY)
    else pointer.travel = Math.max(pointer.travel, Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y))
  })
  addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId || pointer.button !== e.button) return
    const click = pointer.travel < 7 && performance.now() - pointer.t < 230
    pointer = null
    if (click && (e.target === canvas || document.pointerLockElement === canvas)) strike(e.button === 2 || e.shiftKey)
  })
  addEventListener('pointercancel', () => { pointer = null })
  addEventListener('blur', () => { pointer = null; buffer = null })

  globalThis.__tartanMocap = {
    list: () => mocap.bank.names,
    current: () => mocap.clip,
    count: () => mocap.count,
    preview: (name, tSec = null) => actor.previewClip(name, tSec),
    emote: name => actor.triggerEmote(name),
    strike, dodge, focus,
    crouch: () => actor.toggleCrouch(),
    drawer: open => hud.toggle(open),
    setHeroBoost: v => actor.setBoost(v),
    sparring: () => ({ ...arena.stats, telegraph: arena.telegraph }),
    bulletTime: () => slow,
  }

  return {
    reset, beforeStep, steer, afterStep, draw,
    spawn(origin, yaw) { arena.spawnNear(origin, yaw) },
    get scale() { return !playing() ? 1 : stop > 0 ? 0 : slow > 0 ? 0.43 : 1 },
    get slow() { return playing() ? Math.min(clamp01(slow / 0.33), calm.matches ? 0.42 : 1) : 0 },
    get punch() { return playing() && !calm.matches ? punch : 0 },
    get shake() { return playing() && !calm.matches ? shake : 0 },
  }
}
