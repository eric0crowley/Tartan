// Layered procedural Web Audio SFX for «تارتن: طلوعی جدید»:
// - Pressurized web-shooter THWIP snap + harmonic whip + stereo pan
// - Air-release WHOOSH
// - Persian-scale combo chime (scales up in pitch with combo multiplier)
// - Ground impact / heroic landing thud

const SCALE_HZ = [293.66, 329.63, 349.23, 440.0, 493.88, 587.33, 659.25, 698.46, 880.0]

function makePanner(ctx, pan) {
  const node = ctx.createStereoPanner?.() ?? ctx.createGain()
  if (node.pan) node.pan.setValueAtTime(Math.max(-1, Math.min(1, pan || 0)), ctx.currentTime)
  return node
}

export function playThwip(ctx, output, side = 0) {
  const now = ctx.currentTime
  const pan = makePanner(ctx, side)
  pan.connect(output)

  // Tight pressurized silk burst (bandpass noise sweep)
  const len = Math.ceil(ctx.sampleRate * 0.13)
  const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 1.35)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(4800, now)
  bp.frequency.exponentialRampToValueAtTime(520, now + 0.10)
  bp.Q.value = 1.4
  const nGain = ctx.createGain()
  nGain.gain.setValueAtTime(0.0001, now)
  nGain.gain.exponentialRampToValueAtTime(0.24, now + 0.006)
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115)
  src.connect(bp).connect(nGain).connect(pan)
  src.start(now)
  src.stop(now + 0.13)

  // Sub-snap harmonic whip
  const osc = ctx.createOscillator()
  const oGain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1120, now)
  osc.frequency.exponentialRampToValueAtTime(165, now + 0.18)
  oGain.gain.setValueAtTime(0.0001, now)
  oGain.gain.exponentialRampToValueAtTime(0.095, now + 0.009)
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19)
  osc.connect(oGain).connect(pan)
  osc.start(now)
  osc.stop(now + 0.20)

  setTimeout(() => pan.disconnect(), 260)
}

export function playRelease(ctx, output, speed = 25) {
  const now = ctx.currentTime
  const len = Math.ceil(ctx.sampleRate * 0.22)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const t = i / len
    data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI)
  }
  const src = ctx.createBufferSource()
  src.buffer = buf
  const lp = ctx.createBiquadFilter()
  lp.type = 'bandpass'
  const base = Math.min(2400, 500 + speed * 28)
  lp.frequency.setValueAtTime(base, now)
  lp.frequency.exponentialRampToValueAtTime(base * 0.35, now + 0.21)
  lp.Q.value = 0.85
  const g = ctx.createGain()
  const amp = Math.min(0.14, 0.04 + speed * 0.0018)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(amp, now + 0.04)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.21)
  src.connect(lp).connect(g).connect(output)
  src.start(now)
  src.stop(now + 0.22)
}

export function playTrickChime(ctx, output, combo = 1) {
  const now = ctx.currentTime
  const freq = SCALE_HZ[(Math.max(1, combo) - 1) % SCALE_HZ.length]
  const osc = ctx.createOscillator()
  const over = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, now)
  over.type = 'triangle'
  over.frequency.setValueAtTime(freq * 1.5, now)
  const og = ctx.createGain()
  og.gain.value = 0.25
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.065, now + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
  osc.connect(g)
  over.connect(og).connect(g)
  g.connect(output)
  osc.start(now)
  over.start(now)
  osc.stop(now + 0.38)
  over.stop(now + 0.38)
}

export function playHeroLanding(ctx, output, intensity = 0.5) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(115, now)
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.18)
  const vol = Math.min(0.24, 0.09 + intensity * 0.14)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(vol, now + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.21)
  osc.connect(g).connect(output)
  osc.start(now)
  osc.stop(now + 0.22)
}

export function playBoost(ctx, output) {
  const now = ctx.currentTime
  // Rising plasma turbine sweep
  const osc = ctx.createOscillator()
  const sub = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sawtooth'
  sub.type = 'sine'
  osc.frequency.setValueAtTime(140, now)
  osc.frequency.exponentialRampToValueAtTime(860, now + 0.18)
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.36)
  sub.frequency.setValueAtTime(80, now)
  sub.frequency.exponentialRampToValueAtTime(210, now + 0.16)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(900, now)
  lp.frequency.exponentialRampToValueAtTime(3400, now + 0.16)
  lp.frequency.exponentialRampToValueAtTime(600, now + 0.36)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.16, now + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38)
  osc.connect(lp)
  sub.connect(lp)
  lp.connect(g).connect(output)
  osc.start(now); sub.start(now)
  osc.stop(now + 0.4); sub.stop(now + 0.4)

  // Air shock transient
  playRelease(ctx, output, 48)
}

export function playAchievement(ctx, output) {
  const now = ctx.currentTime
  // Uplifting Persian-flavored golden triad arpeggio
  const notes = [587.33, 698.46, 880.0, 1174.66]
  notes.forEach((hz, i) => {
    const t = now + i * 0.075
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(hz, t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48)
    osc.connect(g).connect(output)
    osc.start(t)
    osc.stop(t + 0.5)
  })
}

export function playWarp(ctx, output) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(480, now)
  osc.frequency.exponentialRampToValueAtTime(120, now + 0.25)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.12, now + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
  osc.connect(g).connect(output)
  osc.start(now)
  osc.stop(now + 0.3)
}

export function playStrikeWhoosh(ctx, output, heavy = false) {
  const now = ctx.currentTime
  const len = heavy ? 0.26 : 0.14
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = heavy ? 1.4 : 2.1
  bp.frequency.setValueAtTime(heavy ? 520 : 1200, now)
  bp.frequency.exponentialRampToValueAtTime(heavy ? 130 : 340, now + len)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(heavy ? 0.22 : 0.13, now + 0.018)
  g.gain.exponentialRampToValueAtTime(0.0001, now + len)
  src.connect(bp).connect(g).connect(output)
  src.start(now)
  src.stop(now + len + 0.02)
  if (heavy) {
    const sub = ctx.createOscillator()
    const sg = ctx.createGain()
    sub.type = 'triangle'
    sub.frequency.setValueAtTime(140, now)
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.24)
    sg.gain.setValueAtTime(0.0001, now)
    sg.gain.exponentialRampToValueAtTime(0.24, now + 0.01)
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)
    sub.connect(sg).connect(output)
    sub.start(now); sub.stop(now + 0.28)
  }
}

export function playHitImpact(ctx, output, heavy = false, ko = false) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = heavy ? 'sawtooth' : 'triangle'
  osc.frequency.setValueAtTime(heavy ? 165 : 220, now)
  osc.frequency.exponentialRampToValueAtTime(heavy ? 32 : 52, now + (heavy ? 0.22 : 0.11))
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(heavy ? 900 : 1200, now)
  lp.frequency.exponentialRampToValueAtTime(120, now + 0.22)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(heavy ? 0.28 : 0.19, now + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.25 : 0.13))
  osc.connect(lp).connect(g).connect(output)
  osc.start(now); osc.stop(now + 0.26)
  if (ko) {
    // Crisp rewarding KO chime over the bass boom
    const c = ctx.createOscillator()
    const cg = ctx.createGain()
    c.type = 'sine'
    c.frequency.setValueAtTime(523.25, now + 0.02)
    c.frequency.exponentialRampToValueAtTime(783.99, now + 0.26)
    cg.gain.setValueAtTime(0.0001, now + 0.02)
    cg.gain.exponentialRampToValueAtTime(0.14, now + 0.04)
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    c.connect(cg).connect(output)
    c.start(now + 0.02); c.stop(now + 0.36)
  }
}

export function playGuardClang(ctx, output) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(640, now)
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.10)
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 3
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.11, now + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
  osc.connect(bp).connect(g).connect(output)
  osc.start(now); osc.stop(now + 0.13)
}

export function playBulletTimeDive(ctx, output) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(240, now)
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.65)
  g.gain.setValueAtTime(0.0001, now)
  g.gain.exponentialRampToValueAtTime(0.26, now + 0.03)
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72)
  osc.connect(g).connect(output)
  osc.start(now); osc.stop(now + 0.75)
}

// Distinct pitch contours: descending warning, rising perfect counter.
export function playSparringCue(ctx, output, perfect = false) {
  const tones = perfect ? [740, 1110, 1480] : [820, 580]
  for (const [i, hz] of tones.entries()) {
    const at = ctx.currentTime + i * (perfect ? 0.046 : 0.078)
    const sound = ctx.createOscillator(), gain = ctx.createGain()
    sound.type = 'triangle'
    sound.frequency.setValueAtTime(hz, at)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(perfect ? 0.102 : 0.070, at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.155)
    sound.connect(gain).connect(output)
    sound.start(at); sound.stop(at + 0.17)
  }
}
