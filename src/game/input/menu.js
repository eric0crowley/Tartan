// Clean Persian-native pause menu markup for «تارتن: طلوعی جدید».
import { icon } from './ink.js'

export const key = text => '<kbd>' + text + '</kbd>'
const button = (action, label, glyph, code = '') => `
  <button data-do="${action}" type="button"${code ? ` aria-keyshortcuts="${code === 'Esc' ? 'Escape' : code}"` : ''}>
    ${icon(glyph)}<span>${label}</span>${code ? key(code) : ''}
  </button>`

const onOff = (field, on, off) => s => s[field]
  ? { on: true, value: 'روشن', icon: on }
  : { on: false, value: 'خاموش', icon: off }

const tierLabel = q => q === 'high' ? 'بالا' : q === 'low' ? 'سبک' : 'خودکار'

export const SETTINGS = [
  { do: 'toggleSound', name: 'صدا', show: onOff('sound', 'sound', 'muted') },
  {
    do: 'toggleNight', name: 'زمان آسمان', choice: true,
    show: s => {
      const lbl = s.timeLabel || (s.night ? 'شب' : 'غروب')
      return { on: !!s.night, value: lbl, icon: s.night ? 'moon' : 'sun' }
    },
  },
  {
    do: 'quality', name: 'گرافیک', choice: true,
    show: s => ({ value: tierLabel(s.quality || 'auto'), icon: 'gauge' }),
  },
  { do: 'toggleComfort', name: 'کاهش حرکت دوربین', label: 'کاهش حرکت دوربین', show: onOff('comfort', 'manual', 'auto') },
  {
    do: 'toggleAssist', name: 'دوربین', label: 'کمک دوربین', only: ['touch'],
    show: s => s.assist ? { on: true, value: 'فعال', icon: 'auto' } : { on: false, value: 'دستی', icon: 'manual' },
  },
  {
    do: 'toggleHaptics', name: 'لرزش', label: 'بازخورد لمسی', only: ['touch', 'controller'],
    able: (device, mode) => mode === 'touch' ? device.pulse : device.rumble,
    show: onOff('haptics', 'pulse', 'still'),
  },
  {
    do: 'fullscreen', name: 'تمام‌صفحه', only: ['keys', 'controller'],
    able: device => device.fullscreen,
    show: onOff('fullscreen', 'full', 'full'),
  },
]

export const spoken = (entry, look) =>
  (entry.label || entry.name) + ('on' in look && !entry.choice ? '' : ': ' + look.value)

export const offered = (entry, mode, device = {}) =>
  (!entry.only || entry.only.includes(mode)) && (!entry.able || !!entry.able(device, mode))

export function setting(entry, state, device = {}, mode = 'touch') {
  const look = entry.show(state)
  const kind = entry.choice ? 'choice' : 'switch'
  const hidden = offered(entry, mode, device) ? '' : ' hidden'
  const pressed = 'on' in look ? ` aria-pressed="${look.on}"` : ''
  return `<button data-do="${entry.do}" type="button" class="${kind}"${pressed} aria-label="${spoken(entry, look)}"${hidden}>` +
    `${icon(look.icon)}<span>${entry.name}</span><b>${look.value}</b></button>`
}

export function markup({ state = {}, device = {}, mode = 'touch' } = {}) {
  return `
        <header>
          <h2 id="pause-title">توقف</h2>
          ${button('resume', 'ادامه بازی', 'play', 'Esc')}
        </header>
        <div class="actions">
          ${button('missionsMenu', 'مراحل بازی', 'trophy')}
          ${button('saveMenu', 'ذخیره / بارگذاری', 'save')}
          ${button('board', 'کارنامه', 'trophy', 'Tab')}
          ${button('reset', 'شروع از قله', 'reset', 'R')}
          ${button('mainMenu', 'منوی اصلی', 'home')}
        </div>
        <div class="warp-strip" role="group" aria-label="سفر سریع در شهر">
          <span>سفر سریع (بام‌های شهر):</span>
          <button type="button" data-do="warpWest">بام‌های غرب</button>
          <button type="button" data-do="warpHeart">قلب کلان‌شهر</button>
          <button type="button" data-do="warpMidtown">بلوار مرتفع</button>
          <button type="button" data-do="warpFarbank">آن‌سوی پل</button>
          <button type="button" data-do="hudEditor">چیدمان HUD موبایل</button>
          <button type="button" data-do="photoMode">حالت عکاسی</button>
        </div>
        <div class="settings" role="group" aria-label="تنظیمات">
          ${SETTINGS.map(entry => setting(entry, state, device, mode)).join('\n          ')}
        </div>
        <p class="credit">تارتن: طلوعی جدید · نسخه اختصاصی موبایل</p>`
}
