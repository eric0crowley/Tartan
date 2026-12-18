import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { faText, faDigits, isPersian } from '../src/world/faType.js'
import { traceInk } from '../src/world/faMesh.js'

test('faText localizes rail stations, freight yard, spaced lettering, fares, and Tehran streets without Latin leaks', () => {
  const cases = [
    ['Bell Slip', 'گذر ناقوس'],
    ['Kiln Gardens', 'باغ کوره'],
    ['C A F É', 'کافه'],
    ['Exit', 'خروج'],
    ['Subway', 'مترو'],
    ['GO WEST', 'به سوی غرب'],
    ['WEST SLIP', 'گذر غرب'],
    ['F R U I T   ·   I C E   ·   C O L D   S T O R A G E', 'میوه · یخ · سردخانه'],
    ['W. S.   F. R. T.', 'باربری غرب'],
    ['BAY   3', 'سکوی ۳'],
    ['SLIP  7    /    RECEIVING', 'گذر ۷ · پذیرش بار'],
    ['LIGHT WT   55400', 'وزن خالی ۵۵۴۰۰'],
    ['LD LIMIT   97800', 'سقف بار ۹۷۸۰۰'],
    ['MAX GROSS       30,480  KG', 'وزن کل ۳۰,۴۸۰ کیلوگرم'],
    ['$3.00', '۳ تومان'],
    ['Tanner Av', 'بلوار دباغان'],
    ['Kingfisher Pl', 'بن‌بست ماهیخورک'],
    ['Sundial Pl', 'میدان ساعت'],
    ['CROSSFADE', 'رادیو شب'],
    ['CITY ARTS  .  7 PM', 'هنر شهر · ۱۹ شب'],
    ['B7', 'خ۷'],
    ['D I N E R', 'غذاسرا'],
    ['THE FISH HALL', 'تالار ماهی'],
    ['TODAY ON ICE', 'امروز روی یخ'],
    ['COMMUNITY  MUSIC  SCHOOL', 'آموزشگاه موسیقی محله'],
    ['F I S H   C O.', 'شرکت ماهی‌فروشی'],
    ['H E A V I N G   L I N E', 'طناب پرتابی مهار'],
    ['CAFÉ 12 ENTRANCE', 'ورودی کافهٔ ۱۲'],
    ['BUS ONLY', 'ویژهٔ اتوبوس'],
    ['MINUTE HAND', 'عقربهٔ دقیقه‌شمار'],
    ['42m', '۴۲ متر'],
    ['TARE 2200 KG', 'وزن خالی ۲۲۰۰ کیلوگرم'],
    ['HRS','ساعات کار'],
    ['POST','خبرنامه'],
    ['ICED','یخ‌زده'],
    ['CIDER','شربت سیب'],
    ['OPEN','باز'],
    ['COME IN','بفرمایید داخل'],
    ['PUSH','فشار دهید'],
  ]
  for (const [raw, expected] of cases) {
    const out = faText(raw)
    assert.equal(out, expected, `Expected "${raw}" -> "${expected}", got "${out}"`)
    assert.equal(/[\p{Script=Latin}0-9]/u.test(out), false, `Unexpected Latin leak in "${out}"`)
    assert.equal(isPersian(out), true, `Expected Persian script in "${out}"`)
  }
})

test('no raw cursive English SVG paths or 3D Latin stroke-alphabet tables remain in patched sign painters', () => {
  const shopLettering = readFileSync('src/world/blocks/shops/lettering.js', 'utf8')
  assert.equal(shopLettering.includes('جغد شب'), true)
  assert.equal(shopLettering.includes('مهتاب'), true)
  assert.equal(shopLettering.includes('M173 49C174'), false, 'old nightOwl SVG path must be removed')

  const marketLettering = readFileSync('src/world/uptown/market/lettering.js', 'utf8')
  assert.equal(marketLettering.includes('اسکیت شب'), true)
  assert.equal(marketLettering.includes('آوا'), true)

  const kilnsMarks = readFileSync('src/world/blocks/kilns/marks.js', 'utf8')
  assert.equal(kilnsMarks.includes('پیکا'), true)
  assert.equal(kilnsMarks.includes('M36 92 C7 32'), false, 'old cursive pica SVG path must be removed')

  const pressType = readFileSync('src/world/borough/press/type.js', 'utf8')
  assert.equal(pressType.includes('const glyphs ='), false, '3D Latin stroke table must be replaced')

  const motorsPaint = readFileSync('src/world/street/motors/paint.js', 'utf8')
  assert.equal(motorsPaint.includes('ایران · تهران'), true)
  assert.equal(motorsPaint.includes('faMeasure('), true)
  assert.equal(motorsPaint.includes("'NEW YORK'"), false)
})


test('mixed digit sets and already-localized signs keep their joined wording',()=>{
  assert.equal(faDigits('12 / ٣٤ / ۵۶'),'۱۲ / ۳۴ / ۵۶')
  assert.equal(faText('ایستگاه 203 · ۴۲ متر'),'ایستگاه ۲۰۳ · ۴۲ متر')
})

test('ink tracing keeps a separate dot and a transparent counter',()=>{
  const W=21, H=18, rgba=new Uint8Array(W*H*4)
  for(let y=2;y<15;y++)for(let x=1;x<14;x++){
    if(x>=4&&x<11&&y>=5&&y<12)continue
    rgba[(y*W+x)*4+3]=255
  }
  for(let y=4;y<7;y++)for(let x=16;x<19;x++)rgba[(y*W+x)*4+3]=255
  const shapes=traceInk(rgba,W,H)
  assert.equal(shapes.length,2)
  const outline=shapes.find(p=>p.holes.length)
  assert.equal(outline?.holes.length,1)
  assert.equal(outline.path.length,4)
  assert.equal(outline.holes[0].length,4)
})
