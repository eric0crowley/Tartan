// Multi-slot Save / Load system (Auto-save + 3 manual slots) for «تارتن: طلوعی جدید».
// Persists player position, camera view, sky time, stats, runs & achievements cleanly in localStorage.
import { storage } from './storage.js'
import { nearestDistrict } from './landmarks.js'

const SLOTS_KEY = 'tartan_saves_v2'

export const SLOT_IDS = ['auto', 'slot1', 'slot2', 'slot3']
export const SLOT_LABELS = {
  auto: 'ذخیره خودکار',
  slot1: 'اسلات ۱',
  slot2: 'اسلات ۲',
  slot3: 'اسلات ۳',
}

let memFallback = {}

function readAll() {
  try {
    const raw = localStorage.getItem(SLOTS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return { ...memFallback }
  }
}

function writeAll(data) {
  memFallback = { ...data }
  try {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function formatSavedTime(ts) {
  if (!ts) return '—'
  try {
    const d = new Date(ts)
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    const mo = String(d.getMonth() + 1).padStart(2, '0')
    const da = String(d.getDate()).padStart(2, '0')
    const toFa = s => s.replace(/[0-9]/g, ch => '۰۱۲۳۴۵۶۷۸۹'[Number(ch)])
    return `${toFa(mo)}/${toFa(da)} · ${toFa(hh)}:${toFa(mm)}`
  } catch {
    return 'ذخیره‌شده'
  }
}

function buildSnapshot(gameState) {
  const pos = gameState.position || [94, 460, 294]
  const district = nearestDistrict(pos[0], pos[2])
  return {
    savedAt: Date.now(),
    position: pos,
    yaw: Number(gameState.yaw || 0),
    pitch: Number(gameState.pitch ?? 0.35),
    night: !!gameState.night,
    timeHours: Number.isFinite(Number(gameState.timeHours)) ? Number(gameState.timeHours) : (gameState.night ? 22.5 : 17.65),
    timeMode: typeof gameState.timeMode === 'string' ? gameState.timeMode : (gameState.night ? 'night' : 'auto'),
    summit: !!gameState.summit,
    districtId: district.id,
    districtName: district.label,
    bestTrickPoints: Number(storage.get('bestTrickPoints') || 0),
    bestCombo: Number(storage.get('bestCombo') || 0),
    maxSpeedKmh: Number(storage.get('maxSpeedKmh') || 0),
    totalSwings: Number(storage.get('totalSwings') || 0),
    totalAirTime: Number(storage.get('totalAirTime') || 0),
    totalBoosts: Number(storage.get('totalBoosts') || 0),
    achievements: Array.isArray(storage.get('achievements')) ? [...storage.get('achievements')] : [],
    districtsSeen: Array.isArray(storage.get('districtsSeen')) ? [...storage.get('districtsSeen')] : ['summit'],
    runs: Array.isArray(storage.get('runs')) ? [...storage.get('runs')].slice(0, 10) : [],
    missionProgress: (storage.get('missionProgress') && typeof storage.get('missionProgress') === 'object')
      ? { ...storage.get('missionProgress') } : {},
  }
}

export const saveManager = {
  listSlots() {
    const all = readAll()
    return SLOT_IDS.map(id => ({
      id,
      label: SLOT_LABELS[id],
      data: all[id] ?? null,
    }))
  },
  getSlot(id) {
    return readAll()[id] ?? null
  },
  getLatestSave() {
    const all = readAll()
    let best = null
    let bestId = null
    for (const id of SLOT_IDS) {
      const s = all[id]
      if (s?.savedAt && (!best || s.savedAt > best.savedAt)) {
        best = s
        bestId = id
      }
    }
    return best ? { id: bestId, label: SLOT_LABELS[bestId], data: best } : null
  },
  hasAnySave() {
    return !!this.getLatestSave()
  },
  saveToSlot(id, gameState) {
    if (!SLOT_IDS.includes(id)) return null
    const all = readAll()
    const snap = buildSnapshot(gameState)
    all[id] = snap
    writeAll(all)
    return snap
  },
  autoSave(gameState) {
    return this.saveToSlot('auto', gameState)
  },
  loadSlot(id) {
    const snap = this.getSlot(id)
    if (!snap) return null
    storage.set('bestTrickPoints', snap.bestTrickPoints || 0)
    storage.set('bestCombo', snap.bestCombo || 0)
    storage.set('maxSpeedKmh', snap.maxSpeedKmh || 0)
    storage.set('totalSwings', snap.totalSwings || 0)
    storage.set('totalAirTime', snap.totalAirTime || 0)
    storage.set('totalBoosts', snap.totalBoosts || 0)
    if (Array.isArray(snap.achievements)) storage.set('achievements', snap.achievements)
    if (Array.isArray(snap.districtsSeen)) storage.set('districtsSeen', snap.districtsSeen)
    if (Array.isArray(snap.runs)) storage.set('runs', snap.runs)
    if (snap.missionProgress && typeof snap.missionProgress === 'object') {
      storage.set('missionProgress', snap.missionProgress)
    }
    return snap
  },
  deleteSlot(id) {
    const all = readAll()
    delete all[id]
    writeAll(all)
  },
  resetProgress({ wipeRecords = false } = {}) {
    if (wipeRecords) {
      storage.set('bestTrickPoints', 0)
      storage.set('bestCombo', 0)
      storage.set('maxSpeedKmh', 0)
      storage.set('totalSwings', 0)
      storage.set('totalAirTime', 0)
      storage.set('totalBoosts', 0)
      storage.set('achievements', [])
      storage.set('districtsSeen', ['summit'])
      storage.set('runs', [])
      storage.set('missionProgress', {})
      writeAll({})
    }
  },
}
