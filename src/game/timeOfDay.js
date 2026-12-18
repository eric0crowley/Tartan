// Natural 24-hour day/night solar cycle for «تارتن: طلوعی جدید».
// Drives sun direction (always GLES3-safe & shadow-safe), sky dusk factor, canyon ambient night,
// and live Persian clock formatting across both the Dying Light live menu and active gameplay.
import { storage } from './storage.js'

export const TIME_MODES = ['auto', 'dawn', 'day', 'sunset', 'night']

export const TIME_MODE_LABELS = {
  auto: 'چرخه ۲۴ ساعته',
  dawn: 'طلوع',
  day: 'روز',
  sunset: 'غروب طلایی',
  night: 'شب نئونی',
}

export const TIME_PRESETS = {
  dawn: 6.25,
  day: 13.0,
  sunset: 17.65,
  night: 22.5,
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const toFa = s => String(s).replace(/[0-9]/g, ch => FA_DIGITS[Number(ch)])

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)))
  return t * t * (3 - 2 * t)
}

export function normalizeHours(h) {
  const v = Number(h)
  if (!Number.isFinite(v)) return TIME_PRESETS.sunset
  return ((v % 24) + 24) % 24
}

export function formatClock(hours) {
  const totalMins = Math.floor(normalizeHours(hours) * 60) % 1440
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0')
  const mm = String(totalMins % 60).padStart(2, '0')
  return toFa(`${hh}:${mm}`)
}

export function getPhaseLabel(hours) {
  const h = normalizeHours(hours)
  if (h < 4.5 || h >= 20.5) return 'شب'
  if (h < 7.2) return 'طلوع'
  if (h < 16.0) return 'روز'
  if (h < 18.8) return 'غروب'
  return 'شامگاه'
}

export function getPhaseIcon(hours, mode = 'auto') {
  if (mode === 'auto') return 'cycle'
  const h = normalizeHours(hours)
  if (h < 4.5 || h >= 20.0) return 'moon'
  return 'sun'
}

export function duskAtHour(hours) {
  const h = normalizeHours(hours)
  // Full starry night: 20:30 .. 04:30
  if (h >= 20.5 || h <= 4.5) return 1.0
  // Dawn transition: 04:30 -> 07:30 (night -> crisp daylight)
  if (h < 7.5) return 1.0 - smoothstep(4.5, 7.5, h)
  // Full bright day: 07:30 -> 15:45
  if (h <= 15.75) return 0.0
  // Golden sunset into twilight dusk: 15:45 -> 18:45 (warm Dying Light window!)
  if (h < 18.75) return smoothstep(15.75, 18.75, h) * 0.78
  // Twilight -> deep starry night: 18:45 -> 20:30
  return 0.78 + smoothstep(18.75, 20.5, h) * 0.22
}

export function computeSun(hours, target) {
  const h = normalizeHours(hours)
  // Daylight sun arc sweeps east (+x, -z) -> high south (x≈0, y≈0.82) -> west (-x, -z)
  // Always keep horizontal radius >= 0.42 so normalize(sun.xz) never hits zero on GLES3.
  let az, elev
  if (h >= 5.0 && h <= 19.5) {
    const p = (h - 5.0) / 14.5 // 0 = sunrise, 0.5 = noon, 1.0 = sunset
    az = (p - 0.5) * 2.15
    elev = 0.09 + Math.sin(p * Math.PI) * 0.74
  } else {
    // At night, keep a soft low horizon direction so shadows/reflections stay continuous & safe.
    const np = h > 19.5 ? (h - 19.5) / 9.5 : (h + 4.5) / 9.5
    az = 1.05 - np * 0.75
    elev = 0.14
  }
  const horiz = Math.max(0.45, Math.cos(elev))
  // Keep sun slightly forward of the city skyline (-Z) for dramatic rim light over the river!
  const sx = Math.sin(az) * horiz * 0.88 + 0.14
  const sz = -Math.max(0.42, Math.cos(az * 0.65) * horiz)
  target.set(sx, elev, sz).normalize()
  return target
}

export function createTimeOfDay() {
  const savedMode = storage.get('timeMode')
  const legacyNight = storage.get('preferNight')
  let mode = TIME_MODES.includes(savedMode) ? savedMode : (legacyNight ? 'night' : 'auto')
  const savedHours = Number(storage.get('timeHours'))
  // Default start: 17:39 golden hour (iconic Dying Light warm sunset over the city!)
  let hours = Number.isFinite(savedHours) && savedHours >= 0 && savedHours < 24
    ? savedHours
    : (legacyNight ? TIME_PRESETS.night : TIME_PRESETS.sunset)

  if (mode !== 'auto' && TIME_PRESETS[mode] !== undefined && !Number.isFinite(savedHours)) {
    hours = TIME_PRESETS[mode]
  }

  let persistTimer = 0

  function persist(force = false) {
    if (!force && persistTimer < 4) return
    persistTimer = 0
    storage.set('timeMode', mode)
    storage.set('timeHours', Number(hours.toFixed(2)))
    storage.set('preferNight', duskAtHour(hours) >= 0.7)
  }

  return {
    get hours() { return hours },
    get mode() { return mode },
    get isNight() { return duskAtHour(hours) >= 0.72 },
    get dusk() { return duskAtHour(hours) },
    get clock() { return formatClock(hours) },
    get phaseLabel() { return getPhaseLabel(hours) },
    get modeLabel() { return TIME_MODE_LABELS[mode] || TIME_MODE_LABELS.auto },
    get summary() {
      return mode === 'auto'
        ? `${formatClock(hours)} · ${getPhaseLabel(hours)} · ۲۴ ساعته`
        : `${formatClock(hours)} · ${TIME_MODE_LABELS[mode]}`
    },
    step(dt, onMenu = false) {
      if (mode !== 'auto') return
      // ~6.7 minutes real time per full 24h day in play; gentler showcase drift on menu.
      const rate = onMenu ? 0.045 : 0.06
      hours = normalizeHours(hours + Math.min(0.1, Math.max(0, dt)) * rate)
      persistTimer += dt
      persist(false)
    },
    setTime(nextHours, nextMode = mode) {
      if (TIME_MODES.includes(nextMode)) mode = nextMode
      hours = normalizeHours(nextHours)
      persist(true)
    },
    setMode(nextMode) {
      if (!TIME_MODES.includes(nextMode)) return
      mode = nextMode
      if (mode !== 'auto' && TIME_PRESETS[mode] !== undefined) {
        hours = TIME_PRESETS[mode]
      }
      persist(true)
    },
    cycleMode() {
      const idx = TIME_MODES.indexOf(mode)
      const next = TIME_MODES[(idx + 1) % TIME_MODES.length]
      this.setMode(next)
      return next
    },
    apply(u, canyonKey = 0) {
      const phase = duskAtHour(hours)
      u.dusk.value = phase
      u.night.value = phase + (1 - phase) * canyonKey
      computeSun(hours, u.sun.value)
      return phase
    },
  }
}
