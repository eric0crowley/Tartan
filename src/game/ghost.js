// Personal-best race Ghost Runner: records compact 10 Hz path samples per course/mission,
// persists best run in localStorage, and renders a glowing cyan hologram silhouette racing beside you.
import * as THREE from 'three'

const STORE_PREFIX = 'tartan_ghost_v1_'
const SAMPLE_HZ = 10
const MAX_SAMPLES = 1500

function loadGhost(courseKey) {
  try {
    const raw = localStorage.getItem(STORE_PREFIX + courseKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.frames) || parsed.frames.length < 4) return null
    return parsed
  } catch { return null }
}

function saveGhost(courseKey, time, frames) {
  try {
    localStorage.setItem(STORE_PREFIX + courseKey, JSON.stringify({
      time: Number(time.toFixed(2)),
      frames,
    }))
  } catch { /* quota or private mode */ }
}

export function createGhostRunner(scene) {
  const root = new THREE.Group()
  root.name = 'GhostRunner'
  root.visible = false

  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x46e0d4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xeafffd,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  // Sleek minimalist holographic runner silhouette
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.58, 6, 12), holoMat)
  torso.position.y = 1.05
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), coreMat)
  head.position.y = 1.62
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 6, 28), coreMat)
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.08
  const trailGeo = new THREE.BufferGeometry()
  const trailPts = new Float32Array(18 * 3)
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPts, 3))
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({
    color: 0x46e0d4,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
  }))
  scene.add(trail)
  root.add(torso, head, ring)
  scene.add(root)

  let curKey = null
  let best = null
  let recording = []
  let nextSampleAt = 0
  let wasActive = false
  let trailCount = 0

  function courseKeyOf(race) {
    return race?.mission?.id ? `m_${race.mission.id}` : 'dawn_main'
  }

  function resetTrail() {
    trailCount = 0
    trail.visible = false
  }

  function step(t, race, motor, hidden = false) {
    if (!race || hidden) {
      root.visible = false
      trail.visible = false
      return
    }
    const key = courseKeyOf(race)
    if (key !== curKey) {
      curKey = key
      best = loadGhost(key)
      recording = []
      nextSampleAt = 0
      resetTrail()
    }
    const running = race.state === 'run'
    if (running && !wasActive) {
      recording = []
      nextSampleAt = 0
      resetTrail()
    }
    wasActive = running

    const elapsed = Number(race.elapsed || 0)
    if (running && elapsed >= nextSampleAt && recording.length < MAX_SAMPLES && motor?.position) {
      const p = motor.position
      recording.push([
        Math.round(elapsed * 100) / 100,
        Math.round(p.x * 10) / 10,
        Math.round(p.y * 10) / 10,
        Math.round(p.z * 10) / 10,
        Math.round((motor.yaw || 0) * 100) / 100,
      ])
      nextSampleAt = elapsed + 1 / SAMPLE_HZ
    }

    // Show best ghost racing beside player!
    if (running && best && best.frames.length >= 2) {
      const frames = best.frames
      if (elapsed <= frames[frames.length - 1][0]) {
        let i = 0
        while (i < frames.length - 2 && frames[i + 1][0] < elapsed) i++
        const a = frames[i], b = frames[i + 1]
        const span = Math.max(0.001, b[0] - a[0])
        const f = Math.min(1, Math.max(0, (elapsed - a[0]) / span))
        const gx = a[1] + (b[1] - a[1]) * f
        const gy = a[2] + (b[2] - a[2]) * f
        const gz = a[3] + (b[3] - a[3]) * f
        const gyaw = a[4] + (b[4] - a[4]) * f
        root.position.set(gx, gy, gz)
        root.rotation.y = gyaw
        const pulse = 1 + Math.sin(t * 7) * 0.08
        ring.scale.set(pulse, pulse, 1)
        root.visible = true

        // Shift glowing ribbon trail behind ghost
        const arr = trailGeo.attributes.position.array
        for (let k = arr.length - 3; k >= 3; k -= 3) {
          arr[k] = arr[k - 3]; arr[k + 1] = arr[k - 2]; arr[k + 2] = arr[k - 1]
        }
        arr[0] = gx; arr[1] = gy + 0.95; arr[2] = gz
        trailCount = Math.min(18, trailCount + 1)
        trailGeo.setDrawRange(0, trailCount)
        trailGeo.attributes.position.needsUpdate = true
        trail.visible = trailCount > 2
      } else {
        root.visible = false
        trail.visible = false
      }
    } else {
      root.visible = false
      trail.visible = false
    }
  }

  function commitFinish(race, elapsedTime) {
    const key = courseKeyOf(race)
    if (!recording.length || !Number.isFinite(elapsedTime) || elapsedTime <= 0.5) return false
    const existing = loadGhost(key)
    if (!existing || elapsedTime < existing.time) {
      saveGhost(key, elapsedTime, recording)
      best = { time: elapsedTime, frames: recording }
      return true
    }
    return false
  }

  return {
    step,
    commitFinish,
    get hasBest() { return !!best },
    get bestTime() { return best?.time ?? null },
  }
}
