// Three training holograms on the compact octagonal observation deck.
// Combat is opt-in: until Tartan strikes, their stance is a demonstration.
import * as T from 'three'

export const ARENA_RADIUS = 3.55 // the real deck has an inradius of 4.2 m
export const PARRY_WINDOW = 0.24
const STRIKE_RANGE = 1.9, WINDUP = 0.79, CHAIN_TIME = 3.6
const clamp = T.MathUtils.clamp
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const ranks = [
  { min: 0, code: 'D', label: 'آماده' }, { min: 2, code: 'C', label: 'خوب' },
  { min: 4, code: 'B', label: 'عالی' }, { min: 7, code: 'A', label: 'حرفه‌ای' },
  { min: 10, code: 'S', label: 'فوق‌العاده' }, { min: 14, code: 'SS', label: 'افسانه‌ای' },
  { min: 19, code: 'تارتن', label: 'اسطوره‌ای' },
]
export function getComboRank(points) {
  for (let i = ranks.length - 1; i > 0; i--) if (points >= ranks[i].min) return ranks[i]
  return ranks[0]
}

function senseTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const g = c.getContext('2d')
  g.strokeStyle = g.shadowColor = '#fff3bf'
  g.lineWidth = 4; g.lineCap = 'round'; g.shadowBlur = 10
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    g.beginPath()
    g.moveTo(48 + Math.cos(a) * 27, 48 + Math.sin(a) * 27)
    g.lineTo(48 + Math.cos(a) * 40, 48 + Math.sin(a) * 40)
    g.stroke()
  }
  g.fillStyle = '#fff3bf'
  g.beginPath()
  g.moveTo(52, 22); g.lineTo(34, 49); g.lineTo(47, 49); g.lineTo(40, 74)
  g.lineTo(65, 43); g.lineTo(51, 43); g.closePath(); g.fill()
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function healthMeter() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 24
  const g = c.getContext('2d')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false })
  const mesh = new T.Sprite(mat)
  mesh.position.y = 2.05; mesh.scale.set(0.97, 0.18, 1)
  function set(ratio, state) {
    const color = state === 'ko' ? '#ff6e83' : state === 'stun' ? '#ffd166' : '#72eee2'
    g.clearRect(0, 0, 128, 24)
    g.fillStyle = 'rgba(7,13,24,.93)'; g.strokeStyle = color; g.lineWidth = 2
    g.beginPath(); g.roundRect(2, 3, 124, 18, 8); g.fill(); g.stroke()
    const w = Math.round(114 * ratio)
    if (w > 0) {
      g.fillStyle = color
      g.beginPath(); g.roundRect(7, 8, w, 8, Math.min(4, w / 2)); g.fill()
    }
    map.needsUpdate = true
  }
  set(1, 'ok')
  return { mesh, set, dispose() { map.dispose(); mat.dispose() } }
}

// Light the facets locally; the city uses its own materials, not Three's lights.
function panelLighting(geometry) {
  const normals = geometry.getAttribute('normal')
  const colors = new Float32Array(normals.count * 3)
  for (let i = 0; i < normals.count; i++) {
    const d = Math.max(0, 0.37 * normals.getX(i) + 0.79 * normals.getY(i) + 0.49 * normals.getZ(i))
    const lit = 0.35 + 0.65 * d
    colors[i * 3] = lit * 0.91; colors[i * 3 + 1] = lit * 0.965; colors[i * 3 + 2] = lit
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}
export function createSparringBots(scene, { random = Math.random } = {}) {
  const group = new T.Group()
  group.name = 'SparringBots'
  group.visible = false
  scene.add(group)

  const glyph = senseTexture()
  const box = panelLighting(new T.BoxGeometry(1, 1, 1))
  const tapered = panelLighting(new T.CylinderGeometry(0.49, 0.32, 1, 6))
  const joint = panelLighting(new T.SphereGeometry(0.5, 8, 6))
  const coreGeo = new T.OctahedronGeometry(0.5)
  const ringGeo = new T.RingGeometry(0.46, 0.56, 32); ringGeo.rotateX(-Math.PI / 2)
  const center = new T.Vector3(), flash = new T.Color(0xe8ba6b)

  function buildBot(i) {
    const root = new T.Group(), body = new T.Group(), torso = new T.Group()
    root.name = `TrainingUnit${i + 1}`
    root.add(body)
    group.add(root)
    const accent = i === 1 ? 0xffd166 : 0x63f1e6
    const shellColor = new T.Color(i === 1 ? 0x494659 : 0x354c65)
    const shell = new T.MeshBasicMaterial({ color: shellColor, vertexColors: true })
    const alloy = new T.MeshBasicMaterial({ color: i === 1 ? 0x9a8262 : 0x7493a5, vertexColors: true })
    const emit = new T.MeshBasicMaterial({ color: accent, toneMapped: false })
    const ringMat = new T.MeshBasicMaterial({ color: accent, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.63 })
    function part(parent, geo, mat, p, scale) {
      const mesh = new T.Mesh(geo, mat)
      mesh.position.fromArray(p); mesh.scale.fromArray(scale)
      parent.add(mesh)
      return mesh
    }
    part(root, ringGeo, ringMat, [0, 0.035, 0], [1, 1, 1])
    torso.position.y = 0.91
    body.add(torso)
    part(torso, tapered, shell, [0, 0.24, 0], [0.54, 0.47, 0.36])
    part(torso, box, alloy, [0, 0.42, 0.125], [0.34, 0.105, 0.13])
    part(body, box, alloy, [0, 0.82, 0], [0.33, 0.16, 0.24])
    const core = part(torso, coreGeo, emit, [0, 0.235, 0.21], [0.20, 0.20, 0.13])
    part(torso, joint, shell, [0, 0.69, 0], [0.33, 0.35, 0.30])
    part(torso, box, emit, [0, 0.70, 0.139], [0.22, 0.037, 0.09])
    const arms = []
    for (const side of [-1, 1]) {
      const arm = new T.Group(), elbow = new T.Group()
      arm.position.set(side * 0.30, 0.40, 0)
      elbow.position.y = -0.255
      torso.add(arm); arm.add(elbow)
      part(arm, joint, alloy, [0, 0, 0], [0.23, 0.22, 0.22])
      part(arm, box, emit, [side * 0.024, 0.023, 0.107], [0.14, 0.025, 0.028])
      part(arm, box, shell, [side * 0.018, -0.13, 0], [0.125, 0.245, 0.13])
      part(elbow, tapered, alloy, [side * 0.018, -0.125, 0.015], [0.155, 0.27, 0.19])
      part(elbow, box, emit, [side * 0.018, -0.155, 0.111], [0.035, 0.22, 0.028])
      const x = side * 0.162, z = side * 0.085
      part(body, tapered, shell, [x, 0.59, z], [0.18, 0.44, 0.21])
      part(body, tapered, alloy, [x, 0.22, z], [0.19, 0.35, 0.19])
      part(body, box, shell, [x, 0.067, z + 0.072], [0.18, 0.135, 0.29])
      arms.push({ arm, elbow })
    }
    const hp = healthMeter()
    const senseMat = new T.SpriteMaterial({ map: glyph, color: 0xffd166, depthWrite: false, toneMapped: false })
    const sense = new T.Sprite(senseMat)
    sense.position.y = 2.53; sense.scale.set(0.76, 0.76, 1); sense.visible = false
    root.add(hp.mesh, sense)
    const maxHp = i === 1 ? 126 : 104
    return { i, root, body, torso, arms, core, ringMat, sense, senseMat, hp, shell, shellColor, alloy, emit, accent,
      home: new T.Vector3(), vel: new T.Vector3(), maxHp, health: maxHp, counter: 0, recoil: 0, recovery: 0, respawn: 0 }
  }

  const bots = [0, 1, 2].map(buildBot)
  let enabled = true, spawned = false, engaged = false, visible = true
  let attacker = null, windup = 0, wait = 0, age = 0
  let hits = 0, kos = 0, parries = 0, combo = 0, chainLeft = 0, style = 0
  const inside = (p, radius = 4.55, height = 2.6) =>
    spawned && Math.abs(p.y - center.y) <= height && distance(center, p) <= radius

  function refresh(b) { b.hp.set(b.health / b.maxHp, b.health <= 0 ? 'ko' : b.counter > 0 ? 'stun' : 'ok') }
  function resetBot(b) {
    b.root.position.copy(b.home)
    b.body.rotation.set(0, 0, 0); b.body.position.y = 0; b.body.scale.setScalar(1)
    b.torso.rotation.set(0, 0, 0)
    b.vel.set(0, 0, 0)
    b.counter = b.recoil = b.recovery = b.respawn = 0
    b.health = b.maxHp
    b.sense.visible = false
    b.ringMat.opacity = 0.63
    b.emit.color.setHex(b.accent)
    b.shell.color.copy(b.shellColor)
    refresh(b)
  }

  function clearAttack(delay) {
    if (attacker) attacker.sense.visible = false
    attacker = null; windup = 0; wait = delay
  }

  function spawnNear(origin, viewYaw = 0) {
    center.copy(origin)
    const fx = -Math.sin(viewYaw), fz = -Math.cos(viewYaw)
    for (const b of bots) {
      const f = b.i === 1 ? 2.48 : 1.55
      const side = (b.i - 1) * 1.55
      b.home.set(origin.x + fx * f - fz * side, origin.y, origin.z + fz * f + fx * side)
      resetBot(b)
      b.root.rotation.y = Math.atan2(origin.x - b.home.x, origin.z - b.home.z)
    }
    spawned = true; engaged = false
    hits = kos = parries = combo = chainLeft = style = age = 0
    clearAttack(0.92)
    group.visible = enabled && visible
  }

  function faceDot(pos, yaw, target, dist) {
    return dist <= 0.15 ? 1 : (Math.sin(yaw) * (target.x - pos.x) + Math.cos(yaw) * (target.z - pos.z)) / dist
  }

  function getNearestTarget(pos, yaw, maxDist = 4.0) {
    if (!enabled || !inside(pos)) return null
    let best = null, bestScore = Infinity
    for (const b of bots) {
      const target = b.root.position, d = distance(pos, target)
      if (b.health <= 0 || d > maxDist) continue
      const dot = faceDot(pos, yaw, target, d)
      if (dot < -0.25 && d > 1.85) continue
      const score = d + (1 - dot) * 0.7 - (b.counter > 0 ? 1.25 : 0)
      if (score < bestScore) { bestScore = score; best = target }
    }
    return best
  }

  function engage(pos) { if (enabled && inside(pos)) engaged = true }

  function canParry(pos) {
    return enabled && !!attacker && windup <= PARRY_WINDOW && inside(pos, 4.05, 0.85)
      && distance(pos, attacker.root.position) <= STRIKE_RANGE + 0.45
  }

  function tryParry(pos) {
    if (!canParry(pos)) return null
    const b = attacker
    clearAttack(1.32)
    b.counter = 2.75; b.recoil = 0.72
    refresh(b)
    parries++; combo++; chainLeft = CHAIN_TIME
    style = Math.min(24, style + 2.6)
    return b.root.position.clone()
  }

  function tryHit(pos, yaw, move) {
    if (!enabled || !inside(pos, 4.40, move.rise ?? 1.22) || (move.ground && Math.abs(pos.y - center.y) > 0.65)) return []
    const candidates = []
    for (const b of bots) {
      if (b.health <= 0) continue
      const d = distance(pos, b.root.position)
      if (d > move.range || (!move.area && faceDot(pos, yaw, b.root.position, d) < 0.42)) continue
      candidates.push({ b, d })
    }
    if (!move.area && candidates.length > 1) {
      candidates.sort((a, b) => a.d - b.d)
      candidates.length = 1
    }
    if (!candidates.length) return []
    engage(pos)
    combo++
    chainLeft = CHAIN_TIME
    style += move.heavy ? 1.85 : 1.24
    return candidates.map(({ b, d }) => {
      const p = b.root.position, crit = b.counter > 0
      const dmg = crit ? Math.round(move.damage * 1.8) : move.damage
      const wasAttacker = attacker === b
      if (wasAttacker) clearAttack(0.97)
      b.counter = 0
      b.recoil = 1
      b.health = Math.max(0, b.health - dmg)
      const ko = b.health === 0
      if (ko) { b.respawn = 2.6; kos++; style += 1.65 }
      if (crit) style += 1.5
      hits++
      style = Math.min(style, 24)
      const dx = d > 0.03 ? (p.x - pos.x) / d : Math.sin(yaw)
      const dz = d > 0.03 ? (p.z - pos.z) / d : Math.cos(yaw)
      const kb = ko ? 5.7 : move.heavy ? 4.35 : 2.75
      b.vel.set(dx * kb, 0, dz * kb)
      refresh(b)
      return { pos: p.clone(), dmg, ko, crit, dx, dz }
    })
  }

  function clampDeck(p) {
    const d = distance(p, center)
    if (d <= ARENA_RADIUS - 0.24) return
    const k = (ARENA_RADIUS - 0.24) / d
    p.x = center.x + (p.x - center.x) * k
    p.z = center.z + (p.z - center.z) * k
  }

  function setVisible(on) { visible = on; group.visible = enabled && spawned && visible }

  function update(dt, pos, defense = null) {
    if (!enabled || !spawned) return null
    age += dt
    chainLeft = Math.max(0, chainLeft - dt)
    if (chainLeft === 0) combo = 0
    style = Math.max(0, style - dt * (chainLeft > 0 ? 0.30 : 3.8))
    const nearby = inside(pos, 4.30, 2.7)
    const inReach = inside(pos, 4.15, 1.20)
    if (!nearby && (attacker || engaged)) { engaged = false; clearAttack(0.92) }
    if (!attacker && engaged && inReach && (wait -= dt) <= 0) {
      let closest = 3.8
      for (const b of bots) {
        if (b.health <= 0 || b.counter > 0 || b.recovery > 0 || b.recoil > 0.22) continue
        const d = distance(pos, b.root.position) + random() * 0.4
        if (d < closest) { attacker = b; closest = d }
      }
      if (attacker) windup = WINDUP
      else wait = 0.25
    }
    let contact = null
    for (const b of bots) {
      const p = b.root.position
      if (b.health <= 0) {
        b.respawn -= dt
        if (b.respawn <= 0) { resetBot(b); continue }
        const lose = clamp((2.6 - b.respawn) / 0.19, 0, 1)
        const reform = clamp(b.respawn / 0.28, 0.05, 1)
        b.body.rotation.x = -lose * 1.25
        b.body.position.y = lose * 0.14
        b.body.scale.set(1, reform, 1)
        b.ringMat.opacity = 0.26 + 0.38 * (1 - reform)
      } else {
        if (b.counter > 0) {
          b.counter = Math.max(0, b.counter - dt)
          if (b.counter === 0) refresh(b)
        }
        b.recovery = Math.max(0, b.recovery - dt)
        const facing = Math.atan2(pos.x - p.x, pos.z - p.z)
        const offset = facing - b.root.rotation.y
        if (nearby) b.root.rotation.y += Math.atan2(Math.sin(offset), Math.cos(offset)) * ease(8, dt)
        const attacking = b === attacker
        const u = attacking ? clamp(1 - windup / WINDUP, 0, 1) : 0
        const dash = attacking && u > 0.56
        if (dash && inReach) {
          const d = distance(p, pos)
          const step = Math.min(4.5 * dt, Math.max(0, d - 1.10)) / Math.max(0.01, d)
          p.x += (pos.x - p.x) * step; p.z += (pos.z - p.z) * step
        } else if (!attacking && b.counter <= 0 && b.recoil < 0.24) {
          const phase = age * 0.69 + b.i * 2.1
          const orbit = engaged ? 0.65 : 0.12
          p.x += (b.home.x + Math.cos(phase) * orbit - p.x) * ease(1.8, dt)
          p.z += (b.home.z + Math.sin(phase) * orbit - p.z) * ease(1.8, dt)
        }
        const hot = attacking && windup <= PARRY_WINDOW
        b.sense.visible = attacking
        b.senseMat.color.setHex(hot ? 0xffda73 : 0xff9d68)
        const size = hot ? 0.89 : 0.62 + u * 0.16
        b.sense.scale.set(size, size, 1)
        b.ringMat.opacity = hot ? 0.94 : b.counter > 0 ? 0.81 : 0.48
        b.emit.color.setHex(hot || b.counter > 0 ? 0xffd166 : attacking ? 0xff9d68 : b.accent)
        const swing = b.recovery > 0 ? Math.min(1, b.recovery * 4) : 0
        const sway = Math.sin(age * 3 + b.i) * 0.08
        b.arms[0].arm.rotation.set(-0.22 + sway - u * 0.56, 0, -0.27)
        b.arms[1].arm.rotation.set(-0.25 - sway - u * 1.25 + swing * 1.35, 0, 0.26 + u * 0.32)
        b.arms[0].elbow.rotation.x = -0.65 - u * 0.23
        b.arms[1].elbow.rotation.x = -0.59 - u * 0.58 + swing * 0.56
        b.torso.rotation.y = u * -0.50 + swing * 0.68
        b.core.rotation.y = age * 2.1
        b.body.position.y = 0.012 + sway * 0.12
        b.body.rotation.x = -b.recoil * 0.49 + u * 0.16 - swing * 0.27
        b.body.rotation.z = b.counter > 0 ? Math.sin(age * 14 + b.i) * 0.11 : b.recoil * 0.12
        b.shell.color.copy(b.shellColor).lerp(flash, b.recoil * 0.42)
        b.recoil *= Math.exp(-dt * 7.2)
        if (attacking && (windup -= dt) <= 0) {
          const hit = inReach && Math.abs(pos.y - center.y) < 0.94 && distance(pos, p) < STRIKE_RANGE
          b.recovery = 0.56
          clearAttack(1.26 + random() * 0.64)
          if (hit) {
            const result = defense === 'evade' ? 'evade' : defense === 'guard' ? 'block' : 'hit'
            if (result === 'hit') { combo = chainLeft = 0; style *= 0.52 }
            contact = { result, pos: p.clone() }
          }
        }
      }
      p.addScaledVector(b.vel, dt)
      b.vel.multiplyScalar(Math.exp(-dt * 7.1))
      clampDeck(p)
    }
    return contact
  }

  function setEnabled(on) {
    enabled = Boolean(on)
    engaged = false
    clearAttack(0.92)
    setVisible(visible)
  }

  function destroy() {
    group.removeFromParent()
    for (const b of bots) {
      b.shell.dispose(); b.alloy.dispose(); b.emit.dispose(); b.ringMat.dispose()
      b.hp.dispose(); b.senseMat.dispose()
    }
    glyph.dispose(); box.dispose(); tapered.dispose(); joint.dispose(); coreGeo.dispose(); ringGeo.dispose()
  }

  return {
    group, center, spawnNear, inside, getNearestTarget, engage, tryHit, canParry, tryParry, update, setEnabled, setVisible, destroy,
    get enabled() { return enabled },
    get engaged() { return engaged },
    get telegraph() { return windup },
    get stats() { return { hits, kos, parries, combo, rank: getComboRank(style), rankPoints: style, chain: chainLeft / CHAIN_TIME } },
  }
}
