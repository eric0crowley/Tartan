// «پهپادهای نگهبان تهران» — Lightweight Combat & Sentry Drone MVP for «تارتن: طلوعی جدید».
// Pure logic (createCombatCore) is decoupled from Three.js/DOM so Node unit tests exercise
// lock-on, web-strike dash, boost bonus damage, EMP telegraph/damage, regen & respawn directly.
import * as THREE from 'three'
import { storage } from './storage.js'

export const COMBAT_CONFIG = {
  lockRange: 56,
  strikeHitDist: 7.5,
  strikeSpeed: 58,
  strikeDuration: 0.34,
  strikeDmgNormal: 1,
  strikeDmgBoost: 2,
  droneMaxHp: 2,
  maxPlayerHp: 100,
  empRange: 42,
  empTelegraphSec: 1.55,
  empDamage: 18,
  empCooldownSec: 2.6,
  regenDelaySec: 5.5,
  regenPerSec: 15,
  respawnSec: 22,
  comboReward: 1200,
  scoreReward: 500,
}

// Patrol stations hovering around key avenues & landmarks (clear of solid walls/towers).
export const DRONE_SPAWNS = [
  { id: 'summit_guard', x: 94, y: 438, z: 242, orbitR: 10, speed: 0.9, label: 'پهپاد قله تارتن' },
  { id: 'canyon_sentry', x: 53, y: 98, z: 128, orbitR: 16, speed: 0.72, label: 'پهپاد مرکز' },
  { id: 'west_watch', x: -422, y: 118, z: -458, orbitR: 22, speed: 0.65, label: 'پهپاد بلوار غرب' },
  { id: 'east_patrol', x: 515, y: 74, z: -492, orbitR: 18, speed: 0.78, label: 'پهپاد منطقه شرق' },
  { id: 'river_drone', x: -120, y: 72, z: -26, orbitR: 15, speed: 0.85, label: 'پهپاد رودخانه' },
  { id: 'midtown_eye', x: 299, y: 106, z: 258, orbitR: 17, speed: 0.74, label: 'پهپاد بلوار مرتفع' },
  { id: 'heart_guard', x: 406, y: 86, z: 108, orbitR: 16, speed: 0.82, label: 'پهپاد قلب شهر' },
  { id: 'bridge_scout', x: 186, y: 58, z: -214, orbitR: 18, speed: 0.7, label: 'پهپاد پل بزرگ' },
]

export function findLockTarget(pos, drones, maxRange = COMBAT_CONFIG.lockRange) {
  let best = null
  let bestDist = maxRange
  for (const d of drones) {
    if (!d.alive) continue
    const dx = d.x - pos.x
    const dy = d.y - pos.y
    const dz = d.z - pos.z
    const dist = Math.hypot(dx, dy, dz)
    if (dist <= bestDist) {
      bestDist = dist
      best = d
    }
  }
  return best ? { drone: best, dist: bestDist } : null
}

// Pure simulation core (no Three.js or DOM dependencies)
export function createCombatCore({
  spawns = DRONE_SPAWNS,
  config = COMBAT_CONFIG,
  initialKills = 0,
  onDestroy,
  onHit,
  onPlayerHit,
  onRespawn,
  onTelegraph,
} = {}) {
  let hp = config.maxPlayerHp
  let timeSinceHit = 99
  let kills = Math.max(0, Math.floor(Number(initialKills) || 0))
  let combo = 0
  let comboTimer = 0
  let activeStrike = null // { targetId, timer }
  let lockedId = null
  let lockedDist = 0

  const drones = spawns.map((s, idx) => ({
    ...s,
    idx,
    baseX: s.x,
    baseY: s.y,
    baseZ: s.z,
    phase: idx * 0.91,
    alive: true,
    hp: config.droneMaxHp,
    maxHp: config.droneMaxHp,
    telegraph: 0,
    cooldown: 1.4 + (idx % 3) * 0.7,
    respawnTimer: 0,
    flash: 0,
  }))

  function damageDrone(d, amount) {
    if (!d || !d.alive) return false
    d.hp = Math.max(0, d.hp - amount)
    d.flash = 0.25
    d.telegraph = 0
    d.cooldown = Math.max(d.cooldown, 1.8)
    if (d.hp <= 0) {
      d.alive = false
      d.respawnTimer = config.respawnSec
      kills++
      combo = comboTimer > 0 ? Math.min(5, combo + 1) : 1
      comboTimer = 14
      const bonus = config.comboReward * combo
      if (lockedId === d.id) { lockedId = null; lockedDist = 0 }
      onDestroy?.(d, kills, combo, bonus)
      return true
    }
    onHit?.(d, amount)
    return false
  }

  function step(dt, pos, { boosting = false, applyImpulse } = {}) {
    if (!pos || !(dt > 0)) return { locked: null, inCombat: false, strikeActive: !!activeStrike }
    timeSinceHit += dt
    if (comboTimer > 0) {
      comboTimer = Math.max(0, comboTimer - dt)
      if (comboTimer === 0) combo = 0
    }
    let inCombat = false

    // Update patrolling drones & EMP state machines
    for (const d of drones) {
      if (d.flash > 0) d.flash = Math.max(0, d.flash - dt)
      if (!d.alive) {
        d.respawnTimer -= dt
        if (d.respawnTimer <= 0) {
          d.alive = true
          d.hp = d.maxHp
          d.telegraph = 0
          d.cooldown = 1.6
        }
        continue
      }
      d.phase += dt * d.speed
      d.x = d.baseX + Math.cos(d.phase) * d.orbitR
      d.z = d.baseZ + Math.sin(d.phase) * d.orbitR
      d.y = d.baseY + Math.sin(d.phase * 1.9) * 2.2

      const dx = d.x - pos.x
      const dy = d.y - pos.y
      const dz = d.z - pos.z
      const dist = Math.hypot(dx, dy, dz)

      if (dist <= config.empRange) {
        inCombat = true
        if (d.telegraph > 0) {
          d.telegraph += dt
          if (d.telegraph >= config.empTelegraphSec) {
            d.telegraph = 0
            d.cooldown = config.empCooldownSec
            hp = Math.max(0, hp - config.empDamage)
            timeSinceHit = 0
            onPlayerHit?.(hp, d)
            if (hp <= 0) {
              hp = config.maxPlayerHp
              timeSinceHit = 99
              activeStrike = null
              onRespawn?.(d)
            }
          }
        } else {
          d.cooldown -= dt
          if (d.cooldown <= 0) {
            d.telegraph = 0.001
            onTelegraph?.(d)
          }
        }
      } else {
        d.telegraph = 0
        if (d.cooldown > 0.6) d.cooldown = Math.max(0.6, d.cooldown - dt * 0.6)
      }

      // High-speed boost body-slam into drone triggers direct impact
      if (boosting && dist <= config.strikeHitDist * 0.92 && (!activeStrike || activeStrike.targetId !== d.id)) {
        damageDrone(d, config.strikeDmgBoost)
      }
    }

    // Active web-strike dash homes in on target
    if (activeStrike) {
      const target = drones.find(d => d.id === activeStrike.targetId && d.alive)
      activeStrike.timer -= dt
      if (!target || activeStrike.timer <= 0) {
        activeStrike = null
      } else {
        const dx = target.x - pos.x
        const dy = target.y - pos.y
        const dz = target.z - pos.z
        const dist = Math.hypot(dx, dy, dz)
        if (dist <= config.strikeHitDist) {
          damageDrone(target, boosting ? config.strikeDmgBoost : config.strikeDmgNormal)
          applyImpulse?.(dx / Math.max(1, dist) * 6, 12, dz / Math.max(1, dist) * 6, true)
          activeStrike = null
        } else {
          const inv = 1 / Math.max(0.001, dist)
          applyImpulse?.(dx * inv * config.strikeSpeed, dy * inv * config.strikeSpeed + 4, dz * inv * config.strikeSpeed, false)
        }
      }
    }

    // Refresh lock-on target
    const lock = findLockTarget(pos, drones, config.lockRange)
    if (lock) {
      lockedId = lock.drone.id
      lockedDist = lock.dist
      inCombat = true
    } else {
      lockedId = null
      lockedDist = 0
    }

    // Out-of-combat gentle health regeneration (never heals mid-firefight)
    if (!inCombat && hp < config.maxPlayerHp && timeSinceHit >= config.regenDelaySec) {
      hp = Math.min(config.maxPlayerHp, hp + config.regenPerSec * dt)
    }

    return {
      locked: lock ? lock.drone : null,
      lockedDist,
      inCombat,
      strikeActive: !!activeStrike,
      strikeTargetId: activeStrike?.targetId || null,
      hp,
      kills,
      combo,
      comboTimer,
    }
  }

  function requestStrike(pos, { boostNow = false } = {}) {
    const target = lockedId
      ? drones.find(d => d.id === lockedId && d.alive)
      : (pos ? findLockTarget(pos, drones, config.lockRange)?.drone : null)
    if (!target) return null
    activeStrike = { targetId: target.id, timer: config.strikeDuration }
    if (boostNow) {
      damageDrone(target, config.strikeDmgBoost)
      activeStrike = null
    }
    return target
  }

  function resetAll() {
    hp = config.maxPlayerHp
    timeSinceHit = 99
    activeStrike = null
    lockedId = null
    lockedDist = 0
    for (const d of drones) {
      d.alive = true
      d.hp = d.maxHp
      d.telegraph = 0
      d.cooldown = 1.6 + (d.idx % 3) * 0.6
      d.respawnTimer = 0
      d.flash = 0
    }
  }

  return {
    drones,
    step,
    requestStrike,
    damageDrone,
    resetAll,
    get hp() { return hp },
    get maxHp() { return config.maxPlayerHp },
    get kills() { return kills },
    get lockedId() { return lockedId },
    get lockedDist() { return lockedDist },
    get strikeActive() { return !!activeStrike },
  }
}

export function playStrikeSound(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(520, now)
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.16)
  g.gain.setValueAtTime(0.001, now)
  g.gain.linearRampToValueAtTime(0.14, now + 0.015)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.19)
  osc.connect(g); g.connect(out)
  osc.start(now); osc.stop(now + 0.2)
}

export function playDroneBoom(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(190, now)
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.34)
  g.gain.setValueAtTime(0.22, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.38)
  osc.connect(g); g.connect(out)
  osc.start(now); osc.stop(now + 0.4)
}

export function playEmpHit(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(310, now)
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.22)
  g.gain.setValueAtTime(0.12, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
  osc.connect(g); g.connect(out)
  osc.start(now); osc.stop(now + 0.26)
}

export function playEmpWarn(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const g = audio.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(660, now)
  osc.frequency.linearRampToValueAtTime(990, now + 0.14)
  g.gain.setValueAtTime(0.001, now)
  g.gain.linearRampToValueAtTime(0.09, now + 0.02)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
  osc.connect(g); g.connect(out)
  osc.start(now); osc.stop(now + 0.2)
}

export function createCombat(scene, { onHit, onDestroy, onPlayerHit, onRespawn, onStrike, onTelegraph } = {}) {
  const savedKills = Number(storage.get('dronesDestroyed') || 0)
  const group = new THREE.Group()
  group.name = 'SentryDrones'

  const bodyGeo = new THREE.OctahedronGeometry(2.15, 0)
  const rotorGeo = new THREE.TorusGeometry(2.9, 0.16, 6, 20)
  const eyeGeo = new THREE.SphereGeometry(0.65, 10, 8)
  const pipGeo = new THREE.BoxGeometry(0.85, 0.28, 0.28)
  const orbGeo = new THREE.SphereGeometry(0.58, 10, 8)
  const ringGeo = new THREE.TorusGeometry(1.4, 0.22, 8, 28)
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, metalness: 0.78, roughness: 0.28 })
  const hullFlashMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const rotorMat = new THREE.MeshBasicMaterial({ color: 0x46e0d4, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
  const eyeIdleMat = new THREE.MeshBasicMaterial({ color: 0xff4757 })
  const eyeChargeMat = new THREE.MeshBasicMaterial({ color: 0xffd166 })
  const pipMat = new THREE.MeshBasicMaterial({ color: 0xff5a66 })
  const beamMat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 })
  const tetherMat = new THREE.LineBasicMaterial({ color: 0x46e0d4, transparent: true, opacity: 0.95 })
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })

  const tetherGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
  const tetherLine = new THREE.Line(tetherGeo, tetherMat)
  tetherLine.visible = false
  group.add(tetherLine)
  let tetherTimer = 0
  let tetherTargetId = null

  const core = createCombatCore({
    initialKills: savedKills,
    onHit: (d, amt) => {
      showPop('ضربه!', '#ffd166')
      onHit?.(d, amt)
    },
    onDestroy: (d, total, comboNow = 1, bonus = COMBAT_CONFIG.comboReward) => {
      storage.set('dronesDestroyed', total)
      spawnBurst(d.x, d.y, d.z)
      const tag = comboNow > 1 ? `×${comboNow.toLocaleString('fa-IR')} کمبو! ` : ''
      showPop(`${tag}+${bonus.toLocaleString('fa-IR')} انهدام پهپاد!`, '#46e0d4')
      onDestroy?.(d, total, comboNow, bonus)
    },
    onPlayerHit: (hp, d) => {
      showPop('برخورد EMP!', '#ff5a66')
      onPlayerHit?.(hp, d)
    },
    onTelegraph: d => {
      showPop('هشدار EMP!', '#ffd166')
      onTelegraph?.(d)
    },
    onRespawn: d => onRespawn?.(d),
  })

  const visuals = core.drones.map(d => {
    const holder = new THREE.Group()
    holder.position.set(d.x, d.y, d.z)
    const body = new THREE.Mesh(bodyGeo, hullMat)
    const rotorA = new THREE.Mesh(rotorGeo, rotorMat)
    rotorA.rotation.x = Math.PI / 2
    const rotorB = new THREE.Mesh(rotorGeo, rotorMat)
    rotorB.rotation.x = Math.PI / 2
    rotorB.scale.setScalar(0.68)
    rotorB.position.y = 1.25
    const eye = new THREE.Mesh(eyeGeo, eyeIdleMat)
    eye.position.set(0, -0.2, 1.85)
    const pips = [0, 1].map(i => {
      const m = new THREE.Mesh(pipGeo, pipMat)
      m.position.set((i - 0.5) * 1.15, 3.05, 0)
      return m
    })
    const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
    const beam = new THREE.Line(beamGeo, beamMat)
    beam.visible = false
    const orb = new THREE.Mesh(orbGeo, orbMat)
    orb.visible = false
    holder.add(body, rotorA, rotorB, eye, ...pips)
    group.add(holder, beam, orb)
    return { d, holder, body, rotorA, rotorB, eye, pips, beam, orb }
  })

  const bursts = []
  const rings = []
  const burstGeo = new THREE.OctahedronGeometry(0.52, 0)
  const burstGold = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
  const burstCyan = new THREE.MeshBasicMaterial({ color: 0x46e0d4, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
  const ringMatBase = new THREE.MeshBasicMaterial({ color: 0x46e0d4, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
  function spawnBurst(x, y, z) {
    for (let i = 0; i < 18; i++) {
      const mat = (i % 2 === 0 ? burstGold : burstCyan).clone()
      const m = new THREE.Mesh(burstGeo, mat)
      m.position.set(x, y, z)
      const a = (i / 18) * Math.PI * 2
      const sp = 10 + (i % 4) * 5.2
      group.add(m)
      bursts.push({ m, vx: Math.cos(a) * sp, vy: 5 + (i % 5) * 3.8, vz: Math.sin(a) * sp, life: 0.78 })
    }
    const rm = ringMatBase.clone()
    const ring = new THREE.Mesh(ringGeo, rm)
    ring.position.set(x, y, z)
    ring.rotation.x = Math.PI / 2
    group.add(ring)
    rings.push({ ring, life: 0.52 })
  }

  scene.add(group)

  // Minimal RTL Persian HUD elements (shown ONLY when locked or damaged)
  const style = document.createElement('style')
  style.textContent = `
    #tartan-hp{position:fixed;top:14px;left:130px;z-index:4;width:154px;padding:4px 9px;border-radius:999px;background:rgba(12,17,28,.76);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);display:none;align-items:center;gap:6px;direction:rtl;pointer-events:none;font-family:Vazirmatn,sans-serif}
    @media (max-width:600px){#tartan-hp{top:128px;left:12px;width:128px}}
    #tartan-hp .hp-track{flex:1;height:6px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}
    #tartan-hp .hp-fill{height:100%;width:100%;border-radius:999px;background:linear-gradient(90deg,#ff5a66,#ffd166,#46e0d4);transition:width .15s}
    #tartan-hp span{font-size:10px;font-weight:800;color:#fff6e6;white-space:nowrap}
    #tartan-lock{position:fixed;z-index:4;transform:translate(-50%,-50%);pointer-events:none;display:none;flex-direction:column;align-items:center;gap:4px;font-family:Vazirmatn,sans-serif;direction:rtl}
    #tartan-lock .tk-ring{width:46px;height:46px;border:2px solid #ffd166;border-radius:8px;transform:rotate(45deg);box-shadow:0 0 16px rgba(255,209,102,.52),inset 0 0 10px rgba(70,224,212,.28);animation:tkPulse .78s ease-in-out infinite alternate}
    #tartan-lock .tk-dist{padding:2px 8px;border-radius:999px;background:rgba(12,17,28,.82);border:1px solid rgba(255,209,102,.72);color:#ffd166;font:800 10px Vazirmatn,sans-serif;white-space:nowrap}
    @keyframes tkPulse{from{transform:rotate(45deg) scale(.92);border-color:#ffd166}to{transform:rotate(45deg) scale(1.06);border-color:#46e0d4}}
    #tartan-kills{position:fixed;top:56px;right:calc(env(safe-area-inset-right,0px) + 12px);z-index:4;display:none;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(12,17,28,.76);border:1px solid rgba(70,224,212,.45);color:#fff6e6;font:800 11px Vazirmatn,sans-serif;direction:rtl;pointer-events:none;backdrop-filter:blur(8px);white-space:nowrap}
    #tartan-kills b{color:#46e0d4;font-weight:900}
    #tartan-kills em{font-style:normal;color:#ffd166;padding:0 5px;border-radius:999px;background:rgba(255,209,102,.18);display:none}
    #tartan-kills em.on{display:inline-block}
    #tartan-strike-btn{position:fixed;z-index:5;right:calc(env(safe-area-inset-right,0px) + 162px);bottom:calc(env(safe-area-inset-bottom,0px) + 178px);display:none;align-items:center;gap:5px;padding:9px 14px;border-radius:999px;border:1.5px solid #ff5a66;background:rgba(36,12,20,.88);color:#fff6e6;font:800 13px Vazirmatn,sans-serif;cursor:pointer;direction:rtl;box-shadow:0 0 18px rgba(255,90,102,.42);backdrop-filter:blur(8px)}
    #tartan-strike-btn kbd{font:700 10px Vazirmatn,sans-serif;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.16);color:#ffd166}
    @media (pointer:coarse){#tartan-strike-btn kbd{display:none}}
    @media (max-width:600px){#tartan-strike-btn{right:calc(env(safe-area-inset-right,0px) + 108px);bottom:calc(env(safe-area-inset-bottom,0px) + 216px)}}
    #tartan-pop{position:fixed;bottom:28px;left:50%;transform:translateX(-50%) scale(.92);z-index:5;padding:5px 14px;border-radius:999px;background:rgba(12,17,28,.86);border:1.5px solid rgba(255,209,102,.65);font:900 13px Vazirmatn,sans-serif;direction:rtl;pointer-events:none;opacity:0;transition:opacity .18s,transform .18s;white-space:nowrap;backdrop-filter:blur(8px);box-shadow:0 4px 18px rgba(0,0,0,.4)}
    #tartan-pop.show{opacity:1;transform:translateX(-50%) scale(1)}
  `
  document.head.append(style)

  const hpBar = document.createElement('div')
  hpBar.id = 'tartan-hp'
  hpBar.innerHTML = '<span>سلامتی</span><div class="hp-track"><div class="hp-fill"></div></div>'
  const hpFill = hpBar.querySelector('.hp-fill')

  const lockTag = document.createElement('div')
  lockTag.id = 'tartan-lock'
  lockTag.innerHTML = '<div class="tk-ring"></div><span class="tk-dist"></span>'
  const lockDistEl = lockTag.querySelector('.tk-dist')

  const killTag = document.createElement('div')
  killTag.id = 'tartan-kills'
  killTag.innerHTML = '<span>پهپاد:</span><b>۰</b><em></em>'
  const killCountEl = killTag.querySelector('b')
  const comboEl = killTag.querySelector('em')

  const popTag = document.createElement('div')
  popTag.id = 'tartan-pop'
  let popTimer = 0
  function showPop(text, color = '#ffd166') {
    popTag.textContent = text
    popTag.style.color = color
    popTag.style.borderColor = color
    popTag.classList.add('show')
    clearTimeout(popTimer)
    popTimer = setTimeout(() => popTag.classList.remove('show'), 1150)
  }

  const strikeBtn = document.createElement('button')
  strikeBtn.id = 'tartan-strike-btn'
  strikeBtn.type = 'button'
  strikeBtn.innerHTML = '⚡ ضربه تار <kbd>F</kbd>'

  document.body.append(hpBar, lockTag, killTag, popTag, strikeBtn)

  let lastPos = null
  let lastMotor = null

  function triggerStrike() {
    if (!lastPos) return false
    const hit = core.requestStrike(lastPos)
    if (!hit) return false
    tetherTargetId = hit.id
    tetherTimer = COMBAT_CONFIG.strikeDuration
    onStrike?.(hit)
    return true
  }

  strikeBtn.addEventListener('pointerdown', e => {
    e.preventDefault()
    e.stopPropagation()
    triggerStrike()
  })

  function onKey(e) {
    if (e.code === 'KeyF' || e.code === 'KeyE') {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return
      triggerStrike()
    }
  }
  addEventListener('keydown', onKey)

  const proj = new THREE.Vector3()

  function step(dt, motor, hidden = false, boosting = false) {
    lastMotor = motor
    lastPos = motor?.position || null
    if (hidden || !lastPos) {
      hpBar.style.display = 'none'
      lockTag.style.display = 'none'
      killTag.style.display = 'none'
      strikeBtn.style.display = 'none'
      tetherLine.visible = false
      return
    }
    const res = core.step(dt, lastPos, {
      boosting,
      applyImpulse(vx, vy, vz, rebound) {
        if (!lastMotor?.velocity) return
        if (rebound) {
          lastMotor.velocity.set(vx, vy, vz)
        } else {
          lastMotor.velocity.lerp(new THREE.Vector3(vx, vy, vz), 0.35)
        }
      },
    })

    for (const v of visuals) {
      v.holder.visible = v.d.alive
      if (!v.d.alive) { v.beam.visible = false; v.orb.visible = false; continue }
      v.holder.position.set(v.d.x, v.d.y, v.d.z)
      v.holder.lookAt(lastPos.x, v.d.y, lastPos.z)
      v.body.material = v.d.flash > 0 ? hullFlashMat : hullMat
      v.rotorA.rotation.z += dt * 10
      v.rotorB.rotation.z -= dt * 13
      v.eye.material = v.d.telegraph > 0 ? eyeChargeMat : eyeIdleMat
      v.pips[0].visible = v.d.hp >= 1
      v.pips[1].visible = v.d.hp >= 2
      if (v.d.telegraph > 0) {
        const u = Math.max(0, Math.min(1, v.d.telegraph / COMBAT_CONFIG.empTelegraphSec))
        v.beam.visible = true
        const arr = v.beam.geometry.attributes.position
        arr.setXYZ(0, v.d.x, v.d.y - 0.2, v.d.z)
        arr.setXYZ(1, lastPos.x, lastPos.y + 1.0, lastPos.z)
        arr.needsUpdate = true
        v.orb.visible = true
        v.orb.position.set(
          v.d.x + (lastPos.x - v.d.x) * u,
          (v.d.y - 0.2) + ((lastPos.y + 1.0) - (v.d.y - 0.2)) * u,
          v.d.z + (lastPos.z - v.d.z) * u
        )
        v.orb.scale.setScalar(0.65 + u * 0.95)
      } else {
        v.beam.visible = false
        v.orb.visible = false
      }
    }

    if (tetherTimer > 0) {
      tetherTimer = Math.max(0, tetherTimer - dt)
      const target = core.drones.find(item => item.id === tetherTargetId && item.alive)
      if (target) {
        tetherLine.visible = true
        const arr = tetherLine.geometry.attributes.position
        arr.setXYZ(0, lastPos.x, lastPos.y + 1.1, lastPos.z)
        arr.setXYZ(1, target.x, target.y, target.z)
        arr.needsUpdate = true
      } else {
        tetherLine.visible = false
      }
    } else {
      tetherLine.visible = false
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]
      b.life -= dt
      if (b.life <= 0) {
        group.remove(b.m)
        b.m.material.dispose()
        bursts.splice(i, 1)
        continue
      }
      b.vy -= 18 * dt
      b.m.position.x += b.vx * dt
      b.m.position.y += b.vy * dt
      b.m.position.z += b.vz * dt
      b.m.rotation.x += dt * 8
      b.m.material.opacity = Math.max(0, b.life / 0.78)
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]
      r.life -= dt
      if (r.life <= 0) {
        group.remove(r.ring)
        r.ring.material.dispose()
        rings.splice(i, 1)
        continue
      }
      const p = 1 - r.life / 0.52
      r.ring.scale.setScalar(1 + p * 7.5)
      r.ring.material.opacity = Math.max(0, (1 - p) * 0.9)
    }

    const showHp = res.hp < core.maxHp || res.inCombat
    hpBar.style.display = showHp ? 'flex' : 'none'
    hpFill.style.width = `${Math.max(0, Math.min(100, (res.hp / core.maxHp) * 100))}%`
    const showKills = res.kills > 0 || res.inCombat
    killTag.style.display = showKills ? 'inline-flex' : 'none'
    killCountEl.textContent = res.kills.toLocaleString('fa-IR')
    if (res.combo > 1 && res.comboTimer > 0) {
      comboEl.textContent = `×${res.combo.toLocaleString('fa-IR')}`
      comboEl.classList.add('on')
    } else {
      comboEl.classList.remove('on')
    }
    strikeBtn.style.display = res.locked ? 'inline-flex' : 'none'
  }

  function renderOverlay(camera, hidden = false) {
    if (hidden || !core.lockedId || !camera) {
      lockTag.style.display = 'none'
      return
    }
    const d = core.drones.find(item => item.id === core.lockedId && item.alive)
    if (!d) { lockTag.style.display = 'none'; return }
    proj.set(d.x, d.y + 4.4, d.z).project(camera)
    if (proj.z < -1 || proj.z > 1) { lockTag.style.display = 'none'; return }
    const x = Math.max(46, Math.min(innerWidth - 46, (proj.x * 0.5 + 0.5) * innerWidth))
    const y = Math.max(88, Math.min(innerHeight - 40, (-proj.y * 0.5 + 0.5) * innerHeight))
    lockTag.style.display = 'flex'
    lockTag.style.left = `${x}px`
    lockTag.style.top = `${y}px`
    const m = Math.round(core.lockedDist).toLocaleString('fa-IR')
    lockDistEl.textContent = `${m} متر`
  }

  function getBlips() {
    return core.drones.filter(d => d.alive).map(d => ({ x: d.x, z: d.z, hot: d.telegraph > 0 }))
  }

  return {
    step,
    renderOverlay,
    triggerStrike,
    getBlips,
    reset: () => core.resetAll(),
    get kills() { return core.kills },
    get hp() { return core.hp },
    get aliveCount() { return core.drones.filter(d => d.alive).length },
    dispose() {
      clearTimeout(popTimer)
      removeEventListener('keydown', onKey)
      scene.remove(group)
      style.remove()
      hpBar.remove()
      lockTag.remove()
      killTag.remove()
      popTag.remove()
      strikeBtn.remove()
    },
  }
}
