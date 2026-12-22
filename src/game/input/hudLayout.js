// Pure layout math, presets & CSS applicator for customizable mobile HUD controls.
// Offsets (dx, dy) are stored in viewport percentage units (vw/vh) so saved layouts
// survive portrait/landscape flips and screen-size changes without flying off-screen.

export const HUD_WIDGETS = [
  { id: 'grip',  label: 'تارافکنی', selector: '.ink-controls [data-hold="grip"]' },
  { id: 'jump',  label: 'پرش',      selector: '.ink-controls [data-hold="jump"]' },
  { id: 'dive',  label: 'تمرکز',    selector: '.ink-controls [data-hold="dive"]' },
  { id: 'boost', label: 'جهش',      selector: '#tartan-boost' },
  { id: 'pause', label: 'توقف',     selector: '.ink-controls .play .pause' },
  { id: 'speed', label: 'سرعت‌سنج', selector: '#tartan-hud' },
  { id: 'map',   label: 'نقشه',     selector: '.ink-route .map' },
  { id: 'stick', label: 'جوستیک',   selector: '.ink-controls .stick', isStick: true },
  { id: 'strike', label: 'ضربه تار', selector: '#tartan-strike-btn' },
  { id: 'hp',     label: 'سلامتی',   selector: '#tartan-hp' },
  { id: 'kills',  label: 'پهپاد',    selector: '#tartan-kills' },
  { id: 'combat-strike', label: 'ضربه', selector: '#tartan-touch-combat [data-combat="strike"]' },
  { id: 'combat-heavy', label: 'ضربهٔ ویژه', selector: '#tartan-touch-combat [data-combat="heavy"]' },
  { id: 'combat-guard', label: 'دفع / جاخالی', selector: '#tartan-touch-combat [data-combat="guard"]' },
  { id: 'combat-emote', label: 'رقص', selector: '#tartan-touch-combat [data-combat="emote"]' },
  { id: 'combat-moves', label: 'حرکات', selector: '#tartan-touch-combat [data-combat="moves"]' },
]

export const DEFAULT_ENTRY = Object.freeze({ dx: 0, dy: 0, scale: 1, opacity: 1 })

export const DEFAULT_HUD_LAYOUT = Object.freeze(
  Object.fromEntries(HUD_WIDGETS.map(w => [w.id, { ...DEFAULT_ENTRY }]))
)

export const HUD_PRESETS = [
  {
    id: 'default',
    label: 'استاندارد',
    values: {},
  },
  {
    id: 'bigRight',
    label: 'راست‌دست بزرگ',
    values: {
      grip:  { dx: -1, dy: -2, scale: 1.24, opacity: 0.96 },
      jump:  { dx: -1, dy: -4, scale: 1.15, opacity: 0.95 },
      dive:  { dx: -3, dy: -1, scale: 1.15, opacity: 0.95 },
      boost: { dx: -2, dy: -6, scale: 1.14, opacity: 1.0 },
    },
  },
  {
    id: 'leftHand',
    label: 'چپ‌دست',
    values: {
      grip:  { dx: -68, dy: 4, scale: 1.06, opacity: 0.95 },
      jump:  { dx: -72, dy: 0, scale: 1.04, opacity: 0.95 },
      dive:  { dx: -52, dy: 0, scale: 1.04, opacity: 0.95 },
      boost: { dx: -70, dy: -16, scale: 1.02, opacity: 0.98 },
      stick: { dx: 64, dy: 0, scale: 1.0, opacity: 0.85 },
      map:   { dx: 76, dy: 0, scale: 0.94, opacity: 0.92 },
      speed: { dx: 0, dy: 30, scale: 0.92, opacity: 0.94 },
    },
  },
  {
    id: 'compact',
    label: 'مینیمال',
    values: {
      grip:  { dx: 0, dy: 2, scale: 0.84, opacity: 0.68 },
      jump:  { dx: 1, dy: 4, scale: 0.82, opacity: 0.66 },
      dive:  { dx: 2, dy: 2, scale: 0.82, opacity: 0.66 },
      boost: { dx: 1, dy: 6, scale: 0.82, opacity: 0.72 },
      pause: { dx: 0, dy: 0, scale: 0.86, opacity: 0.56 },
      speed: { dx: 0, dy: 0, scale: 0.84, opacity: 0.72 },
      map:   { dx: 0, dy: 0, scale: 0.84, opacity: 0.72 },
      stick: { dx: 0, dy: 0, scale: 0.88, opacity: 0.58 },
    },
  },
]

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const finite = (v, fb) => (Number.isFinite(Number(v)) ? Number(v) : fb)
const r2 = v => Math.round(v * 100) / 100

export function clampWidget(entry = {}) {
  return {
    dx: r2(clamp(finite(entry.dx, 0), -85, 85)),
    dy: r2(clamp(finite(entry.dy, 0), -85, 85)),
    scale: r2(clamp(finite(entry.scale, 1), 0.6, 1.6)),
    opacity: r2(clamp(finite(entry.opacity, 1), 0.3, 1.0)),
  }
}

export function normalizeHudLayout(raw) {
  const out = {}
  const src = raw && typeof raw === 'object' ? raw : {}
  for (const w of HUD_WIDGETS) {
    out[w.id] = clampWidget(src[w.id])
  }
  return out
}

export function getOrientation(w = typeof window !== 'undefined' ? window.innerWidth : 844, h = typeof window !== 'undefined' ? window.innerHeight : 390) {
  return w >= h ? 'landscape' : 'portrait'
}

export function isProfiledHudLayout(raw) {
  return !!(raw && typeof raw === 'object' && (raw.landscape || raw.portrait))
}

export function extractHudLayout(raw, orientation = getOrientation()) {
  if (!raw || typeof raw !== 'object') return normalizeHudLayout(null)
  if (isProfiledHudLayout(raw)) {
    return normalizeHudLayout(raw[orientation] || null)
  }
  // Legacy flat layout migrates cleanly as the initial layout for both orientations
  return normalizeHudLayout(raw)
}

export function setHudLayoutForOrientation(raw, orientation, layout) {
  const key = orientation === 'portrait' ? 'portrait' : 'landscape'
  const other = key === 'portrait' ? 'landscape' : 'portrait'
  const existingOther = isProfiledHudLayout(raw)
    ? normalizeHudLayout(raw[other] || null)
    : normalizeHudLayout(raw)
  return {
    [other]: existingOther,
    [key]: normalizeHudLayout(layout),
  }
}

export function presetHudLayout(presetId) {
  const preset = HUD_PRESETS.find(p => p.id === presetId) || HUD_PRESETS[0]
  const out = {}
  for (const w of HUD_WIDGETS) {
    out[w.id] = clampWidget({ ...DEFAULT_ENTRY, ...(preset.values[w.id] || {}) })
  }
  return out
}

export function isDefaultLayout(layout) {
  const n = normalizeHudLayout(layout)
  return HUD_WIDGETS.every(w => {
    const e = n[w.id]
    return Math.abs(e.dx) < 0.05 && Math.abs(e.dy) < 0.05 && Math.abs(e.scale - 1) < 0.01 && Math.abs(e.opacity - 1) < 0.01
  })
}

export function getStickZone(layout, innerW, innerH) {
  // Mirror left-handed layouts automatically so the floating joystick catch zone follows the ring!
  const s = normalizeHudLayout(layout).stick
  if (s.dx >= 30) {
    return { minX: innerW * 0.53, maxX: innerW, minY: innerH * 0.50 }
  }
  return { minX: 0, maxX: innerW * 0.47, minY: innerH * 0.53 }
}

// Apply layout via individual CSS properties (`translate`, `scale`) so existing
// button press `transform: scale(1.14)` animations & getBoundingClientRect() hitboxes stay exact!
export function applyHudLayout(layout, root = typeof document !== 'undefined' ? document : null) {
  if (!root) return
  const norm = normalizeHudLayout(layout)
  for (const w of HUD_WIDGETS) {
    const el = root.querySelector(w.selector)
    if (!el) continue
    const e = norm[w.id]
    el.style.translate = (e.dx === 0 && e.dy === 0) ? '' : `${e.dx}vw ${e.dy}vh`
    el.style.scale = e.scale === 1 ? '' : String(e.scale)
    el.style.setProperty('--hud-alpha', String(e.opacity))
    if (w.isStick) {
      el.dataset.hudAlpha = String(e.opacity)
    }
    el.classList.add('hud-custom')
  }
}

export function clearHudInline(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return
  for (const w of HUD_WIDGETS) {
    const el = root.querySelector(w.selector)
    if (!el) continue
    el.style.translate = ''
    el.style.scale = ''
    el.style.removeProperty('--hud-alpha')
    el.classList.remove('hud-custom')
  }
}
