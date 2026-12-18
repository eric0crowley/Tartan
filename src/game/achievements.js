// Principled, skill-based achievements for «تارتن: طلوعی جدید».
// Earned thresholds prevent accidental pops in the first minute and reward
// genuine mastery across web-swinging, thermal updrafts, photography & gold medals.
import { storage } from './storage.js'
import { countCompletedMissions, countGoldMedals, loadMissionProgress, MISSIONS } from './missions.js'

export const ACHIEVEMENTS = [
  { id: 'web_150', title: 'تارن‌کار چیره‌دست', desc: '۱۵۰ تارافکنی موفق در میان برج‌های تهران', icon: '🕸️' },
  { id: 'speed_240', title: 'بادشکن صوتی', desc: 'رسیدن به سرعت ۲۴۰ کیلومتر بر ساعت در پرواز', icon: '⚡' },
  { id: 'combo_12000', title: 'زنجیره‌ی بی‌نقص', desc: 'ثبت کمبوی ۱۲٬۰۰۰ امتیازی در یک پرواز پیوسته', icon: '🔥' },
  { id: 'boost_60', title: 'نبض طلوع', desc: '۶۰ بار استفاده از جهش سرعتی تارتن', icon: '🚀' },
  { id: 'air_600', title: 'پادشاه آسمان', desc: '۶۰۰ ثانیه (۱۰ دقیقه) مجموع پرواز در هوا', icon: '🌤️' },
  { id: 'updraft_10', title: 'سوارکار باد', desc: '۱۰ بار صعود با جریان‌های باد گرم تهران', icon: '🌀' },
  { id: 'photo_all', title: 'عکاس بام تهران', desc: 'ثبت هر ۶ نماد اصلی تهران در چالش عکاسی', icon: '📸' },
  { id: 'night_gold', title: 'سایه‌ی طلایی شب', desc: 'کسب مدال طلا در یک مرحله در شب نئونی', icon: '🌙' },
  { id: 'explorer_all', title: 'دیده‌بان شهر', desc: 'بازدید از تمام ۵ منطقه‌ی اصلی شهر', icon: '🧭' },
  { id: 'campaign_master', title: 'نگهبان تهران', desc: 'کسب مدال طلا در تمام ۶ مرحله‌ی کمپین', icon: '🏆' },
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

export function createAchievements({ onUnlock } = {}) {
  const unlocked = new Set(getUnlocked())
  const queue = []
  let activeToast = null
  let toastTimer = 0
  let districtsSeen = new Set(Array.isArray(storage.get('districtsSeen')) ? storage.get('districtsSeen') : ['summit'])
  let boostsUsed = Number(storage.get('totalBoosts') || 0)
  let updraftsUsed = Number(storage.get('totalUpdrafts') || 0)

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

  function noteDistrict(id) {
    if (!id) return
    districtsSeen.add(id)
    storage.set('districtsSeen', [...districtsSeen])
    if (districtsSeen.size >= 5) unlock('explorer_all')
  }

  function noteBoost() {
    boostsUsed++
    storage.set('totalBoosts', boostsUsed)
    if (boostsUsed >= 60) unlock('boost_60')
  }

  function noteUpdraft() {
    updraftsUsed++
    storage.set('totalUpdrafts', updraftsUsed)
    if (updraftsUsed >= 10) unlock('updraft_10')
  }

  function notePhoto(capturedCount = 0, totalCount = 6) {
    if (totalCount > 0 && capturedCount >= totalCount) unlock('photo_all')
  }

  function noteMissionComplete({ completedNight = false, medal = '' } = {}) {
    if ((completedNight && medal === 'gold') || hasNightGold()) unlock('night_gold')
    if (countCompletedMissions() >= MISSIONS.length && countGoldMedals() >= MISSIONS.length) {
      unlock('campaign_master')
    }
  }

  function noteStats({ speedKmh = 0, comboPoints = 0, raceDone = false, completedNight = false } = {}) {
    if ((storage.get('totalSwings') || 0) >= 150) unlock('web_150')
    if ((storage.get('totalAirTime') || 0) >= 600) unlock('air_600')
    if (speedKmh >= 240 || (storage.get('maxSpeedKmh') || 0) >= 240) unlock('speed_240')
    if (comboPoints >= 12000 || (storage.get('bestTrickPoints') || 0) >= 12000) unlock('combo_12000')
    if (raceDone) noteMissionComplete({ completedNight })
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
    reload() {
      unlocked.clear()
      for (const id of getUnlocked()) unlocked.add(id)
      districtsSeen = new Set(Array.isArray(storage.get('districtsSeen')) ? storage.get('districtsSeen') : ['summit'])
      boostsUsed = Number(storage.get('totalBoosts') || 0)
      updraftsUsed = Number(storage.get('totalUpdrafts') || 0)
    },
    dispose() {
      clearTimeout(toastTimer)
      toast.remove()
    },
  }
}
