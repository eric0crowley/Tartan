// Hero suit presets for «تارتن: طلوعی جدید» (zero extra texture VRAM — GPU tint shader)
import { storage } from '../game/storage.js'

export const suits = [
  {
    id: 'tartan-dawn',
    name: 'تارتن طلوع',
    hint: 'فیروزه‌ای و برنز ایرانی',
    base: '#0e4f5c',
    accent: '#46e0d4',
    metal: '#c78c56',
    visor: '#f59e0b',
    web: [0.33, 1.15, 1.30],
    webAlt: [1.22, 1.16, 1.02],
  },
  {
    id: 'tartan-night',
    name: 'شب‌رو',
    hint: 'مشکی مات و نئون فیروزه‌ای',
    base: '#121626',
    accent: '#22f2e2',
    metal: '#3b4b6b',
    visor: '#38bdf8',
    web: [0.18, 1.48, 1.62],
    webAlt: [0.42, 1.18, 1.55],
  },
  {
    id: 'tartan-azure',
    name: 'کاشی لاجوردی',
    hint: 'لاجوردی، عاجی و طلایی',
    base: '#123a82',
    accent: '#38d9e8',
    metal: '#f0b958',
    visor: '#fef08a',
    web: [0.34, 0.96, 1.52],
    webAlt: [1.46, 1.14, 0.44],
  },
  {
    id: 'tartan-ember',
    name: 'آتش دماوند',
    hint: 'زرشکی، مس و طلای غروب',
    base: '#5c1428',
    accent: '#ff8a4c',
    metal: '#f3ba64',
    visor: '#ffd166',
    web: [1.48, 0.56, 0.24],
    webAlt: [1.56, 1.08, 0.36],
  },
]

export function readSuit() {
  const n = Number(storage.get('suit'))
  return Number.isInteger(n) && n >= 0 && n < suits.length ? n : 0
}

export function saveSuit(index) {
  const clamped = Math.max(0, Math.min(suits.length - 1, Math.trunc(Number(index) || 0)))
  storage.set('suit', clamped)
  return clamped
}

export function suitColor(index) {
  return suits[index]?.accent ?? suits[0].accent
}
