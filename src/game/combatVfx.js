// Lightweight 3D combat effects:
// - Curved 3D crescent melee slash ribbons (turquoise/white light, molten gold heavy/AoE)
// - Floating 3D Persian damage & counter popups (۲۸, ۵۵!, ۷۵!, دفع بی‌نقص!, ناک‌اوت!)
// - Stretched directional impact spark streaks + glowing ground crater dust rings
// - Subtle holographic summit training-terrace perimeter ring
import * as T from 'three'
import { ARENA_RADIUS } from './sparring.js'

const fa = n => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

function createSlashGeometry(radius = 2.05, width = 0.42, arc = Math.PI * 0.78, segs = 18) {
  const pos = new Float32Array((segs + 1) * 2 * 3)
  const uv = new Float32Array((segs + 1) * 2 * 2)
  const idx = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const a = -arc * 0.5 + arc * t
    // Taper both ends smoothly into razor tips
    const taper = Math.sin(t * Math.PI)
    const rIn = radius - width * 0.5 * taper
    const rOut = radius + width * 0.5 * taper
    const ca = Math.cos(a), sa = Math.sin(a)
    const vi = i * 2
    pos[vi * 3 + 0] = ca * rIn;  pos[vi * 3 + 1] = 0; pos[vi * 3 + 2] = sa * rIn
    pos[(vi + 1) * 3 + 0] = ca * rOut; pos[(vi + 1) * 3 + 1] = 0; pos[(vi + 1) * 3 + 2] = sa * rOut
    uv[vi * 2 + 0] = t; uv[vi * 2 + 1] = 0
    uv[(vi + 1) * 2 + 0] = t; uv[(vi + 1) * 2 + 1] = 1
    if (i < segs) {
      idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

function makeSlashTexture(isGold = false) {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 64
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 256, 0)
  grad.addColorStop(0.0, 'rgba(255,255,255,0)')
  grad.addColorStop(0.35, isGold ? 'rgba(255,196,61,0.55)' : 'rgba(70,224,212,0.55)')
  grad.addColorStop(0.75, isGold ? 'rgba(255,235,140,0.95)' : 'rgba(180,255,248,0.95)')
  grad.addColorStop(1.0, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 64)
  // Razor white core streak down the outer edge
  const vgrad = g.createLinearGradient(0, 0, 0, 64)
  vgrad.addColorStop(0.0, 'rgba(0,0,0,0)')
  vgrad.addColorStop(0.62, 'rgba(255,255,255,0.65)')
  vgrad.addColorStop(0.84, 'rgba(255,255,255,1.0)')
  vgrad.addColorStop(1.0, 'rgba(0,0,0,0)')
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = vgrad
  g.fillRect(0, 0, 256, 64)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function makePopupTexture(text, color = '#46e0d4', big = false) {
  const c = document.createElement('canvas')
  c.width = big ? 320 : 192
  c.height = big ? 96 : 72
  const g = c.getContext('2d')
  g.clearRect(0, 0, c.width, c.height)
  g.font = `900 ${big ? 42 : 36}px Vazirmatn, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if ('direction' in g) g.direction = 'rtl'
  g.lineJoin = 'round'
  g.lineWidth = big ? 10 : 8
  g.strokeStyle = 'rgba(6,10,18,0.92)'
  g.strokeText(text, c.width * 0.5, c.height * 0.52, c.width - 28)
  g.shadowColor = color
  g.shadowBlur = 14
  g.fillStyle = color
  g.fillText(text, c.width * 0.5, c.height * 0.52, c.width - 28)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function createCombatVfx(scene) {
  if (!scene || typeof document === 'undefined') {
    return {
      spawnSlash() {}, spawnPopup() {}, spawnStreaks() {}, spawnCrater() {},
      setArena() {}, setVisible() {}, update() {}, clear() {}, destroy() {},
    }
  }

  const group = new T.Group()
  group.name = 'SparringEffects'
  scene.add(group)
  const slashGeo = createSlashGeometry(1.30, 0.39, Math.PI * 0.85, 18)
  const slashTexCyan = makeSlashTexture(false)
  const slashTexGold = makeSlashTexture(true)
  const sparkGeo = new T.BoxGeometry(0.033, 0.033, 0.46)
  const sparkMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.84, toneMapped: false,
    depthWrite: false, blending: T.AdditiveBlending })
  const maxSparks = 64
  const sparkBatch = new T.InstancedMesh(sparkGeo, sparkMat, maxSparks)
  sparkBatch.frustumCulled = false
  sparkBatch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sparkBatch.count = 0
  const sparkPose = new T.Object3D(), sparkColor = new T.Color()
  const sparkDir = new T.Vector3(), sparkForward = new T.Vector3(0, 0, 1)
  group.add(sparkBatch)

  const ringGeo = new T.RingGeometry(0.71, 0.77, 36); ringGeo.rotateX(-Math.PI / 2)
  const arenaGroup = new T.Group()
  arenaGroup.name = 'SparringArenaFloor'
  arenaGroup.visible = false
  group.add(arenaGroup)
  const outerGeo = new T.RingGeometry(ARENA_RADIUS - 0.026, ARENA_RADIUS + 0.026, 80)
  outerGeo.rotateX(-Math.PI / 2)
  const outerMat = new T.MeshBasicMaterial({ color: 0x65f1e6, transparent: true, opacity: 0.40,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })
  const outer = new T.Mesh(outerGeo, outerMat)
  const marks = []
  for (let i = 0; i < 48; i++) {
    const yaw = i * Math.PI / 24
    const major = i % 6 === 0
    const r = ARENA_RADIUS - (major ? 0.24 : 0.085)
    marks.push(Math.sin(yaw) * r, 0.004, Math.cos(yaw) * r,
      Math.sin(yaw) * (ARENA_RADIUS - 0.04), 0.004, Math.cos(yaw) * (ARENA_RADIUS - 0.04))
  }
  const tickGeo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(marks, 3))
  const tickMat = new T.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.70, depthWrite: false, toneMapped: false })
  arenaGroup.add(outer, new T.LineSegments(tickGeo, tickMat))

  const slashes = []
  const popups = []
  const streaks = []
  const craters = []
  let tAccum = 0

  function setArena(center, visible = true) {
    if (!center) { arenaGroup.visible = false; return }
    arenaGroup.visible = !!visible
    arenaGroup.position.set(center.x, center.y + 0.036, center.z)
  }

  function spawnSlash(pos, yaw = 0, opts = {}) {
    const { isGold = false, tilt = 0.35, spin = 1, height = 1.15, scale = 1.0 } = opts
    const mat = new T.MeshBasicMaterial({
      map: isGold ? slashTexGold : slashTexCyan,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    })
    const m = new T.Mesh(slashGeo, mat)
    m.position.set(pos.x, pos.y + height, pos.z)
    m.rotation.order = 'YXZ'
    // +X arc center rotated by (yaw - PI/2) around +Y aims straight along Tartan's +Z forward (+sin(yaw), +cos(yaw))
    m.rotation.y = yaw - Math.PI * 0.5 - (spin > 0 ? 0.52 : -0.52)
    m.rotation.z = tilt
    m.scale.setScalar(scale * 0.8)
    group.add(m)
    slashes.push({ m, mat, age: 0, dur: isGold ? 0.28 : 0.21, spin, baseYaw: m.rotation.y, baseScale: scale })
  }

  function spawnPopup(pos, label, color = '#46e0d4', big = false) {
    const txt = fa(label)
    const tex = makePopupTexture(txt, color, big)
    const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1, toneMapped: false })
    const sp = new T.Sprite(mat)
    const jx = (Math.random() - 0.5) * 0.55
    const jz = (Math.random() - 0.5) * 0.55
    sp.position.set(pos.x + jx, pos.y + (big ? 2.25 : 1.85), pos.z + jz)
    const w = big ? 1.76 : 1.03
    const h = w * tex.image.height / tex.image.width
    sp.scale.set(w * 0.4, h * 0.4, 1)
    group.add(sp)
    popups.push({ sp, mat, tex, age: 0, dur: big ? 1.05 : 0.78, w, h, vy: big ? 1.55 : 1.95 })
  }

  function spawnStreaks(pos, color = 0x46e0d4, count = 12, speed = 8.5, dx = 0, dz = 0) {
    const direction = Math.atan2(dz, dx)
    for (let i = 0; i < count && streaks.length < maxSparks; i++) {
      const a = dx || dz ? direction + (Math.random() - 0.5) * 2.9 : Math.random() * Math.PI * 2
      const elev = (Math.random() - 0.15) * 0.95
      const sp = speed * (0.52 + Math.random() * 0.7)
      streaks.push({ x: pos.x, y: pos.y + 1.08, z: pos.z, color,
        vx: Math.cos(a) * Math.cos(elev) * sp, vy: Math.sin(elev) * sp + 1.05, vz: Math.sin(a) * Math.cos(elev) * sp,
        age: 0, dur: 0.19 + Math.random() * 0.19 })
    }
  }

  function spawnCrater(pos, isGold = true) {
    for (let k = 0; k < 2; k++) {
      const mat = new T.MeshBasicMaterial({
        color: k === 0 ? (isGold ? 0xffd166 : 0x46e0d4) : 0xfff5d6,
        transparent: true,
        opacity: k === 0 ? 0.70 : 0,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      })
      const m = new T.Mesh(ringGeo, mat)
      m.position.set(pos.x, pos.y + 0.050 + k * 0.015, pos.z)
      group.add(m)
      craters.push({ m, mat, age: -k * 0.055, dur: 0.52 + k * 0.1, maxScale: isGold ? (3.65 - k * 0.74) : 2.5 })
    }
  }

  function update(dt) {
    const stepDt = Math.max(0, Math.min(0.05, dt || 0))
    tAccum += stepDt
    if (arenaGroup.visible) outerMat.opacity = 0.44 + 0.07 * Math.sin(tAccum * 2.1)

    for (let i = slashes.length - 1; i >= 0; i--) {
      const s = slashes[i]
      s.age += stepDt
      const u = s.age / s.dur
      if (u >= 1) { s.m.removeFromParent(); s.mat.dispose(); slashes.splice(i, 1); continue }
      const ease = 1 - Math.pow(1 - u, 3)
      s.m.rotation.y = s.baseYaw + s.spin * ease * 1.35
      s.m.scale.setScalar(s.baseScale * (0.82 + ease * 0.58))
      s.mat.opacity = 0.95 * Math.pow(1 - u, 1.45)
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i]
      p.age += stepDt
      const u = p.age / p.dur
      if (u >= 1) { p.sp.removeFromParent(); p.tex.dispose(); p.mat.dispose(); popups.splice(i, 1); continue }
      p.sp.position.y += p.vy * stepDt * (1 - u * 0.65)
      const punch = u < 0.14 ? 0.45 + (u / 0.14) * 0.85 : (u < 0.3 ? 1.3 - (u - 0.14) / 0.16 * 0.3 : 1.0)
      p.sp.scale.set(p.w * punch, p.h * punch, 1)
      p.mat.opacity = u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45)
    }

    let instances = 0
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i], u = (s.age += stepDt) / s.dur
      if (u >= 1) { streaks.splice(i, 1); continue }
      s.x += s.vx * stepDt; s.y += s.vy * stepDt; s.z += s.vz * stepDt
      s.vy -= 14 * stepDt
      sparkPose.position.set(s.x, s.y, s.z)
      sparkDir.set(s.vx, s.vy, s.vz).normalize()
      sparkPose.quaternion.setFromUnitVectors(sparkForward, sparkDir)
      sparkPose.scale.set(1 - u * 0.89, 1 - u * 0.89, 1.06 - u * 0.95)
      sparkPose.updateMatrix()
      sparkBatch.setMatrixAt(instances, sparkPose.matrix)
      sparkBatch.setColorAt(instances++, sparkColor.setHex(s.color).multiplyScalar(1 - u * 0.91))
    }
    sparkBatch.count = instances
    if (instances) {
      sparkBatch.instanceMatrix.needsUpdate = true
      sparkBatch.instanceColor.needsUpdate = true
    }

    for (let i = craters.length - 1; i >= 0; i--) {
      const cr = craters[i]
      cr.age += stepDt
      if (cr.age < 0) continue
      const u = cr.age / cr.dur
      if (u >= 1) { cr.m.removeFromParent(); cr.mat.dispose(); craters.splice(i, 1); continue }
      const ease = 1 - Math.pow(1 - u, 3)
      cr.m.scale.setScalar(0.5 + ease * cr.maxScale)
      cr.mat.opacity = (1 - u) * 0.72
    }
  }

  function clear() {
    for (const s of slashes) { s.m.removeFromParent(); s.mat.dispose() }
    for (const p of popups) { p.sp.removeFromParent(); p.tex.dispose(); p.mat.dispose() }
    for (const cr of craters) { cr.m.removeFromParent(); cr.mat.dispose() }
    slashes.length = popups.length = craters.length = streaks.length = sparkBatch.count = 0
  }

  function destroy() {
    clear()
    group.removeFromParent()
    slashGeo.dispose(); slashTexCyan.dispose(); slashTexGold.dispose()
    sparkBatch.dispose(); sparkGeo.dispose(); sparkMat.dispose(); ringGeo.dispose()
    outerGeo.dispose(); tickGeo.dispose(); outerMat.dispose(); tickMat.dispose()
  }

  return { spawnSlash, spawnPopup, spawnStreaks, spawnCrater, setArena, setVisible(on) { group.visible = on }, update, clear, destroy }
}
