// Persian combat controls, sparring feedback and the motion collection.
import { CLIP_CATALOG } from '../player/rodinMocap.js'

const TABS = [
  { id: 'combat', label: 'مبارزه' }, { id: 'parkour', label: 'پارکور' },
  { id: 'dance', label: 'رقص و ورزش' }, { id: 'idle', label: 'نشستن و استراحت' },
  { id: 'ko', label: 'ضربه و سقوط' },
]
const fa = n => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
const setText = (el, value) => { if (el.textContent !== value) el.textContent = value }

function injectStyles() {
  if (document.getElementById('tartan-action-hud-css')) return
  const s = document.createElement('style')
  s.id = 'tartan-action-hud-css'
  s.textContent = `
#tartan-combat-bar,#tartan-touch-combat,#tartan-spar-score,#tartan-spar-warning,#tartan-action-drawer,#tartan-action-toast{
  position:fixed;direction:rtl;font-family:Vazirmatn,sans-serif;box-sizing:border-box;
}
#tartan-combat-bar[hidden],#tartan-touch-combat[hidden],#tartan-spar-warning[hidden],#tartan-action-drawer[hidden]{display:none;}
#tartan-combat-bar{
  bottom:calc(12px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:42;
  display:flex;align-items:center;gap:5px;padding:4px 6px;border-radius:999px;
  border:1px solid rgba(112,224,215,.30);background:rgba(8,14,23,.74);backdrop-filter:blur(9px);
  box-shadow:0 8px 24px rgba(0,0,0,.38);
}
.tc-pill,.tt-btn{
  color:#eaf6f8;border:1px solid rgba(255,255,255,.17);white-space:nowrap;cursor:pointer;
  font:800 11px/1.1 Vazirmatn,sans-serif;touch-action:manipulation;
}
.tc-pill{
  display:flex;align-items:center;gap:5px;min-height:32px;padding:4px 9px;border-radius:999px;
  background:rgba(255,255,255,.052);transition:background .12s,border-color .12s;
}
.tc-pill:hover,.tt-btn:active{background:rgba(70,224,212,.20);border-color:#73e9dd;}
.tc-pill.gold,.tt-btn.gold{border-color:rgba(255,209,102,.50);color:#ffedb5;}
.tc-pill kbd,#tartan-spar-warning kbd{
  font:800 10px/1.15 Vazirmatn,sans-serif;direction:ltr;
  color:#a9eee6;padding:3px 5px;border-radius:5px;background:rgba(0,0,0,.34);
}
.tc-pill.gold kbd{color:#ffdc86;}
:is(.tc-pill,.tt-btn,.ta-btn,.ta-tab,.ta-toggle,.ta-close):focus-visible{outline:2px solid #8df5eb;outline-offset:2px;}
.tc-pill.parry-ready,.tt-btn.parry-ready{border-color:#ffe39a;color:#fff4cb;background:rgba(66,47,16,.93);box-shadow:0 0 17px rgba(255,209,102,.46);}

#tartan-touch-combat{
  --tt-size:54px;
  bottom:calc(clamp(84px,17vh,142px) + env(safe-area-inset-bottom,0px));left:calc(12px + env(safe-area-inset-left,0px));
  z-index:42;display:none;grid-template-columns:repeat(3,var(--tt-size));gap:7px;
}
.tt-btn{
  width:var(--tt-size);height:var(--tt-size);border-radius:50%;padding:0;
  border-color:rgba(112,224,215,.52);background:rgba(9,16,26,.70);
  backdrop-filter:blur(7px);box-shadow:0 5px 16px rgba(0,0,0,.37);
}

#tartan-spar-score{
  top:calc(59px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));z-index:42;
  display:flex;align-items:center;gap:9px;max-width:calc(100vw - 24px);
  padding:7px 11px;border-radius:15px;pointer-events:none;
  border:1px solid rgba(127,235,228,.40);background:rgba(8,15,26,.86);backdrop-filter:blur(8px);
  color:#e2f7f4;box-shadow:0 8px 24px rgba(0,0,0,.42);opacity:0;transform:translateX(9px);
  transition:opacity .2s ease,transform .2s ease;visibility:hidden;
}
#tartan-spar-score.show{opacity:1;transform:translateX(0);visibility:visible;}
.ts-rank{
  --rank-glow:#6ff1e6;--chain:0%;
  width:43px;height:43px;border-radius:50%;position:relative;display:grid;place-items:center;flex:none;
  background:conic-gradient(var(--rank-glow) var(--chain),rgba(155,204,216,.26) 0);
  box-shadow:0 0 14px rgba(110,225,218,.28);font:900 14px/1 Vazirmatn,sans-serif;color:var(--rank-glow);
}
.ts-rank::before{content:'';position:absolute;inset:2px;border-radius:50%;background:radial-gradient(circle at 50% 10%,#244454,#0c1724 76%);}
.ts-rank span{position:relative;}
.ts-rank.gold{--rank-glow:#ffd475;box-shadow:0 0 15px rgba(255,209,102,.40);}
.ts-rank.gold::before{background:radial-gradient(circle at 50% 10%,#4c3d27,#191722 76%);}
.ts-meta{display:flex;flex-direction:column;gap:4px;}
.ts-title{font:900 12px/1.2 Vazirmatn,sans-serif;color:#f0faf9;}
.ts-sub{font:600 10.5px/1.2 Vazirmatn,sans-serif;color:#b1d3dc;}
#tartan-spar-warning{
  top:calc(clamp(119px,22vh,174px) + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);
  z-index:42;pointer-events:none;white-space:nowrap;display:flex;align-items:center;gap:7px;
  padding:7px 11px;border-radius:999px;border:1px solid #b5775f;background:rgba(37,22,28,.93);
  font:800 12px/1.25 Vazirmatn,sans-serif;color:#ffd8bd;
}
#tartan-spar-warning::before{content:'⚡';font-size:14px;}
#tartan-spar-warning.ready{color:#fff1bc;background:rgba(52,38,18,.94);border-color:#ffd166;box-shadow:0 0 20px rgba(255,209,102,.39);}
#tartan-spar-warning.ready kbd{background:#fff1bc;color:#241d13;}

#tartan-action-drawer{
  bottom:calc(62px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);z-index:45;
  width:min(410px,calc(100vw - 24px));max-height:min(444px,calc(100dvh - 115px));
  display:flex;flex-direction:column;gap:8px;padding:11px 12px;border-radius:16px;
  border:1px solid rgba(70,224,212,.42);background:rgba(9,14,22,.93);backdrop-filter:blur(12px);
  box-shadow:0 18px 44px rgba(0,0,0,.62);color:#eaf6f8;
}
.ta-head{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:8px;font-weight:800;font-size:13px;color:#ffd166;}
.ta-head-tools{display:flex;align-items:center;gap:6px;}
.ta-toggle{
  padding:5px 8px;border-radius:999px;border:1px solid rgba(70,224,212,.42);
  background:rgba(70,224,212,.14);color:#d9f7f4;font:700 10.5px/1.1 Vazirmatn,sans-serif;cursor:pointer;white-space:nowrap;
}
.ta-toggle.off{border-color:rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#b2c6d0;}
.ta-close{background:none;border:0;color:#d6e4ea;font-size:20px;line-height:1;cursor:pointer;padding:2px 6px;}
.ta-tabs{display:flex;flex:0 0 auto;flex-wrap:wrap;gap:5px;}
.ta-tab{
  flex:0 0 auto;padding:6px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.16);
  background:rgba(255,255,255,.06);color:#d7ebef;font:700 11px/1.25 Vazirmatn,sans-serif;cursor:pointer;
}
.ta-tab.active{background:rgba(70,224,212,.24);border-color:#46e0d4;color:#fff;}
.ta-grid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;overflow-y:auto;padding-left:2px;}
.ta-btn{
  display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:right;padding:8px 9px;
  border-radius:9px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.047);
  color:#e9f4f6;font:600 11.5px/1.25 Vazirmatn,sans-serif;cursor:pointer;
}
.ta-btn:hover{background:rgba(70,224,212,.16);border-color:rgba(70,224,212,.55);}
.ta-btn small{font:600 10px/1.2 Vazirmatn,sans-serif;color:#8dece3;}
.ta-keys{font-size:10.5px;color:#c2d4dc;line-height:1.5;border-top:1px solid rgba(255,255,255,.09);padding-top:6px;}

#tartan-action-toast{
  top:calc(56px + env(safe-area-inset-top,0px));left:50%;transform:translate(-50%,-6px);z-index:46;
  pointer-events:none;text-align:center;width:max-content;max-width:calc(100vw - 28px);padding:7px 12px;border-radius:999px;
  border:1px solid rgba(255,209,102,.53);background:rgba(8,14,22,.84);backdrop-filter:blur(7px);
  color:#fff2cc;font:800 12px/1.15 Vazirmatn,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.4);
  opacity:0;transition:opacity .16s ease,transform .16s ease;
}
#tartan-action-toast.show{opacity:1;transform:translate(-50%,0);}
#tartan-action-toast.bt{border-color:#46e0d4;color:#d6fffa;box-shadow:0 0 24px rgba(70,224,212,.38);}
#tartan-action-toast.gold{border-color:#ffd166;color:#fff3be;background:rgba(46,33,15,.92);box-shadow:0 0 18px rgba(255,209,102,.37);}
@media(max-width:700px){#tartan-action-toast{top:calc(124px + env(safe-area-inset-top,0px));}#tartan-spar-warning{top:calc(167px + env(safe-area-inset-top,0px));}}
@media(max-width:500px) and (orientation:portrait){
  #tartan-spar-score{top:calc(92px + env(safe-area-inset-top,0px));}
  #tartan-action-toast{top:calc(169px + env(safe-area-inset-top,0px));}
  #tartan-spar-warning{top:calc(213px + env(safe-area-inset-top,0px));}
}
@media(max-width:530px) and (pointer:fine){.tc-pill{padding-inline:7px;}.tc-pill .tc-label{display:none;}}
@media(max-height:480px){#tartan-touch-combat{--tt-size:46px;gap:6px;bottom:calc(56px + env(safe-area-inset-bottom,0px));}}
@media(prefers-reduced-motion:reduce){#tartan-action-toast,#tartan-spar-score,.tc-pill{transition:none;}}
@media(pointer:coarse){
  #tartan-combat-bar{display:none;}
  #tartan-touch-combat:not([hidden]){display:grid;}
  #tartan-action-drawer{bottom:auto;top:calc(48px + env(safe-area-inset-top,0px));}
  #tartan-spar-warning kbd,.ta-keys .key-only{display:none;}
}
`
  document.head.append(s)
}

export function createActionHud({ onPick, onStrike, onHeavy, onDodge, onDive, onEmote, onToggleSparring, getSparringEnabled }) {
  injectStyles()
  function node(tag, cls, text) {
    const el = document.createElement(tag)
    if (cls) el.className = cls
    if (text) el.textContent = text
    if (tag === 'button') el.type = 'button'
    return el
  }
  const bar = node('div'), touchPad = node('div')
  bar.id = 'tartan-combat-bar'; touchPad.id = 'tartan-touch-combat'
  for (const [el, label] of [[bar, 'کنترل‌های مبارزه'], [touchPad, 'کنترل‌های لمسی مبارزه']]) {
    el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', label)
  }
  const shortcuts = [
    ['strike', 'ضربه', 'ضربه', 'X / کلیک', onStrike],
    ['heavy', 'ضربهٔ ویژه', 'ویژه', '⇧X / راست', onHeavy, 'gold'],
    ['guard', 'دفع / جاخالی', 'دفع', 'J', onDodge],
    ['dive', 'تمرکز زمان', 'تمرکز', '⇧J', onDive, 'gold'],
    ['emote', 'رقص', 'رقص', 'G', onEmote],
    ['moves', '۵۲ حرکت', 'حرکات', 'K', () => toggle()],
  ]
  const guards = []
  for (const [action, label, short, key, fn, cls = ''] of shortcuts) {
    const desk = node('button', `tc-pill ${cls}`)
    desk.dataset.combat = action
    desk.setAttribute('aria-label', label)
    desk.append(node('span', 'tc-label', label), node('kbd', null, key))
    desk.addEventListener('click', e => { e.stopPropagation(); fn?.() })
    bar.append(desk)
    const touch = node('button', `tt-btn ${cls}`, short)
    touch.dataset.combat = action
    touch.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); fn?.() })
    touch.addEventListener('click', e => { if (e.detail === 0) { e.stopPropagation(); fn?.() } })
    touchPad.append(touch)
    if (action === 'guard') guards.push(desk, touch)
  }

  const score = node('div'), rank = node('div', 'ts-rank'), letter = node('span')
  const rankTitle = node('div', 'ts-title'), rankSub = node('div', 'ts-sub'), meta = node('div', 'ts-meta')
  score.id = 'tartan-spar-score'; rank.dir = 'ltr'
  rank.append(letter); meta.append(rankTitle, rankSub); score.append(rank, meta)
  const warning = node('div'), warningText = node('span')
  warning.id = 'tartan-spar-warning'; warning.hidden = true; warning.setAttribute('role', 'status')
  warning.append(warningText, node('kbd', null, 'J'))

  const drawer = node('div'), tabsEl = node('div', 'ta-tabs'), grid = node('div', 'ta-grid')
  drawer.id = 'tartan-action-drawer'; drawer.hidden = true
  drawer.setAttribute('role', 'region'); drawer.setAttribute('aria-label', 'مجموعهٔ حرکات تارتن')
  const head = node('div', 'ta-head'), tools = node('div', 'ta-head-tools')
  const sparBtn = node('button', 'ta-toggle'), close = node('button', 'ta-close', '×')
  close.setAttribute('aria-label', 'بستن فهرست حرکات')
  close.addEventListener('click', hide)
  sparBtn.addEventListener('click', () => { onToggleSparring?.(); syncToggle() })
  tools.append(sparBtn, close); head.append(node('span', null, 'مجموعهٔ ۵۲ حرکت'), tools)
  const keys = node('div', 'ta-keys', 'در میدان قله با اولین ضربه تمرین را آغاز کن. وقتی نشان طلایی شد، دفع کن تا فرصت ضدحمله باز شود.')
  keys.append(node('span', 'key-only', ' کلید J: دفع · ⇧J: تمرکز زمان'))
  drawer.append(head, tabsEl, grid, keys)

  let tab = TABS[0].id
  const tabs = TABS.map(({ id, label }) => {
    const btn = node('button', 'ta-tab', label)
    btn.addEventListener('click', () => { tab = id; renderTab() })
    tabsEl.append(btn)
    return { id, btn }
  })
  function renderTab() {
    for (const { id, btn } of tabs) {
      btn.classList.toggle('active', tab === id)
      btn.setAttribute('aria-pressed', String(tab === id))
    }
    grid.replaceChildren()
    for (const c of CLIP_CATALOG) {
      if (c.name === 'dive_maxpayne') continue
      if (c.cat !== tab) continue
      const btn = node('button', 'ta-btn')
      btn.append(node('span', null, c.label), node('small', null, `#${fa(c.idx)}${c.role === 'npc' ? ' · شهروند' : ''}`))
      btn.addEventListener('click', () => { hide(); onPick?.(c.name) })
      grid.append(btn)
    }
  }
  renderTab()
  function syncToggle() {
    const on = getSparringEnabled?.() ?? true
    sparBtn.textContent = on ? 'تمرین قله: روشن' : 'تمرین قله: خاموش'
    sparBtn.classList.toggle('off', !on)
    sparBtn.setAttribute('aria-pressed', String(on))
  }
  syncToggle()

  const toast = node('div')
  toast.id = 'tartan-action-toast'; toast.setAttribute('role', 'status')
  // Combat is currently disabled, so the six combat action buttons
  // (ضربه / ضربهٔ ویژه / دفع / تمرکز / رقص / ۵۲ حرکت) would be dead clutter.
  // Keep the sparring score / warning / toast / motion drawer, but do not mount
  // the action bar or the touch combat pad.
  document.body.append(score, drawer, toast, warning)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let toastLife = 0, hidden = true, lastCode, lastPct = -1, lastWarning = -1

  function toggle(force) {
    drawer.hidden = typeof force === 'boolean' ? !force : !drawer.hidden
    if (!drawer.hidden) syncToggle()
    return !drawer.hidden
  }
  function hide() { drawer.hidden = true }
  function showToast(value, combo = 0, variant = '') {
    setText(toast, combo >= 2 ? `${value} · کمبو ×${fa(combo)}` : value)
    toast.classList.toggle('bt', variant === 'slow')
    toast.classList.toggle('gold', variant === 'gold')
    toast.classList.add('show')
    toastLife = 1.55
  }
  function updateScore(stats, visible) {
    score.classList.toggle('show', !hidden && drawer.hidden && visible)
    if (hidden || !visible) return
    const { hits, kos, rank: tier, combo, parries, chain } = stats
    const started = hits > 0 || parries > 0
    const code = started ? tier.code : '◇'
    if (code !== lastCode) {
      setText(letter, code)
      rank.classList.toggle('gold', code === 'S' || code === 'SS' || code === 'تارتن')
      if (started && !calm.matches) rank.animate?.([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 210, easing: 'ease-out' })
      lastCode = code
    }
    const pct = started ? Math.round(chain * 100) : 100
    if (pct !== lastPct) { rank.style.setProperty('--chain', `${pct}%`); lastPct = pct }
    setText(rankTitle, !started ? 'میدان تمرین قله' : combo >= 2 ? `${tier.label} · کمبو ×${fa(combo)}` : `رتبهٔ مبارزه · ${tier.label}`)
    setText(rankSub, started ? `ضربه ${fa(hits)} · ناک‌اوت ${fa(kos)} · دفع ${fa(parries)}` : 'با اولین ضربه تمرین را آغاز کن')
  }
  function setSparWarning(time, ready) {
    const level = hidden || !drawer.hidden || time <= 0 ? 0 : ready ? 2 : 1
    if (lastWarning === level) return
    lastWarning = level
    warning.hidden = level === 0
    warning.classList.toggle('ready', level === 2)
    setText(warningText, level === 2 ? 'حالا دفع کن!' : level === 1 ? 'حمله در راه است' : '')
    for (const button of guards) button.classList.toggle('parry-ready', level === 2)
  }
  function resetFeedback() {
    toast.classList.remove('show'); score.classList.remove('show'); setSparWarning(0, false)
  }
  function update(dt, hideHud) {
    hidden = hideHud
    bar.hidden = touchPad.hidden = hideHud
    if (hideHud) hide()
    toastLife = Math.max(0, toastLife - dt)
    if (hideHud || toastLife <= 0) toast.classList.remove('show')
  }
  return { showToast, updateScore, setSparWarning, resetFeedback, update, toggle, hide, get open() { return !drawer.hidden } }
}
