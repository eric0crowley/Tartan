// Ultra-lightweight 2D Canvas Spider-Verse VFX overlay for «تارتن: طلوعی جدید»:
// - Dynamic radial speed-lines above 85 km/h & intense burst flare during Web Boost
// - Expanding turquoise/gold shockwaves on Boost, Checkpoint Pass & Hero Landing
// - Soft floating sunlit dawn/night motes matching the active hero suit accent
export function createFX() {
  const canvas = document.createElement('canvas')
  canvas.id = 'tartan-fx'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)
  const ctx = canvas.getContext('2d', { alpha: true })
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  let w = 1, h = 1, dpr = 1, cleared = true
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    w = Math.max(1, window.innerWidth)
    h = Math.max(1, window.innerHeight)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()
  addEventListener('resize', resize)

  // Persistent ambient motes (cheap & atmospheric)
  const motes = Array.from({ length: 18 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.0 + Math.random() * 2.2,
    vy: 0.012 + Math.random() * 0.025,
    vx: -0.01 + Math.random() * 0.02,
    p: Math.random() * Math.PI * 2,
  }))

  // Radial speed-line definitions
  const lines = Array.from({ length: 28 }, (_, i) => ({
    a: (i / 28) * Math.PI * 2 + Math.random() * 0.14,
    phase: Math.random(),
    len: 0.16 + Math.random() * 0.22,
    width: 0.8 + Math.random() * 1.9,
  }))

  const waves = [] // { r, maxR, alpha, color, width }
  let burstFlash = 0
  let damageFlash = 0
  let parryFlash = 0
  let shake = 0

  function shockwave(color = '#46e0d4', strength = 1) {
    if (calm.matches) return
    waves.push({
      r: 16,
      maxR: Math.max(w, h) * (0.42 + strength * 0.25),
      alpha: 0.68 * Math.min(1, strength),
      color,
      width: 2.5 + strength * 3.5,
    })
  }

  function boostPulse(color = '#46e0d4') {
    burstFlash = 0.88
    shake = 1.0
    shockwave(color, 1.15)
  }

  function damagePulse() {
    damageFlash = 1.0
    shake = Math.max(shake, 0.9)
    shockwave('#ff4757', 0.85)
  }

  function killFlash() {
    burstFlash = Math.max(burstFlash, 0.62)
    shake = Math.max(shake, 0.8)
    shockwave('#ffd166', 1.1)
    shockwave('#46e0d4', 0.72)
  }

  function landingPulse(intensity = 0.6) {
    shockwave('#ffd166', Math.max(0.35, intensity * 0.9))
    shake = Math.max(shake, intensity * 0.45)
  }

  function parryPulse() {
    parryFlash = 1.0
    burstFlash = Math.max(burstFlash, 0.72)
    shake = Math.max(shake, 0.68)
    shockwave('#ffd166', 1.25)
    shockwave('#46e0d4', 0.88)
  }

  let frame = 0
  function draw(dt, { speedKmh = 0, boost = 0, bulletTime = 0, night = 0, accent = '#46e0d4', hide = false } = {}) {
    frame++
    if (hide) {
      if (!cleared) ctx.clearRect(0, 0, w, h)
      cleared = true
      waves.length = 0
      burstFlash = damageFlash = parryFlash = shake = 0
      return 0
    }
    const reduce = calm.matches
    cleared = false
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = 1

    const cx = w * 0.5, cy = h * 0.5
    const maxR = Math.hypot(cx, cy)

    // 1. Subtle drifting dawn/night dust motes
    const moteAlpha = night > 0.5 ? 0.34 : 0.26
    ctx.fillStyle = night > 0.5 ? accent : '#ffe8b8'
    if (!reduce) for (const m of motes) {
      m.y -= m.vy * dt * (1 + speedKmh * 0.015)
      m.x += m.vx * dt + Math.sin(frame * 0.02 + m.p) * 0.0005
      if (m.y < -0.05) { m.y = 1.05; m.x = Math.random() }
      if (m.x < -0.05) m.x = 1.05
      if (m.x > 1.05) m.x = -0.05
      ctx.globalAlpha = moteAlpha * (0.5 + 0.5 * Math.sin(frame * 0.05 + m.p))
      ctx.beginPath()
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2)
      ctx.fill()
    }

    // 2. Dynamic Spider-Verse radial speed lines above 85 km/h or during Web Boost
    const speedFactor = Math.max(0, (speedKmh - 85) / 75)
    const intensity = reduce ? 0 : Math.min(1, speedFactor * 0.65 + boost * 0.95 + burstFlash * 0.7)
    if (intensity > 0.04) {
      ctx.save()
      ctx.strokeStyle = boost > 0.1 || burstFlash > 0.1 ? accent : '#fff4d8'
      ctx.lineCap = 'round'
      for (const ln of lines) {
        const pulse = (ln.phase + frame * (0.045 + intensity * 0.05)) % 1
        const inner = maxR * (0.46 + (1 - pulse) * 0.22 - intensity * 0.12)
        const outer = inner + maxR * ln.len * (0.7 + intensity * 0.5)
        ctx.globalAlpha = intensity * (0.28 + pulse * 0.42) * (ln.width > 1.6 ? 1 : 0.6)
        ctx.lineWidth = ln.width * (0.7 + intensity * 0.7)
        const cos = Math.cos(ln.a), sin = Math.sin(ln.a)
        ctx.beginPath()
        ctx.moveTo(cx + cos * inner, cy + sin * inner)
        ctx.lineTo(cx + cos * outer, cy + sin * outer)
        ctx.stroke()
      }
      ctx.restore()
    }

    // 3. Expanding energy shockwaves
    if (reduce) waves.length = 0
    for (let i = waves.length - 1; i >= 0; i--) {
      const wv = waves[i]
      wv.r += (wv.maxR - wv.r) * Math.min(1, dt * 8.5) + dt * (wv.drift ?? 220)
      wv.alpha -= dt * (wv.fade ?? 1.45)
      if (wv.alpha <= 0.01) { waves.splice(i, 1); continue }
      ctx.save()
      ctx.strokeStyle = wv.color
      ctx.globalAlpha = wv.alpha
      ctx.lineWidth = wv.width
      ctx.beginPath()
      ctx.arc(cx, cy, wv.r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // 4. Subtle edge glow flash on boost / kill
    if (burstFlash > 0.01) {
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.35, cx, cy, maxR)
      grad.addColorStop(0, 'rgba(0,0,0,0)')
      grad.addColorStop(1, accent)
      ctx.save()
      ctx.globalAlpha = burstFlash * (reduce ? 0.08 : 0.22)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
      burstFlash = Math.max(0, burstFlash - dt * 2.8)
    }

    // 5. Crisp crimson damage vignette when struck
    if (damageFlash > 0.01) {
      const dgrad = ctx.createRadialGradient(cx, cy, maxR * 0.28, cx, cy, maxR)
      dgrad.addColorStop(0, 'rgba(255,40,60,0)')
      dgrad.addColorStop(1, 'rgba(255,48,68,0.88)')
      ctx.save()
      ctx.globalAlpha = damageFlash * (reduce ? 0.22 : 0.50)
      ctx.fillStyle = dgrad
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
      damageFlash = Math.max(0, damageFlash - dt * 2.35)
    }

    // 6. Cinematic Max Payne bullet-time cool-cyan vignette + subtle letterbox edge bars
    if (bulletTime > 0.01) {
      const bt = Math.min(1, bulletTime)
      const bgrad = ctx.createRadialGradient(cx, cy, maxR * 0.26, cx, cy, maxR)
      bgrad.addColorStop(0, 'rgba(70,224,212,0)')
      bgrad.addColorStop(1, 'rgba(24,180,196,0.58)')
      ctx.save()
      ctx.globalAlpha = bt * 0.62
      ctx.fillStyle = bgrad
      ctx.fillRect(0, 0, w, h)
      const barH = reduce ? 0 : Math.round(h * 0.050 * bt)
      ctx.fillStyle = 'rgba(4,8,16,0.68)'
      ctx.fillRect(0, 0, w, barH)
      ctx.fillRect(0, h - barH, w, barH)
      ctx.restore()
    }

    // 7. Golden Spider-Sense perfect parry flare
    if (parryFlash > 0.01) {
      const pgrad = ctx.createRadialGradient(cx, cy, maxR * 0.15, cx, cy, maxR)
      pgrad.addColorStop(0, 'rgba(255,244,180,0.45)')
      pgrad.addColorStop(0.5, 'rgba(255,209,102,0.18)')
      pgrad.addColorStop(1, 'rgba(70,224,212,0.42)')
      ctx.save()
      ctx.globalAlpha = parryFlash * (reduce ? 0.24 : 0.62)
      ctx.fillStyle = pgrad
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
      parryFlash = Math.max(0, parryFlash - dt * 3.1)
    }

    ctx.globalAlpha = 1
    const s = shake
    shake = Math.max(0, shake - dt * 4.5)
    return s
  }

  return {
    draw,
    shockwave,
    boostPulse,
    landingPulse,
    damagePulse,
    killFlash,
    parryPulse,
    dispose() {
      removeEventListener('resize', resize)
      canvas.remove()
    },
  }
}
