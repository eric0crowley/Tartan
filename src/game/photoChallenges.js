// Tehran Viewpoint Photo Challenges: live landmark framing detection inside Photo Mode.
import { Vector3 } from 'three'
import { storage } from './storage.js'

const STORE_KEY = 'photoChallenges'

export const PHOTO_SPOTS = [
  { id: 'west', name: 'بام‌های غرب', x: -193, y: 98, z: 109, maxDist: 1450, points: 350 },
  { id: 'heart', name: 'قلب کلان‌شهر', x: 463, y: 78, z: 132, maxDist: 1450, points: 350 },
  { id: 'midtown', name: 'بلوار مرتفع', x: 299, y: 98, z: 405, maxDist: 900, points: 300 },
  { id: 'damavand', name: 'قله دماوند', x: 420, y: 520, z: -2820, maxDist: 4200, points: 450 },
  { id: 'summit', name: 'برج قله تارتن', x: 94, y: 460, z: 294, maxDist: 700, points: 250 },
  { id: 'bridge', name: 'پل معلق بزرگ', x: 188, y: 42, z: -412, maxDist: 980, points: 300 },
]

export function playShutterSound(audio, out) {
  if (!audio || !out) return
  const now = audio.currentTime
  const bufLen = Math.floor(audio.sampleRate * 0.08)
  const buf = audio.createBuffer(1, bufLen, audio.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.16))
  const src = audio.createBufferSource()
  src.buffer = buf
  const hp = audio.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 1800
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.28, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
  src.connect(hp)
  hp.connect(gain)
  gain.connect(out)
  src.start(now)
}

function loadCaptured() {
  const saved = storage.get(STORE_KEY)
  return Array.isArray(saved) ? saved : []
}

function saveCaptured(list) {
  storage.set(STORE_KEY, list)
}

const fa = n => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export function createPhotoChallenges({ onCapture } = {}) {
  const captured = new Set(loadCaptured())
  const tmp = new Vector3()
  let active = false
  let hudEl = null
  let badgeEl = null
  let btnEl = null
  let reticleEl = null
  let pillsEl = null
  let currentSpot = null

  function detect(camera) {
    if (!camera) return null
    camera.updateMatrixWorld?.()
    let best = null
    let bestScore = Infinity
    for (const spot of PHOTO_SPOTS) {
      const dist = Math.hypot(camera.position.x - spot.x, camera.position.y - spot.y, camera.position.z - spot.z)
      if (dist > spot.maxDist || dist < 14) continue
      tmp.set(spot.x, spot.y, spot.z).project(camera)
      if (tmp.z < -1 || tmp.z > 1) continue
      const off = Math.hypot(tmp.x, tmp.y)
      if (off < 0.72 && off < bestScore) {
        bestScore = off
        best = { ...spot, dist: Math.round(dist), centered: off < 0.34, done: captured.has(spot.id) }
      }
    }
    return best
  }

  function flashScreen() {
    const f = document.createElement('div')
    Object.assign(f.style, {
      position: 'fixed',
      inset: '0',
      background: '#fff',
      opacity: '0.78',
      pointerEvents: 'none',
      zIndex: '90',
      transition: 'opacity 320ms ease-out',
    })
    document.body.append(f)
    requestAnimationFrame(() => { f.style.opacity = '0' })
    setTimeout(() => f.remove(), 360)
  }

  function paintPills() {
    if (!pillsEl) return
    pillsEl.innerHTML = ''
    for (const s of PHOTO_SPOTS) {
      const done = captured.has(s.id)
      const activeSpot = currentSpot?.id === s.id
      const chip = document.createElement('span')
      chip.textContent = `${done ? '✓ ' : ''}${s.name}`
      Object.assign(chip.style, {
        padding: '3px 9px',
        borderRadius: '999px',
        fontSize: '10.5px',
        fontWeight: done || activeSpot ? '800' : '600',
        background: done
          ? 'rgba(70, 224, 212, 0.22)'
          : activeSpot ? 'rgba(255, 209, 102, 0.24)' : 'rgba(6, 12, 20, 0.62)',
        border: `1px solid ${done ? 'rgba(70, 224, 212, 0.68)' : activeSpot ? 'rgba(255, 209, 102, 0.72)' : 'rgba(255,255,255,0.18)'}`,
        color: done ? '#b8fff8' : activeSpot ? '#ffe59c' : 'rgba(245,241,230,0.72)',
        backdropFilter: 'blur(6px)',
        whiteSpace: 'nowrap',
      })
      pillsEl.append(chip)
    }
  }

  function takeShot(camera) {
    const spot = currentSpot || detect(camera)
    flashScreen()
    if (!spot) {
      onCapture?.(null, false)
      if (badgeEl) badgeEl.textContent = '📸 عکس آزاد ثبت شد!'
      return
    }
    const isNew = !captured.has(spot.id)
    if (isNew) {
      captured.add(spot.id)
      saveCaptured([...captured])
      const prevPts = Number(storage.get('photoPoints') || 0)
      storage.set('photoPoints', prevPts + spot.points)
    }
    onCapture?.(spot, isNew)
    paintPills()
    if (badgeEl) {
      badgeEl.textContent = isNew
        ? `✓ ثبت شد: ${spot.name} · +${fa(spot.points)} امتیاز (${fa(captured.size)}/${fa(PHOTO_SPOTS.length)})`
        : `✓ ${spot.name} قبلاً ثبت شده (${fa(captured.size)}/${fa(PHOTO_SPOTS.length)})`
    }
  }

  function enter(getCamera, onExit) {
    active = true
    hudEl?.remove()
    hudEl = document.createElement('div')
    hudEl.id = 'tartan-photo-hud'
    hudEl.dir = 'rtl'
    Object.assign(hudEl.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '62',
      fontFamily: "'Vazirmatn', sans-serif",
    })

    // Subtle camera viewfinder corner ticks
    const frame = document.createElement('div')
    Object.assign(frame.style, {
      position: 'absolute',
      inset: '8%',
      border: '1px solid rgba(255,255,255,0.2)',
      borderRadius: '14px',
      boxShadow: 'inset 0 0 0 1px rgba(70,224,212,0.08)',
    })
    hudEl.append(frame)

    badgeEl = document.createElement('div')
    Object.assign(badgeEl.style, {
      position: 'absolute',
      top: 'max(14px, env(safe-area-inset-top))',
      left: '50%',
      transform: 'translateX(-50%)',
      padding: '7px 14px',
      borderRadius: '999px',
      background: 'rgba(6, 12, 20, 0.78)',
      border: '1px solid rgba(255, 209, 102, 0.48)',
      color: '#f5f1e6',
      fontSize: '12px',
      fontWeight: '700',
      backdropFilter: 'blur(10px)',
      whiteSpace: 'nowrap',
      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    })
    badgeEl.textContent = `چالش عکاسی (${fa(captured.size)}/${fa(PHOTO_SPOTS.length)}) · دوربین را به سمت نمادهای شهر بگیرید`
    hudEl.append(badgeEl)

    // Center viewfinder reticle (locks glowing cyan when a landmark is centered)
    reticleEl = document.createElement('div')
    Object.assign(reticleEl.style, {
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: '44px',
      height: '44px',
      transform: 'translate(-50%, -50%)',
      borderRadius: '50%',
      border: '1.5px solid rgba(255,255,255,0.42)',
      boxShadow: '0 0 0 1px rgba(6,12,20,0.45)',
      transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
    })
    const dot = document.createElement('div')
    Object.assign(dot.style, {
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: '5px',
      height: '5px',
      transform: 'translate(-50%, -50%)',
      borderRadius: '50%',
      background: 'rgba(255,255,255,0.75)',
    })
    reticleEl.append(dot)
    hudEl.append(reticleEl)

    // Compact 6-landmark checklist strip above the shutter button
    pillsEl = document.createElement('div')
    Object.assign(pillsEl.style, {
      position: 'absolute',
      bottom: 'calc(max(18px, env(safe-area-inset-bottom)) + 54px)',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '5px',
      maxWidth: '92vw',
    })
    paintPills()
    hudEl.append(pillsEl)

    const bar = document.createElement('div')
    Object.assign(bar.style, {
      position: 'absolute',
      bottom: 'max(18px, env(safe-area-inset-bottom))',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      pointerEvents: 'auto',
    })
    btnEl = document.createElement('button')
    btnEl.type = 'button'
    btnEl.textContent = '📸 ثبت عکس'
    Object.assign(btnEl.style, {
      padding: '9px 18px',
      borderRadius: '999px',
      border: '1px solid rgba(255, 209, 102, 0.65)',
      background: 'linear-gradient(180deg, #ffd875, #eea12f)',
      color: '#1b1106',
      fontFamily: "'Vazirmatn', sans-serif",
      fontSize: '13px',
      fontWeight: '900',
      cursor: 'pointer',
      boxShadow: '0 10px 24px rgba(0,0,0,0.42)',
    })
    btnEl.addEventListener('click', () => takeShot(getCamera?.()))

    const exitBtn = document.createElement('button')
    exitBtn.type = 'button'
    exitBtn.textContent = 'خروج از عکاسی'
    Object.assign(exitBtn.style, {
      padding: '9px 14px',
      borderRadius: '999px',
      border: '1px solid rgba(255,255,255,0.28)',
      background: 'rgba(6, 12, 20, 0.78)',
      color: '#f5f1e6',
      fontFamily: "'Vazirmatn', sans-serif",
      fontSize: '12px',
      fontWeight: '700',
      cursor: 'pointer',
      backdropFilter: 'blur(8px)',
    })
    exitBtn.addEventListener('click', () => onExit?.())
    bar.append(btnEl, exitBtn)
    hudEl.append(bar)
    document.body.append(hudEl)
  }

  function update(camera) {
    if (!active || !badgeEl) return
    const prevId = currentSpot?.id || ''
    currentSpot = detect(camera)
    if ((currentSpot?.id || '') !== prevId) paintPills()
    if (reticleEl) {
      const locked = Boolean(currentSpot?.centered)
      reticleEl.style.borderColor = locked
        ? 'rgba(70,224,212,0.95)'
        : currentSpot ? 'rgba(255,209,102,0.82)' : 'rgba(255,255,255,0.38)'
      reticleEl.style.transform = `translate(-50%, -50%) scale(${locked ? 0.82 : 1})`
      reticleEl.style.boxShadow = locked
        ? '0 0 18px rgba(70,224,212,0.55), inset 0 0 10px rgba(70,224,212,0.22)'
        : '0 0 0 1px rgba(6,12,20,0.45)'
    }
    if (currentSpot) {
      const mark = currentSpot.done ? '✓' : '◎'
      const bonus = currentSpot.done ? 'ثبت‌شده' : `+${fa(currentSpot.points)} امتیاز`
      badgeEl.textContent = `${mark} کادر: ${currentSpot.name} (${fa(currentSpot.dist)} م) · ${bonus}`
      badgeEl.style.borderColor = currentSpot.centered ? 'rgba(70,224,212,0.85)' : 'rgba(255,209,102,0.52)'
    } else {
      badgeEl.textContent = `چالش عکاسی (${fa(captured.size)}/${fa(PHOTO_SPOTS.length)}) · بام‌های غرب، مرکز، پل یا دماوند را بیابید`
      badgeEl.style.borderColor = 'rgba(255,255,255,0.28)'
    }
  }

  function exit() {
    active = false
    currentSpot = null
    hudEl?.remove()
    hudEl = badgeEl = btnEl = reticleEl = pillsEl = null
  }

  return {
    enter,
    update,
    exit,
    takeShot,
    get capturedCount() { return captured.size },
    get totalCount() { return PHOTO_SPOTS.length },
  }
}
