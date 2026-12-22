// Interactive PUBG-Mobile-class custom HUD layout editor for «تارتن: طلوعی جدید».
// Drag any mobile HUD widget with touch or mouse, resize/fade with live sliders,
// apply presets (استاندارد / راست‌دست بزرگ / چپ‌دست / مینیمال), snap to grid, and persist.
import {
  HUD_WIDGETS,
  HUD_PRESETS,
  DEFAULT_ENTRY,
  normalizeHudLayout,
  presetHudLayout,
  applyHudLayout,
  clampWidget,
} from './hudLayout.js'

const fa = n => Math.round(n).toLocaleString('fa-IR')

const EDITOR_CSS = `
body.hud-editing * { transition: none !important; animation: none !important; }
body.hud-editing .ink-controls,
body.hud-editing .ink-route { z-index: 940 !important; pointer-events: none !important; }
body.hud-editing .ink-controls .pad,
body.hud-editing .ink-controls .play[hidden],
body.hud-editing .ink-controls .play { display: block !important; opacity: 1 !important; visibility: visible !important; }
body.hud-editing .ink-route[hidden] { display: block !important; opacity: 1 !important; visibility: visible !important; }
body.hud-editing #tartan-touch-combat { display: grid !important; visibility: visible !important; z-index: 940 !important; pointer-events: none !important; }
body.hud-editing .ink-controls .cue,
body.hud-editing .ink-controls output,
body.hud-editing .ink-controls dialog,
body.hud-editing #tartan-combo,
body.hud-editing #tartan-compass,
body.hud-editing .ink-route .face { display: none !important; }
body.hud-editing .ink-route .watch {
  display: block !important;
  opacity: 0.34 !important;
  pointer-events: none !important;
  outline: 1px dashed rgba(255, 209, 102, 0.55) !important;
  outline-offset: 2px;
}
body.hud-editing .ink-controls .play .pause,
body.hud-editing #tartan-hud,
body.hud-editing #tartan-boost,
body.hud-editing .ink-route,
body.hud-editing .ink-route .map,
body.hud-editing .ink-controls .stick,
body.hud-editing #tartan-strike-btn,
body.hud-editing #tartan-hp,
body.hud-editing #tartan-kills {
  display: flex !important;
  visibility: visible !important;
  opacity: var(--hud-alpha, 1) !important;
}
body.hud-editing .ink-route .map { display: block !important; }
/* Combat HUD nodes (ضربه تار / سلامتی / پهپاد) only exist inside the combat
   system, so when it is disabled their real DOM nodes are absent. Spawn ghost
   stand-ins so they remain movable in the editor; the saved layout is later
   applied to the real nodes once combat returns. */
body.hud-editing .hud-phantom {
  position: fixed !important;
  display: flex !important;
  visibility: visible !important;
  opacity: var(--hud-alpha, 1) !important;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 9px 13px;
  border-radius: 999px;
  border: 1px dashed rgba(70, 224, 212, 0.85);
  background: rgba(14, 20, 36, 0.94);
  color: #d8f5f1;
  font: 800 12px/1.2 'Vazirmatn', sans-serif;
  direction: rtl;
  white-space: nowrap;
  pointer-events: auto !important;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  z-index: 950 !important;
  box-shadow: 0 0 0 4px rgba(10, 14, 28, 0.35), 0 0 18px rgba(70, 224, 212, 0.25) !important;
}
body.hud-editing #tartan-strike-btn.hud-phantom { right: calc(env(safe-area-inset-right, 0px) + 162px); bottom: calc(env(safe-area-inset-bottom, 0px) + 178px); border-color: #ff8e99; color: #ffd8dd; }
body.hud-editing #tartan-hp.hud-phantom { top: 14px; left: 130px; width: 154px; }
body.hud-editing #tartan-kills.hud-phantom { top: 56px; right: calc(env(safe-area-inset-right, 0px) + 12px); }
body.hud-editing .ink-controls .stick { display: grid !important; opacity: calc(var(--hud-alpha, 1) * 0.82) !important; }
body.hud-editing .ink-controls .pad,
body.hud-editing .ink-controls .play { pointer-events: none !important; }
body.hud-editing .hud-editable {
  pointer-events: auto !important;
  cursor: grab !important;
  touch-action: none !important;
  user-select: none !important;
  -webkit-user-select: none !important;
  outline: 2px dashed rgba(70, 224, 212, 0.72) !important;
  outline-offset: 4px;
  z-index: 950 !important;
  box-shadow: 0 0 0 4px rgba(10, 14, 28, 0.35), 0 0 18px rgba(70, 224, 212, 0.25) !important;
}
body.hud-editing .hud-editable.selected {
  outline: 2.5px solid #ffd166 !important;
  outline-offset: 5px;
  cursor: grabbing !important;
  z-index: 960 !important;
  box-shadow: 0 0 0 5px rgba(255, 209, 102, 0.24), 0 0 24px rgba(255, 209, 102, 0.5) !important;
}
/* Runtime opacity support respects .hidden flags cleanly */
.hud-custom:not(.hidden) { opacity: var(--hud-alpha, 1); }
.ink-controls .stick.hud-custom:not(.moving):not(.run) { opacity: calc(var(--hud-alpha, 1) * 0.38); }
.ink-controls .stick.hud-custom.moving:not(.run) { opacity: calc(var(--hud-alpha, 1) * 0.76); }
.ink-controls .play .pause.hud-custom { opacity: calc(var(--hud-alpha, 1) * 0.78); }
#tartan-hud.hud-custom.hidden,
#tartan-boost.hud-custom.hidden { opacity: 0 !important; }

#hud-editor-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background:
    radial-gradient(circle at 50% 50%, rgba(12, 18, 36, 0.42), rgba(8, 10, 22, 0.72)),
    linear-gradient(to right, rgba(70, 224, 212, 0.08) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(70, 224, 212, 0.08) 1px, transparent 1px);
  background-size: 100% 100%, 32px 32px, 32px 32px;
  backdrop-filter: blur(2px);
  pointer-events: auto;
  touch-action: none;
}
#hud-editor-backdrop.no-grid {
  background: radial-gradient(circle at 50% 50%, rgba(12, 18, 36, 0.42), rgba(8, 10, 22, 0.72));
}
.hud-guide-line {
  position: fixed;
  z-index: 935;
  pointer-events: none;
  opacity: 0;
  transition: opacity .08s ease;
  background: rgba(70, 224, 212, 0.85);
  box-shadow: 0 0 10px rgba(70, 224, 212, 0.75);
}
.hud-guide-line.on { opacity: 1; }
#hud-guide-x { left: 50%; top: 0; bottom: 0; width: 1.5px; transform: translateX(-50%); }
#hud-guide-y { top: 50%; left: 0; right: 0; height: 1.5px; transform: translateY(-50%); }
.he-status {
  min-height: 14px;
  font-size: 10.5px;
  font-weight: 700;
  color: #46e0d4;
  text-align: center;
  opacity: 0;
  transition: opacity .18s ease;
}
.he-status.show { opacity: 1; }
.hud-tag-chip {
  position: fixed;
  z-index: 965;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(14, 18, 34, 0.92);
  border: 1px solid rgba(70, 224, 212, 0.65);
  color: #f4f7fb;
  font: 700 11px/1.3 'Vazirmatn', sans-serif;
  pointer-events: none;
  white-space: nowrap;
  transform: translate(-50%, -100%);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
}
.hud-tag-chip.selected {
  background: #ffd166;
  color: #161826;
  border-color: #fff3c4;
}
#hud-editor-bar {
  position: fixed;
  left: 50%;
  top: calc(env(safe-area-inset-top, 10px) + 12px);
  transform: translateX(-50%);
  z-index: 990;
  width: min(94vw, 560px);
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(15, 20, 36, 0.94);
  border: 1px solid rgba(70, 224, 212, 0.45);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(14px);
  color: #f4f7fb;
  font-family: 'Vazirmatn', sans-serif;
  direction: rtl;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
#hud-editor-bar.bottom {
  top: auto;
  bottom: calc(env(safe-area-inset-bottom, 10px) + 12px);
}
@media (orientation: portrait) {
  #hud-editor-bar {
    top: 32%;
    transform: translate(-50%, -50%);
  }
  #hud-editor-bar.bottom {
    top: 56%;
    bottom: auto;
    transform: translate(-50%, -50%);
  }
}
@media (max-height: 500px) and (orientation: landscape) {
  #hud-editor-bar {
    width: min(68vw, 456px);
    padding: 7px 10px;
    gap: 5px;
    border-radius: 13px;
  }
  #hud-editor-bar .he-title { font-size: 11.5px; }
  #hud-editor-bar .he-btn { padding: 4px 8px; font-size: 10.5px; border-radius: 8px; }
  #hud-editor-bar .he-sliders { gap: 8px; }
  #hud-editor-bar .he-slider { font-size: 10px; gap: 1px; }
}
.he-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.he-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 800;
}
.he-ori-chip {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(70, 224, 212, 0.14);
  border: 1px solid rgba(70, 224, 212, 0.45);
  color: #46e0d4;
  font-size: 10px;
  font-weight: 700;
}
.he-sel-chip {
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 209, 102, 0.16);
  border: 1px solid rgba(255, 209, 102, 0.6);
  color: #ffd166;
  font-size: 11px;
  font-weight: 700;
}
.he-mini-btns { display: flex; gap: 5px; }
.he-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f4f7fb;
  border-radius: 10px;
  padding: 5px 10px;
  font: 700 11px/1.2 'Vazirmatn', sans-serif;
  cursor: pointer;
  white-space: nowrap;
}
.he-btn:active { transform: scale(0.96); }
.he-btn.on { border-color: #46e0d4; color: #46e0d4; background: rgba(70, 224, 212, 0.14); }
.he-btn.primary {
  background: linear-gradient(135deg, #ffd166, #ff9f43);
  color: #161826;
  border-color: transparent;
  font-weight: 800;
}
.he-btn.danger { color: #ff8e99; border-color: rgba(255, 110, 128, 0.45); }
.he-sliders {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.he-slider {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
}
.he-slider > div {
  display: flex;
  justify-content: space-between;
  color: rgba(244, 247, 251, 0.85);
}
.he-slider b { color: #46e0d4; font-weight: 800; }
.he-slider input[type="range"] {
  direction: ltr;
  width: 100%;
  accent-color: #ffd166;
  height: 20px;
  cursor: pointer;
}
.he-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}
.he-presets > span {
  font-size: 11px;
  color: rgba(244, 247, 251, 0.65);
  margin-left: 2px;
}
.he-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.he-foot-group { display: flex; gap: 6px; }
@media (max-width: 480px) {
  #hud-editor-bar { padding: 8px 10px; gap: 7px; border-radius: 14px; }
  .he-title { font-size: 12px; }
  .he-btn { padding: 5px 8px; font-size: 10.5px; }
}
`

let styleInjected = false
export function ensureHudEditorStyles() {
  if (styleInjected || typeof document === 'undefined') return
  styleInjected = true
  const s = document.createElement('style')
  s.id = 'hud-editor-style'
  s.textContent = EDITOR_CSS
  document.head.append(s)
}

export function createHudEditor({ getLayout, onSave, onClose }) {
  ensureHudEditorStyles()
  let active = false
  let working = null
  let snapshot = null
  let drafts = {}
  let originals = {}
  let selectedId = 'grip'
  let snapGrid = true
  let barBottom = false
  let backdrop = null
  let bar = null
  let chips = new Map()
  const phantoms = []  // ghost combat widgets spawned when their real nodes are absent
  let savedVisibility = null
  let drag = null
  let guideX = null, guideY = null, statusTimer = 0
  const pulse = () => { try { navigator.vibrate?.(10) } catch {} }
  const flashStatus = msg => {
    const el = bar?.querySelector('[data-he-msg]')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(statusTimer)
    statusTimer = setTimeout(() => el.classList.remove('show'), 1500)
  }

  const getWidgetEl = id => {
    const def = HUD_WIDGETS.find(w => w.id === id)
    return def ? document.querySelector(def.selector) : null
  }

  const getOri = () => (window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait')
  let activeOri = 'landscape'
  function updateChips() {
    const mapRect = getWidgetEl('map')?.getBoundingClientRect()
    const jumpRect = getWidgetEl('jump')?.getBoundingClientRect()
    for (const w of HUD_WIDGETS) {
      const el = getWidgetEl(w.id)
      const chip = chips.get(w.id)
      if (!el || !chip) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) {
        chip.style.display = 'none'
        continue
      }
      chip.style.display = ''
      const nearTop = r.top < 32
      let top = nearTop ? Math.min(window.innerHeight - 8, r.bottom + 24) : Math.max(24, r.top - (w.id === 'boost' ? 10 : 6))
      let left = Math.max(40, Math.min(window.innerWidth - 40, r.left + r.width * 0.5))
      const pauseUnderMap = w.id === 'pause' && mapRect && mapRect.width > 0 &&
        Math.abs(r.left - mapRect.left) < 44 && r.top >= mapRect.bottom - 12 && r.top - mapRect.bottom < 44
      const gripUnderJump = w.id === 'grip' && window.innerHeight > window.innerWidth && jumpRect && jumpRect.width > 0 &&
        Math.abs(r.left + r.width * 0.5 - (jumpRect.left + jumpRect.width * 0.5)) < 68 &&
        r.top >= jumpRect.bottom - 16 && r.top - jumpRect.bottom < 32
      if ((nearTop && w.id === 'pause') || pauseUnderMap) {
        // Place pause tag beside the lower-right of its disc so it clears the radar chip cleanly
        top = r.bottom - 2
        left = Math.min(window.innerWidth - 40, r.right + 34)
      } else if (gripUnderJump) {
        // On tight portrait stacks, seat the swing tag flush on the top rim clear of Jump and Boost
        top = r.top + 10
        left = Math.max(40, Math.min(window.innerWidth - 40, r.left + r.width * 0.5))
      } else if (nearTop && w.id === 'map') {
        // Place below the radar ring so it never touches the top-center toolbar corner
        top = Math.min(window.innerHeight - 8, r.bottom + 24)
        left = Math.max(40, Math.min(window.innerWidth - 40, r.left + r.width * 0.5))
      }
      chip.style.top = `${top}px`
      chip.style.left = `${left}px`
      chip.classList.toggle('selected', w.id === selectedId)
      el.classList.toggle('selected', w.id === selectedId)
    }
  }

  function syncToolbar() {
    if (!bar || !working) return
    const w = HUD_WIDGETS.find(x => x.id === selectedId) || HUD_WIDGETS[0]
    const entry = working[w.id] || DEFAULT_ENTRY
    const oriEl = bar.querySelector('.he-ori-chip')
    if (oriEl) oriEl.textContent = activeOri === 'portrait' ? 'عمودی' : 'افقی'
    const selEl = bar.querySelector('.he-sel-chip')
    if (selEl) selEl.textContent = w.label
    const sc = bar.querySelector('[data-he-range="scale"]')
    const op = bar.querySelector('[data-he-range="opacity"]')
    if (sc) sc.value = String(Math.round(entry.scale * 100))
    if (op) op.value = String(Math.round(entry.opacity * 100))
    const scTxt = bar.querySelector('[data-he-val="scale"]')
    const opTxt = bar.querySelector('[data-he-val="opacity"]')
    if (scTxt) scTxt.textContent = `${fa(entry.scale * 100)}٪`
    if (opTxt) opTxt.textContent = `${fa(entry.opacity * 100)}٪`
    const snapBtn = bar.querySelector('[data-he-act="snap"]')
    if (snapBtn) {
      snapBtn.classList.toggle('on', snapGrid)
      snapBtn.textContent = snapGrid ? 'شبکه: روشن' : 'شبکه: خاموش'
    }
    const flipBtn = bar.querySelector('[data-he-act="flip"]')
    if (flipBtn) flipBtn.textContent = barBottom ? '↑ نوار بالا' : '↓ نوار پایین'
    bar.classList.toggle('bottom', barBottom)
    backdrop?.classList.toggle('no-grid', !snapGrid)
  }

  function applyAndRefresh() {
    applyHudLayout(working)
    updateChips()
    syncToolbar()
  }

  function selectWidget(id) {
    selectedId = id
    syncToolbar()
    updateChips()
  }

  function onPointerDown(e) {
    const id = e.currentTarget.dataset.hudId
    if (!id || !working) return
    e.preventDefault()
    e.stopImmediatePropagation()
    selectWidget(id)
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const entry = working[id]
    drag = {
      id,
      el,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseDx: entry.dx,
      baseDy: entry.dy,
      baseLeft: rect.left - (entry.dx / 100) * window.innerWidth,
      baseTop: rect.top - (entry.dy / 100) * window.innerHeight,
      w: rect.width,
      h: rect.height,
    }
    try { el.setPointerCapture(e.pointerId) } catch {}
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return
    e.preventDefault()
    e.stopPropagation()
    const vw = window.innerWidth || 1
    const vh = window.innerHeight || 1
    let dxPx = (drag.baseDx / 100) * vw + (e.clientX - drag.startX)
    let dyPx = (drag.baseDy / 100) * vh + (e.clientY - drag.startY)
    // Magnetic dead-center snap crosshairs (PUBG Mobile / AAA editor feel!)
    const cx = drag.baseLeft + dxPx + drag.w * 0.5
    const cy = drag.baseTop + dyPx + drag.h * 0.5
    const snapCenterX = Math.abs(cx - vw * 0.5) < 12
    const snapCenterY = Math.abs(cy - vh * 0.5) < 12
    if (snapCenterX) dxPx = vw * 0.5 - drag.w * 0.5 - drag.baseLeft
    else if (snapGrid) dxPx = Math.round(dxPx / 10) * 10
    if (snapCenterY) dyPx = vh * 0.5 - drag.h * 0.5 - drag.baseTop
    else if (snapGrid) dyPx = Math.round(dyPx / 10) * 10
    guideX?.classList.toggle('on', snapCenterX)
    guideY?.classList.toggle('on', snapCenterY)
    // Strict viewport clamp so no widget can ever be dragged off-screen!
    const margin = 8
    const minLeft = margin - drag.baseLeft
    const maxLeft = vw - drag.w - margin - drag.baseLeft
    const minTop = margin - drag.baseTop
    const maxTop = vh - drag.h - margin - drag.baseTop
    dxPx = Math.max(minLeft, Math.min(maxLeft, dxPx))
    dyPx = Math.max(minTop, Math.min(maxTop, dyPx))

    working[drag.id] = clampWidget({
      ...working[drag.id],
      dx: (dxPx / vw) * 100,
      dy: (dyPx / vh) * 100,
    })
    applyHudLayout(working)
    updateChips()
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return
    try { drag.el.releasePointerCapture(e.pointerId) } catch {}
    drag = null
    guideX?.classList.remove('on')
    guideY?.classList.remove('on')
    syncToolbar()
  }

  const onResize = () => {
    if (!active) return
    const nextOri = getOri()
    if (nextOri !== activeOri) {
      drafts[activeOri] = normalizeHudLayout(working)
      activeOri = nextOri
      if (!originals[activeOri]) originals[activeOri] = normalizeHudLayout(getLayout?.(activeOri))
      snapshot = originals[activeOri]
      working = normalizeHudLayout(drafts[activeOri] || snapshot)
      applyAndRefresh()
      flashStatus(activeOri === 'portrait' ? 'چیدمان حالت عمودی بارگذاری شد' : 'چیدمان حالت افقی بارگذاری شد')
      return
    }
    updateChips()
  }

  function teardown(commit) {
    if (!active) return
    active = false
    window.removeEventListener('resize', onResize)
    for (const w of HUD_WIDGETS) {
      const el = getWidgetEl(w.id)
      if (!el) continue
      el.classList.remove('hud-editable', 'selected')
      delete el.dataset.hudId
      el.removeEventListener('pointerdown', onPointerDown, true)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerUp)
    }
    chips.forEach(c => c.remove())
    chips.clear()
    for (const el of phantoms) el.remove()
    phantoms.length = 0
    backdrop?.remove()
    bar?.remove()
    guideX?.remove()
    guideY?.remove()
    clearTimeout(statusTimer)
    backdrop = null
    bar = null
    guideX = null
    guideY = null
    drag = null
    document.body.classList.remove('hud-editing')
    if (savedVisibility) {
      const { inkControls, hidden, hudEl, hudHidden, boostEl, boostHidden } = savedVisibility
      if (inkControls) inkControls.hidden = hidden
      hudEl?.classList.toggle('hidden', hudHidden)
      boostEl?.classList.toggle('hidden', boostHidden)
      savedVisibility = null
    }

    if (commit) {
      pulse()
      const saved = normalizeHudLayout(working)
      drafts[activeOri] = saved
      applyHudLayout(saved)
      for (const [orientation, layout] of Object.entries(drafts)) onSave?.(layout, orientation)
      onClose?.(true, saved, activeOri)
    } else {
      applyHudLayout(snapshot)
      onClose?.(false, snapshot, activeOri)
    }
  }

  function open() {
    if (active) return
    active = true
    activeOri = getOri()
    snapshot = normalizeHudLayout(getLayout?.(activeOri))
    originals = { [activeOri]: snapshot }
    drafts = {}
    working = normalizeHudLayout(snapshot)
    document.body.classList.add('hud-editing')

    // Ensure touch pad & HUD elements are visible while editing even on desktop
    const inkControls = document.querySelector('.ink-controls')
    const hudEl = document.getElementById('tartan-hud')
    const boostEl = document.getElementById('tartan-boost')
    savedVisibility = { inkControls, hidden: inkControls?.hidden, hudEl, hudHidden: hudEl?.classList.contains('hidden'), boostEl, boostHidden: boostEl?.classList.contains('hidden') }
    if (inkControls) inkControls.hidden = false
    hudEl?.classList.remove('hidden')
    boostEl?.classList.remove('hidden')

    backdrop = document.createElement('div')
    backdrop.id = 'hud-editor-backdrop'
    document.body.append(backdrop)
    guideX = document.createElement('div')
    guideX.id = 'hud-guide-x'
    guideX.className = 'hud-guide-line'
    guideY = document.createElement('div')
    guideY.id = 'hud-guide-y'
    guideY.className = 'hud-guide-line'
    document.body.append(guideX, guideY)

    bar = document.createElement('div')
    bar.id = 'hud-editor-bar'
    bar.setAttribute('role', 'dialog')
    bar.setAttribute('aria-label', 'ویرایشگر چیدمان HUD موبایل')
    bar.innerHTML = `
      <div class="he-head">
        <div class="he-title">
          <span>چیدمان HUD موبایل</span>
          <span class="he-ori-chip"></span>
          <span class="he-sel-chip"></span>
        </div>
        <div class="he-mini-btns">
          <button type="button" class="he-btn" data-he-act="snap">شبکه: روشن</button>
          <button type="button" class="he-btn" data-he-act="flip">↓ نوار پایین</button>
        </div>
      </div>
      <div class="he-sliders">
        <label class="he-slider">
          <div><span>اندازه</span><b data-he-val="scale">۱۰۰٪</b></div>
          <input type="range" data-he-range="scale" min="60" max="160" step="2" value="100" />
        </label>
        <label class="he-slider">
          <div><span>شفافیت</span><b data-he-val="opacity">۱۰۰٪</b></div>
          <input type="range" data-he-range="opacity" min="30" max="100" step="2" value="100" />
        </label>
      </div>
      <div class="he-presets">
        <span>الگوها:</span>
        ${HUD_PRESETS.map(p => `<button type="button" class="he-btn" data-he-preset="${p.id}">${p.label}</button>`).join('')}
      </div>
      <div class="he-status" data-he-msg></div>
      <div class="he-foot">
        <div class="he-foot-group">
          <button type="button" class="he-btn danger" data-he-act="resetOne">بازنشانی این دکمه</button>
          <button type="button" class="he-btn danger" data-he-act="resetAll">بازنشانی همه</button>
        </div>
        <div class="he-foot-group">
          <button type="button" class="he-btn" data-he-act="cancel">انصراف</button>
          <button type="button" class="he-btn primary" data-he-act="save">ذخیره و بستن</button>
        </div>
      </div>
    `
    document.body.append(bar)

    // The combat widgets (ضربه تار / سلامتی / پهپاد) may have no real DOM node
    // yet (combat is disabled), so give the editor ghost stand-ins it can
    // position. Their layout is saved like any other widget and applied to the
    // real nodes whenever combat comes back.
    // If the optional combat system is not mounted, use a matching grid of
    // stand-ins. Saved positions are replayed when the real system mounts.
    if (!document.getElementById('tartan-touch-combat')) {
      const ghostPad = document.createElement('div')
      ghostPad.id = 'tartan-touch-combat'
      ghostPad.style.cssText = 'position:fixed;left:12px;top:50%;transform:translateY(-50%);grid-template-columns:repeat(2,54px);gap:7px'
      ghostPad.style.setProperty('--tt-size', '54px')
      for (const w of HUD_WIDGETS.filter(w => w.id.startsWith('combat-'))) {
        const ghost = document.createElement('button')
        ghost.type = 'button'
        ghost.className = 'tt-btn'
        ghost.dataset.combat = w.id.slice(7)
        ghost.textContent = w.label
        ghost.setAttribute('aria-label', w.label)
        ghostPad.append(ghost)
      }
      document.body.append(ghostPad)
      phantoms.push(ghostPad)
    }

    for (const ph of [
      { selector: '#tartan-strike-btn', label: 'ضربه تار' },
      { selector: '#tartan-hp', label: 'سلامتی' },
      { selector: '#tartan-kills', label: 'پهپاد' },
    ]) {
      if (document.querySelector(ph.selector)) continue
      const ghost = document.createElement('div')
      ghost.id = ph.selector.slice(1)
      ghost.className = 'hud-phantom'
      ghost.textContent = ph.label
      document.body.append(ghost)
      phantoms.push(ghost)
    }

    for (const w of HUD_WIDGETS) {
      const el = getWidgetEl(w.id)
      if (!el) continue
      el.classList.add('hud-editable')
      el.dataset.hudId = w.id
      el.addEventListener('pointerdown', onPointerDown, true)
      el.addEventListener('pointermove', onPointerMove)
      el.addEventListener('pointerup', onPointerUp)
      el.addEventListener('pointercancel', onPointerUp)
      const chip = document.createElement('span')
      chip.className = 'hud-tag-chip'
      chip.textContent = w.label
      document.body.append(chip)
      chips.set(w.id, chip)
    }

    bar.querySelectorAll('[data-he-range]').forEach(inp => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.heRange
        const val = Number(inp.value) / 100
        working[selectedId] = clampWidget({ ...working[selectedId], [key]: val })
        applyAndRefresh()
      })
    })
    bar.querySelectorAll('[data-he-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.hePreset
        const preset = HUD_PRESETS.find(p => p.id === pid)
        working = presetHudLayout(pid)
        pulse()
        applyAndRefresh()
        if (preset) flashStatus(`الگوی «${preset.label}» اعمال شد`)
      })
    })
    bar.querySelectorAll('[data-he-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const a = btn.dataset.heAct
        if (a === 'snap') { snapGrid = !snapGrid; syncToolbar(); flashStatus(snapGrid ? 'شبکه‌ی اسنپ فعال شد' : 'جابه‌جایی آزاد فعال شد') }
        else if (a === 'flip') { barBottom = !barBottom; syncToolbar() }
        else if (a === 'resetOne') { working[selectedId] = { ...DEFAULT_ENTRY }; pulse(); applyAndRefresh(); flashStatus('مکان و اندازه‌ی این دکمه بازنشانی شد') }
        else if (a === 'resetAll') { working = presetHudLayout('default'); pulse(); applyAndRefresh(); flashStatus('همه‌ی دکمه‌ها به حالت استاندارد برگشتند') }
        else if (a === 'cancel') teardown(false)
        else if (a === 'save') teardown(true)
      })
    })

    window.addEventListener('resize', onResize)
    requestAnimationFrame(applyAndRefresh)
  }

  return {
    open,
    close: () => teardown(false),
    save: () => teardown(true),
    get isOpen() { return active },
  }
}
