// 6-stage campaign for «تارتن: طلوعی جدید» reusing the native checkpoint/sphere engine
// and verified corridor/landmark coordinates (zero unverified walls or river traps).
import { rings as dawnLoop, start as dawnStart } from './routes/course.js'
import { storage } from './storage.js'

const S = 'sphere'
const STORE_KEY = 'missionProgress'

export const MISSIONS = [
  {
    id: 'first_drop',
    index: 1,
    title: 'گام اول',
    subtitle: 'سقوط از قله تا کنار رود',
    objective: 'از قله بپر و از ۵ دروازه‌ی طلوع عبور کن.',
    kind: 'race',
    timeMode: 'dawn',
    timeHours: 6.25,
    start: { x: 94, y: 460, z: 294, r: 16 },
    yaw: 0,
    pitch: 0.78,
    rings: [
      [53, 220, 240, 16, S],
      [53, 72, 60, 16, S],
      [53, 18, -120, 16, S],
      [253, 12, -207, 16, S],
      [463, 14, -120, 16, S],
    ],
    legs: [['سقوط آزاد', 1], ['ساحل طلوع', 4]],
    medals: { gold: 22, silver: 34, bronze: 52 },
    unlockedByDefault: true,
  },
  {
    id: 'bridge_dash',
    index: 2,
    title: 'عبور از پل',
    subtitle: 'پرواز سرعتی بر فراز آب',
    objective: 'با سرعت بالا از روی و زیر پل بزرگ عبور کن.',
    kind: 'race',
    timeMode: 'day',
    timeHours: 13.0,
    start: { x: 53, y: 92, z: -120, r: 18 },
    yaw: -0.35,
    pitch: 0.35,
    autoAir: true,
    rings: [
      [43, 28, -240, 15, S],
      [43, -4, -329, 15, S],
      [139, -4, -350, 15, S],
      [188, 26, -412, 15, S],
      [219, 44, -464, 15, S],
      [444, 18, -685, 16, S],
    ],
    legs: [['ورودی پل', 1], ['وسط دهانه', 3], ['کرانه‌ی مقابل', 5]],
    medals: { gold: 26, silver: 38, bronze: 56 },
    unlockedByDefault: true,
  },
  {
    id: 'sunset_flow',
    index: 3,
    title: 'سایه‌ی غروب',
    subtitle: 'تاب‌خوردن هماهنگ در میان برج‌ها',
    objective: '۷ دروازه را رد کن و حداقل ۱۵۰۰ امتیاز کمبو بساز.',
    kind: 'combo',
    minCombo: 1500,
    timeMode: 'sunset',
    timeHours: 17.7,
    start: { x: -193, y: 112, z: 109, r: 18 },
    yaw: -1.1,
    pitch: 0.25,
    autoAir: true,
    rings: [
      [-193, 51, 109, 15, S],
      [-193, 18, 257, 15, S],
      [-29, 54, 331, 15, S],
      [135, 16, 405, 15, S],
      [299, 56, 405, 15, S],
      [463, 36, 306, 15, S],
      [463, 34, 132, 16, S],
    ],
    legs: [['بام‌های غرب', 2], ['بلوار مرتفع', 4], ['قلب شهر', 6]],
    medals: { gold: 34, silver: 48, bronze: 68 },
    requires: 'first_drop',
  },
  {
    id: 'neon_night',
    index: 4,
    title: 'شب بی‌خواب',
    subtitle: 'دقت در ارتفاع میان نورهای شب',
    objective: '۹ حلقه‌ی پر‌فرازونشیب را در شب نئونی کامل کن.',
    kind: 'race',
    timeMode: 'night',
    timeHours: 22.5,
    start: { x: 463, y: 98, z: 132, r: 18 },
    yaw: 0.72,
    pitch: 0.28,
    autoAir: true,
    rings: [
      [463, 34, 306, 14, S],
      [299, 54, 405, 14, S],
      [135, 4, 405, 14, S],
      [-29, 54, 331, 14, S],
      [-193, 4, 257, 14, S],
      [-193, 54, 109, 14, S],
      [-193, 34, -42, 14, S],
      [-120, 32, -190, 14, S],
      [43, 8, -329, 15, S],
    ],
    legs: [['برج‌های شرق', 2], ['خیابان تاریک', 5], ['گذرگاه پل', 8]],
    medals: { gold: 42, silver: 58, bronze: 84 },
    requires: 'bridge_dash',
  },
  {
    id: 'sky_courier',
    index: 5,
    title: 'پیک هوایی',
    subtitle: 'شمارش معکوس میان ۴ منطقه',
    objective: 'پیش از پایان زمان، به ۶ پیام‌رسان برس (+۱۸ ثانیه برای هر هدف).',
    kind: 'countdown',
    countdown: 44,
    bonusSec: 18,
    timeMode: 'sunset',
    timeHours: 18.6,
    start: { x: 94, y: 460, z: 294, r: 16 },
    yaw: 0,
    pitch: 0.75,
    rings: [
      [53, 220, 240, 16, S],
      [463, 55, 132, 17, S],
      [299, 76, 405, 17, S],
      [-193, 76, 109, 17, S],
      [139, 18, -350, 17, S],
      [444, 26, -685, 18, S],
    ],
    legs: [['دریافت پیام', 0], ['چهارگوشه شهر', 3], ['تحویل نهایی', 5]],
    medals: { gold: 46, silver: 24, bronze: 1 },
    requires: 'sunset_flow',
  },
  {
    id: 'dawn_trial',
    index: 6,
    title: 'آزمون طلوع',
    subtitle: 'مسیر کامل ۱۷ حلقه‌ای شهر',
    objective: 'تمام ۱۷ حلقه‌ی اصلی شهر را در چرخه‌ی ۲۴ ساعته فتح کن.',
    kind: 'race',
    timeMode: 'auto',
    timeHours: 17.65,
    start: dawnStart,
    yaw: 0,
    pitch: 0.85,
    rings: dawnLoop,
    legs: [['سقوط از قله', 1], ['فراز رودخانه', 3], ['بام‌های غرب', 5], ['قلب کلان‌شهر', 11], ['پل بزرگ', dawnLoop.length - 1]],
    medals: { gold: 48, silver: 64, bronze: 90 },
    requires: 'neon_night',
  },
]

export const MEDAL_META = {
  gold: { label: 'طلا', icon: '🥇', color: '#ffd166' },
  silver: { label: 'نقره', icon: '🥈', color: '#d7e2ec' },
  bronze: { label: 'برنز', icon: '🥉', color: '#d99666' },
}

export function getMission(id) {
  return MISSIONS.find(m => m.id === id) || MISSIONS[0]
}

export function getNextMission(id) {
  const idx = MISSIONS.findIndex(m => m.id === id)
  return idx >= 0 && idx < MISSIONS.length - 1 ? MISSIONS[idx + 1] : null
}

export function loadMissionProgress() {
  const raw = storage.get(STORE_KEY)
  return raw && typeof raw === 'object' ? raw : {}
}

export function isMissionUnlocked(mission, progress = loadMissionProgress()) {
  if (mission.unlockedByDefault) return true
  if (!mission.requires) return true
  return !!progress[mission.requires]?.completed
}

export function computeMedal(mission, { elapsed, remaining = 0, metCombo = true }) {
  if (!metCombo) return 'bronze'
  if (mission.kind === 'countdown') {
    if (remaining >= mission.medals.gold) return 'gold'
    if (remaining >= mission.medals.silver) return 'silver'
    return 'bronze'
  }
  if (elapsed <= mission.medals.gold) return 'gold'
  if (elapsed <= mission.medals.silver) return 'silver'
  if (elapsed <= mission.medals.bronze) return 'bronze'
  return 'bronze'
}

const MEDAL_RANK = { bronze: 1, silver: 2, gold: 3 }

export function recordMissionResult(mission, { elapsed, remaining = 0, metCombo = true, completedNight = false }) {
  const progress = { ...loadMissionProgress() }
  const prev = progress[mission.id] || {}
  const medal = computeMedal(mission, { elapsed, remaining, metCombo })
  const betterTime = !prev.bestTime || elapsed < prev.bestTime
  const betterMedal = !prev.medal || (MEDAL_RANK[medal] || 0) > (MEDAL_RANK[prev.medal] || 0)
  progress[mission.id] = {
    completed: true,
    bestTime: betterTime ? Number(elapsed.toFixed(2)) : prev.bestTime,
    medal: betterMedal ? medal : prev.medal,
    completedNight: !!(prev.completedNight || completedNight),
    nightGold: !!(prev.nightGold || (completedNight && medal === 'gold')),
    attempts: (prev.attempts || 0) + 1,
  }
  storage.set(STORE_KEY, progress)
  return { medal, record: betterTime, entry: progress[mission.id], progress }
}

export function countCompletedMissions(progress = loadMissionProgress()) {
  return MISSIONS.filter(m => !!progress[m.id]?.completed).length
}

export function countGoldMedals(progress = loadMissionProgress()) {
  return MISSIONS.filter(m => progress[m.id]?.medal === 'gold').length
}
