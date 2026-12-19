// Principled, skill-based achievements for «تارتن: طلوعی جدید».
// Every check is against THIS OUTING's counters (reset each time you enter the
// game), never against lifetime-persisted totals — so a returning player can no
// longer pop a barrage of unlocks just by loading the page. High, genuinely
// skill-gated thresholds keep them meaningful.
import { storage } from './storage.js'
import { countCompletedMissions, countGoldMedals, loadMissionProgress, MISSIONS } from './missions.js'

// Each achievement gates on a per-outing session counter (`stat`) reaching
// `goal`. `type` is how the counter is compared: 'sum' accumulates over the
// outing, 'max' tracks the single best flight, 'flag' is a one-time boolean.
export const ACHIEVEMENTS = [
  { id: 'web_150', title: 'تارن‌کار چیره‌دست', desc: '۱۵۰ تارافکنی موفق در یک جلسهٔ بازی', icon: '🕸️', stat: 'swings', goal: 150, type: 'sum' },
  { id: 'speed_250', title: 'بادشکن صوتی', desc: 'رسیدن به ۲۵۰ کیلومتر بر ساعت در یک پرواز', icon: '⚡', stat: 'speed', goal: 250, type: 'max' },
  { id: 'combo_15000', title: 'زنجیرهٔ بی‌نقص', desc: 'ثبت کمبوی ۱۵٬۰۰۰ امتیازی در یک پرواز پیوسته', icon: '🔥', stat: 'combo', goal: 15000, type: 'max' },
  { id: 'boost_40', title: 'نبض طلوع', desc: '۴۰ بار استفاده از جهش سرعتی تارتن در یک جلسه', icon: '🚀', stat: 'boosts', goal: 40, type: 'sum' },
  { id: 'air_600', title: 'پادشاه آسمان', desc: '۱۰ دقیقه (۶۰۰ ثانیه) مجموع پرواز در یک جلسه', icon: '🌤️', stat: 'air', goal: 600, type: 'sum' },
  { id: 'updraft_15', title: 'سوارکار باد', desc: '۱۵ بار صعود با جریان‌های باد گرم تهران در یک جلسه', icon: '🌀', stat: 'updrafts', goal: 15, type: 'sum' },
  { id: 'photo_all', title: 'عکاس بام تهران', desc: 'ثبت هر ۶ نماد اصلی تهران در چالش عکاسی', icon: '📸', stat: 'photos', goal: 6, type: 'max' },
  { id: 'night_gold', title: 'سایهٔ طلایی شب', desc: 'کسب مدال طلا در یک مرحله در شب نئونی', icon: '🌙', stat: 'nightGold', goal: 1, type: 'flag' },
  { id: 'explorer_all', title: 'دیده‌بان شهر', desc: 'بازدید از تمام ۵ منطقهٔ اصلی شهر', icon: '🧭', stat: 'districts', goal: 5, type: 'sum' },
  { id: 'campaign_master', title: 'نگهبان تهران', desc: 'کسب مدال طلا در تمام ۶ مرحلهٔ کمپین', icon: '🏆', stat: 'campaignGold', goal: 1, type: 'flag' },
]

function getUnlocked() {
  const list = storage.get('achievements')
  return Array.isArray(list) ? list : []
}

function hasNightGold() {
  const prog = loadMissionProgress()
  return Object.values(prog || {}).some(
    p => p && (p.nightGold === true || (p.nightGold === undefined && p.medal === 'gold' && p.completedNight)),
  )
}

// Fresh per-outing counters. Unlocked achievement IDs persist across outings in
// storage, but the *progress* toward each achievement restarts every session so
// it must be genuinely re-earned through play.
function freshSession() {
  return {
    swings: 0, air: 0, speed: 0, combo: 0,
    boosts: 0, updrafts: 0, photos: 0,
    districts: 0, nightGold: 0, campaignGold: 0,
  }
}

export function createAchievements({ onUnlock } = {}) {
  const unlocked = new Set(getUnlocked())
  const queue = []
  let activeToast = null
  let toastTimer = 0
  let districtsSeen = new Set(['summit'])
  let session = freshSession()

  const toast = document.createElement('div')
  toast.id = 'tartan-toast'
  toast.dir = 'rtl'
  toast.setAttribute('role', 'status')
  toast.setAttribute('aria-live', 'polite')
  document.body.append(toast)

  function showNext() {
    if (activeToast || !queue.length) return
    activeToast = queue.shift()
    toast.innerHTML = `<span class="t-ico">${activeToast.icon}</span><div><small>دستاورد</small><b>${activeToast.title}</b></div>`
    toast.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toast.classList.remove('show')
      setTimeout(() => { activeToast = null; showNext() }, 280)
    }, 2400)
  }

  function unlock(id) {
    if (unlocked.has(id)) return false
    const item = ACHIEVEMENTS.find(a => a.id === id)
    if (!item) return false
    unlocked.add(id)
    storage.set('achievements', [...unlocked])
    queue.push(item)
    showNext()
    onUnlock?.(item)
    return true
  }

  // Re-evaluate every achievement against the current outing's counters.
  function evaluate() {
    for (const a of ACHIEVEMENTS) {
      if (unlocked.has(a.id)) continue
      const v = session[a.stat] || 0
      if (v >= a.goal) unlock(a.id)
    }
  }

  function noteDistrict(id) {
    if (!id) return
    districtsSeen.add(id)
    storage.set('districtsSeen', [...districtsSeen])
    session.districts = districtsSeen.size
    evaluate()
  }

  function noteBoost() {
    session.boosts++
    evaluate()
  }

  function noteUpdraft() {
    session.updrafts++
    evaluate()
  }

  function notePhoto(capturedCount = 0, totalCount = 6) {
    session.photos = Math.max(session.photos, capturedCount)
    if (totalCount > 0 && capturedCount >= totalCount) evaluate()
  }

  function noteMissionComplete({ completedNight = false, medal = '' } = {}) {
    if ((completedNight && medal === 'gold') || hasNightGold()) session.nightGold = 1
    if (countCompletedMissions() >= MISSIONS.length && countGoldMedals() >= MISSIONS.length) session.campaignGold = 1
    evaluate()
  }

  // `s` is the per-flight snapshot from the acrobatics system:
  //   swings (this flight) · comboPoints (this flight) · maxSpeed (this flight) · airTime (this flight)
  function noteStats(s = {}) {
    if (s.swings) session.swings += s.swings
    if (s.airTime) session.air += s.airTime
    if (s.maxSpeed) session.speed = Math.max(session.speed, s.maxSpeed)
    if (s.comboPoints) session.combo = Math.max(session.combo, s.comboPoints)
    if (s.raceDone) noteMissionComplete({ completedNight: s.completedNight })
    evaluate()
  }

  return {
    unlock,
    noteDistrict,
    noteBoost,
    noteUpdraft,
    notePhoto,
    noteMissionComplete,
    noteStats,
    count: () => unlocked.size,
    has: id => unlocked.has(id),
    // Called when (re)entering the game: keep unlocked IDs, restart this
    // outing's progress from zero so achievements are earned, not inherited.
    reload() {
      unlocked.clear()
      for (const id of getUnlocked()) unlocked.add(id)
      districtsSeen = new Set(Array.isArray(storage.get('districtsSeen')) ? storage.get('districtsSeen') : ['summit'])
      session = freshSession()
    },
    dispose() {
      clearTimeout(toastTimer)
      toast.remove()
    },
  }
}
