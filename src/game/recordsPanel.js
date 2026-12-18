// Self-contained RTL Persian Records & Achievements panel rendered inside the pause dialog.
import { storage } from './storage.js'
import { ACHIEVEMENTS } from './achievements.js'

export const faDigits = n => Math.round(n).toLocaleString('fa-IR')

export const fmtTime = s => {
  const mins = Math.floor(s / 60)
  const secs = (s % 60).toFixed(2).padStart(5, '0')
  return `${mins > 0 ? faDigits(mins) + ':' : ''}${secs.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} ثانیه`
}

export function renderLocalRecords(host, achievements, back) {
  host.dir = 'rtl'
  host.innerHTML = ''
  let tab = 'stats'

  const h2 = document.createElement('h2')
  h2.textContent = 'کارنامه و دستاوردها'

  const tabs = document.createElement('div')
  tabs.className = 'rec-tabs'
  const bStats = document.createElement('button')
  bStats.type = 'button'
  bStats.textContent = 'آمار و رکوردها'
  const bAch = document.createElement('button')
  bAch.type = 'button'
  bAch.textContent = `دستاوردها (${faDigits(achievements.count())}/${faDigits(ACHIEVEMENTS.length)})`
  tabs.append(bStats, bAch)

  const body = document.createElement('div')

  function paint() {
    bStats.setAttribute('aria-pressed', String(tab === 'stats'))
    bAch.setAttribute('aria-pressed', String(tab === 'ach'))
    body.innerHTML = ''
    if (tab === 'stats') {
      const stats = document.createElement('div')
      stats.className = 'records-stats'
      const items = [
        [faDigits(storage.get('bestTrickPoints') || 0), 'بیشترین امتیاز کمبو'],
        [faDigits(storage.get('maxSpeedKmh') || 0) + ' ک‌م/س', 'حداکثر سرعت'],
        [faDigits(storage.get('totalSwings') || 0), 'مجموع تارافکنی'],
        [faDigits(Math.round(storage.get('totalAirTime') || 0)) + ' ثانیه', 'زمان پرواز هوایی'],
        [faDigits((storage.get('photoChallenges') || []).length) + '/۶', 'عکاسی نمادهای تهران'],
        [faDigits(storage.get('photoPoints') || 0), 'امتیاز چالش عکاسی'],
      ]
      for (const [val, label] of items) {
        const box = document.createElement('div')
        box.className = 'rec-box'
        box.innerHTML = `<b>${val}</b><small>${label}</small>`
        stats.append(box)
      }
      const sub = document.createElement('p')
      sub.style.cssText = 'margin:8px 0 4px;font-size:12px;font-weight:700;color:#b8c7d9'
      sub.textContent = '۱۰ رکورد برتر مسیر طلوع (ذخیره محلی):'
      const list = document.createElement('ol')
      list.className = 'rec-list'
      const runs = storage.get('runs') || []
      if (!runs.length) {
        const empty = document.createElement('li')
        empty.textContent = 'هنوز مسابقه‌ای کامل نکرده‌اید!'
        list.append(empty)
      } else {
        runs.forEach((run, i) => {
          const li = document.createElement('li')
          li.innerHTML = `<span>#${faDigits(i + 1)} · مسیر طلوع</span><strong style="color:#46e0d4">${fmtTime(run.time)}</strong>`
          list.append(li)
        })
      }
      body.append(stats, sub, list)
    } else {
      const grid = document.createElement('div')
      grid.className = 'ach-list'
      for (const a of ACHIEVEMENTS) {
        const done = achievements.has(a.id)
        const card = document.createElement('div')
        card.className = 'ach-item' + (done ? ' done' : '')
        card.innerHTML = `<span class="ach-ico">${a.icon}</span><div><b>${a.title}</b><small>${a.desc}</small></div><em>${done ? '✓' : '○'}</em>`
        grid.append(card)
      }
      body.append(grid)
    }
  }

  bStats.addEventListener('click', () => { tab = 'stats'; paint() })
  bAch.addEventListener('click', () => { tab = 'ach'; paint() })

  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'panel-back'
  close.textContent = 'بازگشت'
  close.addEventListener('click', back)

  paint()
  host.append(h2, tabs, body, close)
}
