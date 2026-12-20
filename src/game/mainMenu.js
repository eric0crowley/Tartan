// Cinematic Loading Screen + Dying Light–inspired Live 3D Orbiting Main Menu
// for «تارتن: طلوعی جدید».
// Phase 1: Full-screen atmospheric loading experience (#tartan-loading) with animated crest,
// drifting embers, real-time stage progress, rotating tips & pre-load quality selector.
// Phase 2: Transparent edge-scrimmed Dying Light menu (#tartan-main-menu) docked left while
// the real 3D TartanHero orbits live on the right against the natural 24-hour sky cycle!
import { saveManager, formatSavedTime } from './save.js'
import { storage } from './storage.js'
import { ACHIEVEMENTS } from './achievements.js'
import { MISSIONS, MEDAL_META, loadMissionProgress, isMissionUnlocked, countCompletedMissions } from './missions.js'
import { TIME_MODE_LABELS } from './timeOfDay.js'

const fa = n => Math.round(n || 0).toLocaleString('fa-IR')

const TIPS = [
  'برای تاب‌خوردن، دکمه‌ی «تار» را نگه دار و با کشیدن انگشت زاویه‌ی پرتاب را جهت بده.',
  'زمان بازی به‌صورت طبیعی در یک چرخه‌ی ۲۴ ساعته از طلوع و روز تا غروب و شب می‌گذرد.',
  'دکمه‌ی طلایی «جهش» (B) در هوا سرعت و امتیاز کمبوی تو را به‌سرعت بالا می‌برد.',
  'از منوی «ذخیره / بارگذاری» می‌توانی پیشرفت خودت را در ۳ اسلات اختصاصی ذخیره کنی.',
  'روی رادار بالا-چپ، حلقه‌ی فعال مسابقه طلایی و نشانه‌های شهری به‌شکل الماس دیده می‌شوند.',
]

const CREST_SVG = `
<svg class="tl-crest" viewBox="0 0 120 120" aria-hidden="true">
  <defs>
    <linearGradient id="tlGlow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffd166"/>
      <stop offset="55%" stop-color="#ff8e5e"/>
      <stop offset="100%" stop-color="#46e0d4"/>
    </linearGradient>
  </defs>
  <polygon points="60,8 106,34 106,86 60,112 14,86 14,34" fill="none" stroke="url(#tlGlow)" stroke-width="2.2" opacity=".75"/>
  <polygon points="60,22 94,41 94,79 60,98 26,79 26,41" fill="none" stroke="#46e0d4" stroke-width="1.2" opacity=".45"/>
  <path d="M60 8V112M14 34L106 86M106 34L14 86" stroke="url(#tlGlow)" stroke-width="1.1" opacity=".32"/>
  <path d="M60 28L76 58L60 92L44 58Z" fill="url(#tlGlow)" opacity=".9"/>
  <path d="M36 52L60 44L84 52L60 66Z" fill="#0d1020" opacity=".78"/>
</svg>`

const EMBERS = Array.from({ length: 14 }, (_, i) => {
  const left = (i * 7.3 + 5) % 94
  const delay = (i * 0.43) % 5.5
  const dur = 5.2 + (i % 4) * 1.4
  const size = 2 + (i % 3) * 1.3
  const col = i % 3 === 0 ? '#46e0d4' : '#ffb85c'
  return `<i style="left:${left.toFixed(1)}%;width:${size}px;height:${size}px;background:${col};animation-delay:-${delay.toFixed(2)}s;animation-duration:${dur.toFixed(2)}s"></i>`
}).join('')

export function createMainMenu(callbacks = {}) {
  const {
    getQuality = () => 'auto',
    onCycleQuality,
    getTimeSummary = () => '۱۷:۳۹ · غروب · ۲۴ ساعته',
    getTimeModeLabel = () => 'چرخه ۲۴ ساعته',
    onCycleTime,
    getSound = () => true,
    onToggleSound,
    getAssist = () => true,
    onToggleAssist,
    getComfort = () => false,
    onToggleComfort,
    onNewGame,
    onContinue,
    onLoadSlot,
    onStartMission,
    onStartRace,
    onSaveNow,
    onResumeGame,
    onOpenHudEditor,
    canSaveNow = () => false,
  } = callbacks

  // ---- PHASE 1: Full-screen cinematic Loading overlay ----
  const loader = document.createElement('div')
  loader.id = 'tartan-loading'
  loader.dir = 'rtl'
  loader.innerHTML = `
    <div class="tl-bg"></div>
    <div class="tl-embers" aria-hidden="true">${EMBERS}</div>
    <div class="tl-horizon" aria-hidden="true"></div>
    <div class="tl-center">
      ${CREST_SVG}
      <h1>تارتن</h1>
      <p class="tl-sub">طلوعی جدید</p>
      <div class="tl-bar-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="tl-bar-head">
          <span class="tl-spin" aria-hidden="true"></span>
          <span class="tl-stage">در حال آماده‌سازی شهر…</span>
          <b class="tl-pct">۰٪</b>
        </div>
        <div class="tl-track"><i style="width:4%"></i></div>
      </div>
      <p class="tl-tip">${TIPS[0]}</p>
    </div>
    <button type="button" class="tl-qbtn" data-tl-q>گرافیک: خودکار</button>`

  // ---- PHASE 2: Dying Light–inspired live 3D orbiting Main Menu ----
  const root = document.createElement('div')
  root.id = 'tartan-main-menu'
  root.dir = 'rtl'
  root.hidden = true

  let ready = false
  let pendingAction = null
  let loadPct = 0
  let loadStage = 'در حال آماده‌سازی شهر…'
  let subView = 'home' // 'home' | 'missions' | 'result' | 'slots' | 'settings' | 'controls' | 'records' | 'confirmNew'
  let missionResult = null
  let hideTimer = null
  let loaderTimer = null
  let toastText = ''
  let toastTimer = null
  let tipIdx = 0

  const tipTimer = setInterval(() => {
    if (ready) { clearInterval(tipTimer); return }
    tipIdx = (tipIdx + 1) % TIPS.length
    const el = loader.querySelector('.tl-tip')
    if (el) {
      el.classList.add('swap')
      setTimeout(() => {
        el.textContent = TIPS[tipIdx]
        el.classList.remove('swap')
      }, 220)
    }
  }, 3600)

  const qLabel = q => q === 'high' ? 'بالا' : q === 'low' ? 'سبک' : 'خودکار'

  function syncLoaderQuality() {
    const qBtn = loader.querySelector('[data-tl-q]')
    if (qBtn) qBtn.textContent = `گرافیک: ${qLabel(getQuality())}`
  }

  loader.querySelector('[data-tl-q]')?.addEventListener('click', () => {
    onCycleQuality?.()
    syncLoaderQuality()
  })

  function flash(msg) {
    toastText = msg
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toastText = ''
      if (isOpen()) render()
    }, 2200)
  }

  function runWhenReady(fn) {
    if (ready) {
      hide()
      fn?.()
      return
    }
    pendingAction = fn
  }

  function renderHome() {
    const latest = saveManager.getLatestSave()
    const hasSave = !!latest
    const inGame = canSaveNow() && ready
    const achCount = (Array.isArray(storage.get('achievements')) ? storage.get('achievements') : []).length

    // Primary amber chevron banner (Dying Light "CONTINUE >" signature!)
    let primaryBtn = ''
    if (inGame) {
      primaryBtn = `
        <button type="button" class="dl-item primary" data-mm="resumeGame">
          <span class="dl-label">ادامه بازی</span>
          <em class="dl-sub">بازگشت به همین لحظه</em>
          <i class="dl-arrow" aria-hidden="true">‹</i>
        </button>`
    } else if (hasSave) {
      primaryBtn = `
        <button type="button" class="dl-item primary" data-mm="continue">
          <span class="dl-label">ادامه بازی</span>
          <em class="dl-sub">${latest.data.districtName || 'قله شروع'} · ${formatSavedTime(latest.data.savedAt)}</em>
          <i class="dl-arrow" aria-hidden="true">‹</i>
        </button>`
    } else {
      primaryBtn = `
        <button type="button" class="dl-item primary" data-mm="new">
          <span class="dl-label">شروع بازی</span>
          <em class="dl-sub">پرواز از قله آسمان‌خراش</em>
          <i class="dl-arrow" aria-hidden="true">‹</i>
        </button>`
    }

    const showNewSecondary = inGame || hasSave
    const doneStages = countCompletedMissions()

    return `
      <nav class="dl-menu" aria-label="منوی اصلی">
        <div class="dl-rail" aria-hidden="true"><span>منوی اصلی</span></div>
        <div class="dl-items">
          ${primaryBtn}
          ${showNewSecondary ? `<button type="button" class="dl-item" data-mm="new"><span class="dl-label">شروع بازی جدید</span></button>` : ''}
          <button type="button" class="dl-item dl-stage-btn" data-mm="missions">
            <span class="dl-label">مراحل بازی</span>
            <em class="dl-count-chip">${fa(doneStages)}/${fa(MISSIONS.length)}</em>
          </button>
          <button type="button" class="dl-item" data-mm="slots"><span class="dl-label">ذخیره / بارگذاری</span></button>
          <button type="button" class="dl-item" data-mm="records"><span class="dl-label">کارنامه (${fa(achCount)}/${fa(ACHIEVEMENTS.length)})</span></button>
          <button type="button" class="dl-item" data-mm="settings"><span class="dl-label">تنظیمات</span></button>
          <button type="button" class="dl-item" data-mm="controls"><span class="dl-label">کنترل‌ها</span></button>
          <button type="button" class="dl-item dl-time-btn" data-set="time">
            <span class="dl-label">زمان آسمان</span>
            <em class="dl-time-chip" data-clock-chip>${getTimeModeLabel()}</em>
          </button>
        </div>
      </nav>`
  }

  function renderMissions() {
    const progress = loadMissionProgress()
    const cards = MISSIONS.map(m => {
      const unlocked = isMissionUnlocked(m, progress)
      const st = progress[m.id]
      const medal = st?.medal ? MEDAL_META[st.medal] : null
      const timeTxt = st?.bestTime ? `${st.bestTime.toFixed(1).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} ث` : '—'
      const modeLbl = TIME_MODE_LABELS[m.timeMode] || 'طلوع'
      return `
        <button type="button" class="mm-mission ${unlocked ? '' : 'locked'} ${st?.completed ? 'done' : ''}"
          ${unlocked ? `data-mission="${m.id}"` : 'disabled'}>
          <div class="mm-m-idx">${unlocked ? fa(m.index) : '🔒'}</div>
          <div class="mm-m-body">
            <b>${m.title} <small>· ${modeLbl}</small></b>
            <span>${m.objective}</span>
            <div class="mm-m-meta">
              <em>${m.kind === 'countdown' ? 'شمارش معکوس' : m.kind === 'combo' ? 'امتیاز + زمان' : `${fa(m.rings.length)} دروازه`}</em>
              <em>بهترین: ${timeTxt}</em>
            </div>
          </div>
          <div class="mm-m-medal">${medal ? `${medal.icon}` : (unlocked ? '‹' : '')}</div>
        </button>`
    }).join('')

    return `
      <div class="dl-drawer dl-missions">
        <div class="mm-panel-head">
          <h2>مراحل بازی (${fa(countCompletedMissions(progress))}/${fa(MISSIONS.length)})</h2>
          <button type="button" class="mm-back" data-mm="home">بازگشت</button>
        </div>
        <div class="mm-mission-list">${cards}</div>
      </div>`
  }

  function renderResult() {
    const r = missionResult
    if (!r) return renderHome()
    const m = r.mission
    const medal = !r.failed && r.medal ? MEDAL_META[r.medal] : null
    const secs = r.time.toFixed(2).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
    return `
      <div class="dl-drawer mm-result">
        <div class="mm-res-head ${r.failed ? 'fail' : 'win'}">
          <span>${r.failed ? '⏱' : (medal?.icon || '✓')}</span>
          <div>
            <h2>${r.failed ? 'زمان تمام شد!' : `مرحله ${fa(m.index)} کامل شد`}</h2>
            <small>${m.title}${medal ? ` · مدال ${medal.label}` : ''}${r.record && !r.failed ? ' · رکورد تازه!' : ''}</small>
          </div>
        </div>
        <div class="mm-rec-stats">
          <div><b>${secs} ث</b><small>${r.failed ? 'زمان سپری‌شده' : 'زمان پایان'}</small></div>
          <div><b>${r.kind === 'combo' ? fa(r.bestCombo) : (r.kind === 'countdown' ? fa(Math.round(r.remaining)) + ' ث' : fa(m.rings.length))}</b>
               <small>${r.kind === 'combo' ? `کمبوی پرواز (هدف ${fa(m.minCombo)})` : (r.kind === 'countdown' ? 'زمان باقی‌مانده' : 'دروازه')}</small></div>
        </div>
        <div class="mm-confirm-btns">
          ${!r.failed && r.nextMission ? `<button type="button" class="mm-set-row mm-accent-row" data-mission="${r.nextMission.id}"><span>مرحله بعدی: ${r.nextMission.title}</span><b>‹</b></button>` : ''}
          <button type="button" class="mm-set-row" data-mission="${m.id}"><span>تکرار مرحله</span><b>↻</b></button>
          <button type="button" class="mm-set-row" data-mm="missions"><span>بازگشت به فهرست مراحل</span><b>☰</b></button>
          <button type="button" class="mm-back full" data-mm="resumeGame">ادامه آزاد در شهر</button>
        </div>
      </div>`
  }

  function renderSlots() {
    const slots = saveManager.listSlots()
    const inGameSave = canSaveNow()
    const rows = slots.map(s => {
      if (!s.data) {
        return `
          <div class="mm-slot empty">
            <div><b>${s.label}</b><small>خالی</small></div>
            <div class="mm-slot-btns">
              ${inGameSave && s.id !== 'auto' ? `<button type="button" class="mm-sbtn save" data-save="${s.id}">ذخیره اینجا</button>` : '<span class="mm-muted">—</span>'}
            </div>
          </div>`
      }
      const achLen = Array.isArray(s.data.achievements) ? s.data.achievements.length : 0
      return `
        <div class="mm-slot filled">
          <div>
            <b>${s.label} · ${s.data.districtName || 'قله شروع'}</b>
            <small>کمبو ${fa(s.data.bestTrickPoints)} · سرعت ${fa(s.data.maxSpeedKmh)} · دستاورد ${fa(achLen)}/${fa(ACHIEVEMENTS.length)} · ${formatSavedTime(s.data.savedAt)}</small>
          </div>
          <div class="mm-slot-btns">
            <button type="button" class="mm-sbtn load" data-load="${s.id}">بارگذاری</button>
            ${inGameSave && s.id !== 'auto' ? `<button type="button" class="mm-sbtn save" data-save="${s.id}">ذخیره</button>` : ''}
            <button type="button" class="mm-sbtn del" data-del="${s.id}" aria-label="حذف">✕</button>
          </div>
        </div>`
    }).join('')

    return `
      <div class="dl-drawer">
        <div class="mm-panel-head"><h2>ذخیره و بارگذاری</h2><button type="button" class="mm-back" data-mm="home">بازگشت</button></div>
        <p class="mm-hint">ذخیره‌ی خودکار هنگام توقف، جابه‌جایی بین مناطق و هر ۲۵ ثانیه انجام می‌شود.</p>
        ${toastText ? `<div class="mm-saved-badge">${toastText}</div>` : ''}
        <div class="mm-slots">${rows}</div>
        ${inGameSave && ready ? `<button type="button" class="mm-back full mm-resume-row" data-mm="resumeGame">↩ بازگشت به بازی</button>` : ''}
      </div>`
  }

  function renderSettings() {
    const q = getQuality()
    const sound = getSound()
    const assist = getAssist()
    const comfort = getComfort()
    return `
      <div class="dl-drawer">
        <div class="mm-panel-head"><h2>تنظیمات بازی</h2><button type="button" class="mm-back" data-mm="home">بازگشت</button></div>
        <div class="mm-set-list">
          <button type="button" class="mm-set-row" data-set="time"><span>چرخه‌ی زمان آسمان</span><b data-clock-chip>${getTimeModeLabel()}</b></button>
          <button type="button" class="mm-set-row" data-set="quality"><span>کیفیت گرافیک</span><b>${qLabel(q)}</b></button>
          <button type="button" class="mm-set-row" data-set="sound"><span>صدا و موسیقی</span><b>${sound ? 'روشن' : 'خاموش'}</b></button>
          <button type="button" class="mm-set-row" data-set="assist"><span>دوربین هوشمند لمسی</span><b>${assist ? 'فعال' : 'دستی'}</b></button>
          <button type="button" class="mm-set-row" data-set="comfort"><span>کاهش حرکت دوربین</span><b>${comfort ? 'روشن' : 'خاموش'}</b></button>
          <button type="button" class="mm-set-row mm-accent-row" data-set="hudEditor"><span>چیدمان دلبخواهی HUD موبایل</span><b>ویرایش ✎</b></button>
        </div>
        <p class="mm-hint">زمان فعلی: <b data-clock-text>${getTimeSummary()}</b></p>
      </div>`
  }

  function renderControls() {
    return `
      <div class="dl-drawer">
        <div class="mm-panel-head"><h2>راهنمای کنترل</h2><button type="button" class="mm-back" data-mm="home">بازگشت</button></div>
        <div class="mm-ctrl-grid">
          <div class="mm-ctrl-card">
            <h3>موبایل (لمسی)</h3>
            <ul>
              <li><b>جوستیک چپ:</b> حرکت و هدایت در هوا</li>
              <li><b>دکمهٔ تار:</b> نگه‌دار و رها کن تا میان ساختمان‌ها تاب بخوری</li>
              <li><b>دکمهٔ پرش:</b> پریدن و عبور از موانع</li>
              <li><b>دکمهٔ شیرجه:</b> شیرجه و فرود سریع</li>
              <li><b>کشیدن روی صفحه:</b> چرخاندن دوربین</li>
              <li><b>تمرین قله:</b> راهنمای کنترل‌های ویژهٔ آن حالت هنگام ورود نمایش داده می‌شود.</li>
            </ul>
          </div>
          <div class="mm-ctrl-card">
            <h3>کیبورد و ماوس</h3>
            <ul>
              <li><b>WASD / Shift / Space:</b> حرکت، دویدن و پرش</li>
              <li><b>E (نگه‌داشتن):</b> گرفتن تار و تاب‌خوردن</li>
              <li><b>Q یا Ctrl:</b> شیرجه و فرود سریع · در موبایل از دکمهٔ شیرجه استفاده کن</li>
              <li><b>B یا Z:</b> جهش شتاب‌دهنده</li>
              <li><b>F:</b> بازمرکزکردن دوربین · <b>R یا V:</b> بازآغاز از قله</li>
              <li><b>P / Esc:</b> مکث · <b>Tab:</b> جدول رکوردها</li>
              <li><b>در تمرین قله:</b> X / کلیک چپ ضربه، ⇧X / کلیک راست ضربهٔ سنگین، J جاخالی، ⇧J تمرکز زمان</li>
              <li><b>G / U / K:</b> حرکت نمایشی، مخفی‌کاری و فهرست ۵۲ حرکت (در گشت آزاد)</li>
            </ul>
          </div>
        </div>

      </div>`
  }

  function renderRecords() {
    const unlocked = new Set(Array.isArray(storage.get('achievements')) ? storage.get('achievements') : [])
    const items = [
      [fa(storage.get('bestTrickPoints') || 0), 'بیشترین کمبو'],
      [fa(storage.get('maxSpeedKmh') || 0) + ' ک‌م/س', 'رکورد سرعت'],
      [fa(storage.get('totalSwings') || 0), 'تارافکنی'],
      [fa(Math.round(storage.get('totalAirTime') || 0)) + ' ثانیه', 'زمان پرواز'],
    ]
    return `
      <div class="dl-drawer">
        <div class="mm-panel-head"><h2>کارنامه (${fa(unlocked.size)}/${fa(ACHIEVEMENTS.length)})</h2><button type="button" class="mm-back" data-mm="home">بازگشت</button></div>
        <div class="mm-rec-stats">${items.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
        <div class="mm-ach-scroll">
          ${ACHIEVEMENTS.map(a => `<div class="mm-ach ${unlocked.has(a.id) ? 'done' : ''}"><span>${a.icon}</span><div><b>${a.title}</b><small>${a.desc}</small></div><em>${unlocked.has(a.id) ? '✓' : '○'}</em></div>`).join('')}
        </div>
      </div>`
  }

  function renderConfirmNew() {
    return `
      <div class="dl-drawer">
        <div class="mm-panel-head"><h2>شروع بازی جدید</h2><button type="button" class="mm-back" data-mm="home">بازگشت</button></div>
        <p class="mm-hint">یک ذخیره قبلی وجود دارد. چگونه شروع کنید؟</p>
        <div class="mm-confirm-btns">
          <button type="button" class="mm-set-row mm-accent-row" data-mm="newKeep">
            <span>شروع تازه با حفظ رکوردها و دستاوردها</span><b>✦</b>
          </button>
          <button type="button" class="mm-set-row mm-danger-row" data-mm="newWipe">
            <span>پاک کردن همه ذخیره‌ها و شروع صفر</span><b>🗑</b>
          </button>
        </div>
      </div>`
  }

  function render() {
    const body =
      subView === 'missions' ? renderMissions() :
      subView === 'result' ? renderResult() :
      subView === 'slots' ? renderSlots() :
      subView === 'settings' ? renderSettings() :
      subView === 'controls' ? renderControls() :
      subView === 'records' ? renderRecords() :
      subView === 'confirmNew' ? renderConfirmNew() :
      renderHome()

    root.innerHTML = `
      <div class="dl-scrim" aria-hidden="true"></div>
      <div class="dl-stage">
        <header class="dl-brand">
          <span class="dl-kicker">تهران · طلوعی جدید</span>
          <h1>تارتن</h1>
          <p>طلوعی جدید</p>
        </header>
        <main class="dl-content">${body}</main>
        <footer class="dl-footer">
          <span class="dl-clock" data-clock-text>${getTimeSummary()}</span>
          <span class="dl-ver">v1.0</span>
        </footer>
      </div>`

    bind()
  }

  function bind() {
    root.querySelectorAll('[data-mission]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mission
        runWhenReady(() => onStartMission?.(id))
      })
    })
    root.querySelectorAll('[data-mm]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.mm
        if (act === 'home' || act === 'missions' || act === 'slots' || act === 'settings' || act === 'controls' || act === 'records') {
          subView = act
          render()
        } else if (act === 'resumeGame') {
          hide()
          onResumeGame?.()
        } else if (act === 'continue') {
          const latest = saveManager.getLatestSave()
          if (!latest) return
          runWhenReady(() => onContinue?.(latest.id))
        } else if (act === 'new') {
          if (saveManager.hasAnySave()) { subView = 'confirmNew'; render() }
          else runWhenReady(() => onNewGame?.({ wipeRecords: false }))
        } else if (act === 'newKeep') {
          runWhenReady(() => onNewGame?.({ wipeRecords: false }))
        } else if (act === 'newWipe') {
          saveManager.resetProgress({ wipeRecords: true })
          runWhenReady(() => onNewGame?.({ wipeRecords: true }))
        } else if (act === 'race') {
          runWhenReady(() => onStartRace?.())
        }
      })
    })
    root.querySelectorAll('[data-load]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.load
        runWhenReady(() => onLoadSlot?.(id))
      })
    })
    root.querySelectorAll('[data-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        const slotId = btn.dataset.save
        onSaveNow?.(slotId)
        const num = slotId.replace('slot', '')
        flash(`ذخیره شد در اسلات ${fa(num)} ✓`)
        render()
      })
    })
    root.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        saveManager.deleteSlot(btn.dataset.del)
        flash('اسلات حذف شد')
        render()
      })
    })
    root.querySelectorAll('[data-set]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.set
        if (k === 'quality') onCycleQuality?.()
        else if (k === 'time') onCycleTime?.()
        else if (k === 'sound') onToggleSound?.()
        else if (k === 'assist') onToggleAssist?.()
        else if (k === 'comfort') onToggleComfort?.()
        else if (k === 'hudEditor') { onOpenHudEditor?.(); return }
        render()
      })
    })
  }

  function show(view = 'home') {
    clearTimeout(hideTimer)
    hideTimer = null
    subView = view
    root.classList.remove('hide')
    root.hidden = false
    render()
  }

  function hide() {
    clearTimeout(hideTimer)
    root.classList.add('hide')
    hideTimer = setTimeout(() => {
      hideTimer = null
      root.hidden = true
    }, 340)
  }

  function hideLoader() {
    clearTimeout(loaderTimer)
    loader.classList.add('done')
    loaderTimer = setTimeout(() => {
      loader.hidden = true
    }, 680)
  }

  function setProgress(fraction, stageText) {
    loadPct = Math.max(loadPct, Math.min(100, Math.round(fraction * 100)))
    if (stageText) loadStage = stageText
    const bar = loader.querySelector('.tl-bar-wrap')
    if (bar) {
      bar.setAttribute('aria-valuenow', String(loadPct))
      const st = bar.querySelector('.tl-stage')
      const pct = bar.querySelector('.tl-pct')
      const fill = bar.querySelector('.tl-track i')
      if (st) st.textContent = loadStage
      if (pct) pct.textContent = `${fa(loadPct)}٪`
      if (fill) fill.style.width = `${Math.max(4, loadPct)}%`
    }
  }

  function updateClock(summary, modeLabel) {
    if (!isOpen()) return
    const txt = root.querySelector('[data-clock-text]')
    if (txt && txt.textContent !== summary) txt.textContent = summary
    if (modeLabel) {
      root.querySelectorAll('[data-clock-chip]').forEach(el => {
        if (el.textContent !== modeLabel) el.textContent = modeLabel
      })
    }
  }

  function markReady() {
    ready = true
    loadPct = 100
    loadStage = 'آماده ورود به شهر ✓'
    setProgress(1, loadStage)
    clearInterval(tipTimer)
    if (pendingAction) {
      const fn = pendingAction
      pendingAction = null
      hideLoader()
      hide()
      fn()
    } else {
      root.hidden = false
      root.classList.remove('hide')
      render()
      // Give the live orbiting 3D canvas one clean frame before fading the loader away!
      requestAnimationFrame(() => hideLoader())
    }
  }

  function failHide() {
    clearInterval(tipTimer)
    loader.hidden = true
    hide()
  }

  function isOpen() {
    return !root.hidden && !root.classList.contains('hide')
  }

  addEventListener('keydown', e => {
    if (!isOpen() || e.code !== 'Escape' || e.repeat) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (subView !== 'home') {
      subView = 'home'
      render()
    } else if (canSaveNow() && ready) {
      hide()
      onResumeGame?.()
    }
  }, true)

  syncLoaderQuality()
  document.body.append(root, loader)

  function showResult(res) {
    missionResult = res
    show('result')
  }

  return { show, showResult, hide, failHide, setProgress, markReady, updateClock, isOpen, render, root, loader }
}
