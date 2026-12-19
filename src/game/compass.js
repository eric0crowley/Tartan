// Minimal top-center glass compass strip tracking Tehran landmarks & active race ring.
import { LANDMARKS } from './landmarks.js'

const WRAP = a => {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

export function createCompass() {
  const bar = document.createElement('div')
  bar.id = 'tartan-compass'
  bar.setAttribute('aria-hidden', 'true')
  bar.dir = 'ltr'

  const track = document.createElement('div')
  track.className = 'compass-track'
  const reticle = document.createElement('i')
  reticle.className = 'compass-center'
  bar.append(track, reticle)
  document.body.append(bar)

  const pins = LANDMARKS.filter(l => l.compass).map(l => {
    const el = document.createElement('span')
    el.className = 'compass-pin'
    el.style.setProperty('--pin-col', l.color)
    el.innerHTML = `<i>${l.icon}</i><b>${l.short}</b>`
    track.append(el)
    return { ...l, el, label: el.querySelector('b'), isRing: false }
  })

  const ringEl = document.createElement('span')
  ringEl.className = 'compass-pin compass-ring'
  ringEl.style.setProperty('--pin-col', '#ffd166')
  ringEl.innerHTML = `<i>◎</i><b>حلقه</b>`
  ringEl.hidden = true
  track.append(ringEl)
  const ringLabel = ringEl.querySelector('b')

  let lastFrame = 0
  let lastRingDist = ''
  const halfFov = 1.05 // ~60° each side of look direction

  function place(el, angle) {
    const ratio = angle / halfFov
    if (Math.abs(ratio) > 1.08) {
      el.style.opacity = '0'
      return null
    }
    const clamped = Math.max(-1, Math.min(1, ratio))
    const px = clamped * 102
    el.style.opacity = String(Math.max(0.36, 1 - Math.abs(ratio) * 0.58))
    return px
  }

  function update(game, hide = false, force = false) {
    const now = performance.now()
    if (!force && now - lastFrame < 48) return
    lastFrame = now
    const hidden = hide || !!game.state.paused
    bar.classList.toggle('hidden', hidden)
    if (hidden) return

    const { x, z } = game.motor.position
    const yaw = game.lens.yaw
    const fwdX = -Math.sin(yaw)
    const fwdZ = -Math.cos(yaw)
    const lookAngle = Math.atan2(fwdX, fwdZ)

    const visible = []
    for (const pin of pins) {
      if (pin.label) pin.label.style.opacity = '1'
      const targetAngle = Math.atan2(pin.pos[0] - x, pin.pos[2] - z)
      const px = place(pin.el, -WRAP(targetAngle - lookAngle))
      if (px !== null) visible.push({ el: pin.el, label: pin.label, isRing: false, px })
    }

    const target = game.race?.active ? game.race.target : null
    if (target) {
      ringEl.hidden = false
      const dist = Math.round(Math.hypot(target.x - x, target.z - z))
      const label = dist >= 1000 ? `${(dist / 1000).toFixed(1)}ک` : `${dist}م`
      if (label !== lastRingDist) {
        lastRingDist = label
        ringLabel.textContent = label
      }
      const targetAngle = Math.atan2(target.x - x, target.z - z)
      const px = place(ringEl, -WRAP(targetAngle - lookAngle))
      if (px !== null) visible.push({ el: ringEl, label: ringLabel, isRing: true, px })
    } else {
      ringEl.hidden = true
    }

    // Repulsion pass so overlapping landmark labels always separate cleanly!
    visible.sort((a, b) => a.px - b.px)
    const minGap = 44
    for (let i = 1; i < visible.length; i++) {
      const diff = visible[i].px - visible[i - 1].px
      if (diff < minGap) {
        const push = (minGap - diff) * 0.5
        visible[i - 1].px -= push
        visible[i].px += push
      }
    }
    for (const item of visible) {
      item.px = Math.max(-102, Math.min(102, item.px))
      item.el.style.transform = `translate3d(${item.px.toFixed(1)}px, 0, 0)`
    }
    // If clamped near the edge beside another pin, hide the non-ring word label (keep its dot/icon).
    for (let i = 0; i < visible.length; i++) {
      const a = visible[i]
      if (a.isRing || !a.label) continue
      for (let j = 0; j < visible.length; j++) {
        if (i === j) continue
        const b = visible[j]
        if (Math.abs(a.px - b.px) < 34 && (b.isRing || i > j)) {
          a.label.style.opacity = '0'
          break
        }
      }
    }
  }

  return {
    update,
    dispose() {
      bar.remove()
    },
  }
}
