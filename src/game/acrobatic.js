// Upgraded mobile-first HUD for speed (km/h), aerial flow, combo scoring,
// and rechargeable «جهش تارتن» (Web Boost) energy button with SVG progress ring.
import { storage } from './storage.js'

const faDigits = n => Math.round(n).toLocaleString('fa-IR')

export function acrobatic(game, { onTrick, onLanding, onRelease, onBoost, onStats } = {}) {
  // Top-right frosted speed & record pill (tucked safely below notch/safe-area)
  const hud = document.createElement('div')
  hud.id = 'tartan-hud'
  hud.dir = 'rtl'
  hud.innerHTML = `
    <div class="tartan-speed" aria-label="سرعت">
      <b class="spd-val">۰</b>
      <small>ک‌م/س</small>
      <em class="alt-val" aria-label="ارتفاع">۰م</em>
    </div>
    <div class="tartan-best" aria-label="بهترین رکورد کمبو">
      <span>بهترین</span>
      <b class="best-val">${faDigits(storage.get('bestTrickPoints') || 0)}</b>
    </div>
  `
  document.body.append(hud)
  const spdVal = hud.querySelector('.spd-val')
  const altVal = hud.querySelector('.alt-val')
  const bestVal = hud.querySelector('.best-val')

  // Aerial combo banner (clean, upper-center clear of hero silhouette & thumb zones!)
  const combo = document.createElement('div')
  combo.id = 'tartan-combo'
  combo.dir = 'rtl'
  combo.setAttribute('role', 'status')
  combo.setAttribute('aria-live', 'polite')
  combo.innerHTML = `<div class="combo-head"><b></b><em></em></div><small></small><i class="combo-bar"></i>`
  document.body.append(combo)
  const titleEl = combo.querySelector('b')
  const multEl = combo.querySelector('em')
  const detailEl = combo.querySelector('small')
  const barEl = combo.querySelector('.combo-bar')

  // Tactile «جهش تارتن» (Web Boost) floating button with live radial SVG energy ring
  const CIRC = 2 * Math.PI * 26 // 163.36
  const boostBtn = document.createElement('button')
  boostBtn.id = 'tartan-boost'
  boostBtn.type = 'button'
  boostBtn.setAttribute('aria-label', 'جهش تارتن')
  boostBtn.innerHTML = `
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <circle class="bg" cx="30" cy="30" r="26" />
      <circle class="ring" cx="30" cy="30" r="26" stroke-dasharray="${CIRC}" stroke-dashoffset="0" />
    </svg>
    <span class="ico">⚡</span>
    <em>جهش</em>
  `
  document.body.append(boostBtn)
  const ringEl = boostBtn.querySelector('.ring')

  let energy = 1.0 // 0..1
  let airborne = false
  let airTime = 0
  let points = 0
  let tricks = 0
  let flowStep = 0
  let lastDive = false
  let lastLeft = false
  let lastRight = false
  let wasAnchored = false
  let hideAt = 0
  let lastSpeedText = ''
  let lastAltText = ''
  let lastBest = storage.get('bestTrickPoints') || 0
  let statAccTime = 0
  let swingCount = 0
  let maxSpd = 0
  let lastKmh = 0
  let hudTick = 0
  let photoHidden = false
  let menuHidden = true
  let boostCooldown = 0

  function applyVisibility() {
    const hidden = !!game.state.paused || photoHidden || menuHidden
    hud.classList.toggle('hidden', hidden)
    boostBtn.classList.toggle('hidden', hidden)
    if (hidden) combo.classList.remove('show')
  }
  applyVisibility()

  function triggerBoost() {
    if (game.state.paused || photoHidden || menuHidden || energy < 0.38 || boostCooldown > 0) return false
    energy = Math.max(0, energy - 0.5)
    boostCooldown = 0.45
    const boostKmh = game.boost(20)
    if (boostKmh > maxSpd) maxSpd = Math.round(boostKmh)
    boostBtn.classList.remove('pulse')
    void boostBtn.offsetWidth
    boostBtn.classList.add('pulse')
    award('جهش تارتن!', 160, true)
    onBoost?.(boostKmh)
    return true
  }

  boostBtn.addEventListener('pointerdown', e => {
    e.preventDefault()
    e.stopPropagation()
    triggerBoost()
  })

  // Keyboard shortcut: KeyB or KeyZ triggers boost cleanly
  const onKey = e => {
    if ((e.code === 'KeyB' || e.code === 'KeyZ') && !e.repeat) triggerBoost()
  }
  addEventListener('keydown', onKey)

  function award(name, amount, silent = false) {
    points += amount
    tricks++
    energy = Math.min(1, energy + 0.14)
    titleEl.textContent = name
    multEl.textContent = `×${faDigits(tricks)}`
    detailEl.textContent = `+${faDigits(points)} امتیاز`
    combo.classList.remove('pop')
    void combo.offsetWidth
    combo.classList.add('show', 'pop')
    hideAt = performance.now() + 1750
    barEl.style.transition = 'none'
    barEl.style.transform = 'scaleX(1)'
    requestAnimationFrame(() => {
      barEl.style.transition = 'transform 1.7s linear'
      barEl.style.transform = 'scaleX(0)'
    })
    if (points > lastBest) {
      const rec = storage.recordCombo(points, tricks)
      lastBest = rec.bestPoints
      bestVal.textContent = faDigits(lastBest)
    }
    onStats?.({ swings: swingCount, comboPoints: points, maxSpeed: maxSpd, airTime: statAccTime })
    if (!silent) onTrick?.(tricks)
  }

  function step(input) {
    const a = game.motor.action
    const mode = a.mode
    const vel = a.velocity
    const speedMs = vel ? Math.hypot(vel.x || 0, vel.y || 0, vel.z || 0) : (a.speed || 0)
    const kmh = Math.min(280, Math.round(speedMs * 3.6))
    lastKmh = kmh
    if (kmh > maxSpd) maxSpd = kmh

    // Passive energy recharge (faster when flying fast!)
    energy = Math.min(1, energy + (1 / 60) * (0.14 + Math.min(0.24, kmh / 650)))
    if (boostCooldown > 0) boostCooldown = Math.max(0, boostCooldown - 1 / 60)

    hudTick++
    if (hudTick % 3 === 0) {
      const sText = faDigits(kmh)
      if (sText !== lastSpeedText) {
        lastSpeedText = sText
        spdVal.textContent = sText
        hud.classList.toggle('fast', kmh >= 95)
      }
      // Show elevation above street level (-19.2 m) cleanly
      const alt = Math.max(0, Math.round((game.motor.position?.y ?? 0) + 19.2))
      const aText = `${faDigits(alt)}م`
      if (aText !== lastAltText) {
        lastAltText = aText
        altVal.textContent = aText
      }
      ringEl.style.strokeDashoffset = String(CIRC * (1 - energy))
      boostBtn.classList.toggle('ready', energy >= 0.38)
    }

    const anchored = !!a.anchor
    const inAir = anchored || mode === 'air' || mode === 'swing' || mode === 'jump' || mode === 'wall' || mode === 'climb'
    if (inAir) {
      if (!airborne) {
        airTime = 0
        points = 0
        tricks = 0
        flowStep = 0
      }
      airborne = true
      airTime += 1 / 60
      statAccTime += 1 / 60

      if (input.dive && !lastDive) {
        energy = Math.min(1, energy + 0.16)
        award('شیرجهٔ طوفانی', 120)
      }
      // Award swing tricks ONLY when a web strand genuinely latches onto an anchor!
      if (anchored && !wasAnchored) {
        swingCount++
        energy = Math.min(1, energy + (lastDive ? 0.25 : 0.14))
        award(lastDive ? 'تاب طلایی!' : 'تارافکنی', lastDive ? 200 : 100)
      }
      // Award release boost ONLY after releasing a real attached web at flight speed!
      if (!anchored && wasAnchored && airTime > 0.25 && speedMs > 12) {
        award('رهاسازی پرشتاب', 140)
        onRelease?.(speedMs)
      }
      if ((a.cornerLeft && !lastLeft) || (a.cornerRight && !lastRight)) {
        award('چرخـش آکـروباتـیک', 220)
      }
      const flow = Math.max(0, a.flow || 0)
      const level = flow >= 0.84 ? 3 : flow >= 0.58 ? 2 : flow >= 0.30 ? 1 : 0
      if (level > flowStep) {
        flowStep = level
        award(['', 'ریتم روان', 'جریان اوج', 'سرعتِ طلوع!'][level], 110 + level * 45)
      }
      lastDive = !!input.dive
      lastLeft = !!a.cornerLeft
      lastRight = !!a.cornerRight
      wasAnchored = anchored
    } else {
      if (airborne && airTime > 0.55 && points > 0) {
        const bonus = Math.min(320, Math.round(airTime * 35))
        award('فرود قهرمانانه', bonus, true)
        onLanding?.(Math.min(1, airTime / 4))
        storage.recordStats({ swings: swingCount, airTime: statAccTime, speedKmh: maxSpd })
        onStats?.({ swings: swingCount, comboPoints: points, maxSpeed: maxSpd, airTime: statAccTime })
        swingCount = 0
        statAccTime = 0
      }
      airborne = false
      airTime = 0
      lastDive = false
      lastLeft = false
      lastRight = false
      wasAnchored = false
      if (performance.now() > hideAt) combo.classList.remove('show')
    }

    applyVisibility()
  }

  return {
    step,
    triggerBoost,
    refill(amount = 0.35) { energy = Math.min(1, energy + amount) },
    syncBest() {
      lastBest = Number(storage.get('bestTrickPoints') || 0)
      bestVal.textContent = faDigits(lastBest)
    },
    setHidden(on) {
      menuHidden = !!on
      applyVisibility()
    },
    setPhotoMode(on) {
      photoHidden = !!on
      applyVisibility()
    },
    get speedKmh() { return lastKmh },
    get energy() { return energy },
    dispose() {
      removeEventListener('keydown', onKey)
      hud.remove()
      combo.remove()
      boostBtn.remove()
    },
  }
}
