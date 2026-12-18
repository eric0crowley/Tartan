// Persistent client-only storage for «تارتن: طلوعی جدید».
// Safe try/catch wrapper for private browsing / sandboxed iframes.
const KEY = 'tartan_new_dawn_v1'

const DEFAULTS = {
  suit: 0,
  bestCombo: 0,
  bestTrickPoints: 0,
  totalSwings: 0,
  totalAirTime: 0,
  maxSpeedKmh: 0,
  controlMode: 'auto', // 'auto' | 'touch' | 'keys'
  hudLayout: null,
  playerName: 'تارتن',
  runs: [], // local top-10 race runs: { time, date, suit }
}

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw)
    return { ...DEFAULTS, ...parsed, runs: Array.isArray(parsed?.runs) ? parsed.runs.slice(0, 10) : [] }
  } catch {
    return { ...DEFAULTS }
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch { /* ignore quota/privacy errors */ }
}

let cache = read()

export const storage = {
  get(key) {
    return cache[key]
  },
  set(key, value) {
    cache = { ...cache, [key]: value }
    write(cache)
    return value
  },
  recordCombo(points, tricks) {
    let changed = false
    if (points > (cache.bestTrickPoints || 0)) {
      cache.bestTrickPoints = Math.round(points)
      changed = true
    }
    if (tricks > (cache.bestCombo || 0)) {
      cache.bestCombo = Math.round(tricks)
      changed = true
    }
    if (changed) write(cache)
    return { bestPoints: cache.bestTrickPoints, bestCombo: cache.bestCombo }
  },
  recordStats({ swings = 0, airTime = 0, speedKmh = 0 }) {
    cache.totalSwings = (cache.totalSwings || 0) + swings
    cache.totalAirTime = Math.round(((cache.totalAirTime || 0) + airTime) * 10) / 10
    if (speedKmh > (cache.maxSpeedKmh || 0)) cache.maxSpeedKmh = Math.round(speedKmh)
    write(cache)
  },
  recordRun(timeSeconds) {
    const runs = [...(cache.runs || []), { time: Number(timeSeconds.toFixed(2)), date: Date.now(), suit: cache.suit }]
      .sort((a, b) => a.time - b.time)
      .slice(0, 10)
    cache.runs = runs
    write(cache)
    return runs
  },
  bestRun() {
    return cache.runs?.[0]?.time ?? null
  },
}
