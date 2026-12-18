// Swirling rooftop thermal wind updraft columns placed across open city avenues & landmark plazas.
// Gives exhilarating vertical lift, cyan/gold vortex visuals, subtle airy chime, and aerial points.
import * as THREE from 'three'

export const UPDRAFTS = [
  { id: 'canyon_n', x: 53, y: 12, z: 120, r: 10.5, h: 95, boost: 34, label: 'جریان هوای مرکز' },
  { id: 'summit_rise', x: 118, y: 210, z: 262, r: 12.0, h: 155, boost: 40, label: 'باد صعود به قله تارتن' },
  { id: 'west_tower', x: -193, y: 22, z: 109, r: 11.5, h: 125, boost: 38, label: 'جریان هوای غرب' },
  { id: 'heart_east', x: 463, y: 18, z: 132, r: 11.5, h: 118, boost: 36, label: 'باد قلب کلان‌شهر' },
  { id: 'river_w', x: -120, y: 10, z: -20, r: 11.0, h: 92, boost: 36, label: 'باد غرب رودخانه' },
  { id: 'midtown_e', x: 299, y: 16, z: 270, r: 10.5, h: 108, boost: 38, label: 'جریان بلوار مرتفع' },
  { id: 'south_ave', x: 188, y: 14, z: 430, r: 10.0, h: 98, boost: 34, label: 'باد جنوب' },
  { id: 'heart_plaza', x: 420, y: 12, z: 110, r: 11.0, h: 105, boost: 36, label: 'جریان قلب شهر' },
  { id: 'west_roof', x: -193, y: 40, z: 200, r: 10.0, h: 104, boost: 35, label: 'جریان بام‌های غرب' },
  { id: 'bridge_s', x: 188, y: 8, z: -230, r: 12.0, h: 86, boost: 32, label: 'باد پل بزرگ' },
  { id: 'farbank_n', x: 444, y: 12, z: -610, r: 11.0, h: 96, boost: 34, label: 'جریان آن‌سوی پل' },
]

export function playUpdraftSound(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const osc = audio.createOscillator()
  const osc2 = audio.createOscillator()
  const gain = audio.createGain()
  const filter = audio.createBiquadFilter()
  osc.type = 'triangle'
  osc2.type = 'sine'
  osc.frequency.setValueAtTime(240, now)
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.42)
  osc2.frequency.setValueAtTime(360, now)
  osc2.frequency.exponentialRampToValueAtTime(990, now + 0.38)
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(600, now)
  filter.frequency.exponentialRampToValueAtTime(1800, now + 0.42)
  filter.Q.value = 1.6
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.14, now + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52)
  osc.connect(filter)
  osc2.connect(filter)
  filter.connect(gain)
  gain.connect(out)
  osc.start(now)
  osc2.start(now)
  osc.stop(now + 0.55)
  osc2.stop(now + 0.55)
}

export function createUpdrafts(scene, { onTrigger } = {}) {
  const group = new THREE.Group()
  group.name = 'ThermalUpdrafts'
  const ringGeo = new THREE.TorusGeometry(1, 0.045, 6, 36)
  const coreGeo = new THREE.CylinderGeometry(0.62, 1.0, 1, 16, 1, true)
  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x46e0d4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  const goldMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  const colMat = new THREE.MeshBasicMaterial({
    color: 0x46e0d4,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })

  const nodes = UPDRAFTS.map((u, idx) => {
    const holder = new THREE.Group()
    holder.position.set(u.x, u.y, u.z)
    const col = new THREE.Mesh(coreGeo, colMat)
    col.scale.set(u.r * 0.72, u.h, u.r * 0.72)
    col.position.y = u.h * 0.5
    holder.add(col)

    const rings = []
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(ringGeo, i % 2 === 0 ? cyanMat : goldMat)
      m.rotation.x = Math.PI / 2
      holder.add(m)
      rings.push({ mesh: m, phase: i / 4 + idx * 0.13 })
    }
    group.add(holder)
    return { ...u, holder, rings, cooldown: 0 }
  })
  scene.add(group)

  let toastEl = null
  let toastTimer = null
  function flashToast(text) {
    if (typeof document === 'undefined') return
    if (!toastEl) {
      toastEl = document.createElement('div')
      toastEl.id = 'tartan-updraft-toast'
      toastEl.dir = 'rtl'
      Object.assign(toastEl.style, {
        position: 'fixed',
        top: '18%',
        left: '50%',
        transform: 'translateX(-50%) translateY(-8px)',
        padding: '6px 14px',
        borderRadius: '999px',
        background: 'rgba(6, 14, 22, 0.72)',
        border: '1px solid rgba(70, 224, 212, 0.55)',
        color: '#b8fff8',
        fontFamily: "'Vazirmatn', sans-serif",
        fontSize: '12px',
        fontWeight: '800',
        letterSpacing: '0',
        pointerEvents: 'none',
        zIndex: '48',
        opacity: '0',
        transition: 'opacity 180ms ease, transform 220ms ease',
        boxShadow: '0 8px 24px rgba(0,0,0,0.38)',
        backdropFilter: 'blur(8px)',
      })
      document.body.append(toastEl)
    }
    toastEl.textContent = text
    toastEl.style.opacity = '1'
    toastEl.style.transform = 'translateX(-50%) translateY(0)'
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      if (!toastEl) return
      toastEl.style.opacity = '0'
      toastEl.style.transform = 'translateX(-50%) translateY(-10px)'
    }, 1150)
  }

  function step(t, dt, motor, paused = false) {
    group.visible = true
    const px = motor?.position?.x ?? 0
    const py = motor?.position?.y ?? 0
    const pz = motor?.position?.z ?? 0
    for (const u of nodes) {
      if (u.cooldown > 0) u.cooldown = Math.max(0, u.cooldown - dt)
      const distSq = (px - u.x) ** 2 + (pz - u.z) ** 2
      u.holder.visible = distSq < 620 * 620
      if (u.holder.visible) {
        for (const r of u.rings) {
          const p = (t * 0.48 + r.phase) % 1
          const sc = u.r * (0.58 + Math.sin(p * Math.PI) * 0.34)
          r.mesh.position.y = p * u.h
          r.mesh.scale.set(sc, sc, 1)
          r.mesh.rotation.z = t * 1.4 + r.phase * 6
        }
      }
      if (paused || !motor || distSq > u.r * u.r) continue
      if (py >= u.y - 3 && py <= u.y + u.h) {
        // Gentle buoyant lift while flying/falling through the thermal column
        if (motor.velocity.y < u.boost) {
          motor.velocity.y = Math.min(u.boost, motor.velocity.y + (u.boost * 2.2) * dt)
          motor.action.mode = 'air'
        }
        if (u.cooldown <= 0) {
          u.cooldown = 2.4
          flashToast(`↑ ${u.label}`)
          onTrigger?.(u)
        }
      }
    }
  }

  return { step, group, nodes }
}
