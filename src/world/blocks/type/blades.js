import { caps, ink, oval, rect } from './letter.js'
import { FA_FONT } from '../../faType.js'

// Letter glass and border, enamel and painted returns.
export const blades = [
  ['استخر', '#92fff6', '#4eb3b8', '#23243d', '#366076'],
  ['مهتاب', '#ffbc65', '#c6845a', '#421e36', '#7d4a50'],
  ['کتاب','#ffeed6', '#eba46f', '#9c3835', '#803735'],
  ['داروخانه','#aaeedd', '#6bc6b0', '#174543', '#38665d'],
  ['گرمابه','#86def8', '#7fadc9', '#2b2e54', '#4f5b80'],
  ['غذاسرا','#ff6654', '#db5548', '#202744', '#664459'],
  ['رادیو','#ffce67', '#f29246', '#91342c', '#85402f'],
  ['هتل','#ff7057', '#ca4248', '#412138', '#7d3441']
]

function crest(c, i, glass, paint) {
  switch (i) {
    case 0:
      oval(c,'#141329',50,65,41)
      oval(c,glass,50,65,28)
      caps(c,'8',36,44,28,42,paint)
      ink(c,'#c8bdaa','M17 63Q21 40 40 33Q24 43 17 63')
      break
    case 1:
      ink(c, glass,'M68 23C28 43 47 99 85 86C47 128 3 87 18 47Q28 21 68 23')
      ink(c, glass,'M67 31Q70 50 83 51Q70 53 67 71Q64 53 49 51Q64 49 67 31')
      break
    case 2:
      ink(c, glass, 'M8 41V99L46 103L50 108L55 103L92 99V41M16 32L46 42V91L16 83ZM84 32L54 42V91L84 83Z')
      ink(c, paint, 'M13 40L13 87L49 96L86 87V39', 4)
      break
    case 3:
      ink(c, glass,'M11 49H35V23H65V49H89V80H65V106H35V80H11Z')
      break
    case 4:
      ink(c,glass,'M46 25L59 18V50L46 56ZM27 38L40 30V60L27 66ZM65 16L78 10V39L65 47')
      ink(c,glass,'M12 83C31 53 63 96 88 63M12 104C31 74 63 117 88 84',7)
      break
    case 5:
      ink(c,glass,'M13 57H74Q72 91 47 98Q19 98 13 57M11 103H85M74 65C92 59 91 84 64 82M37 49C56 34 21 33 41 17M54 49C73 34 38 33 58 17',5)
      break
    case 6:
      ink(c,glass,'M57 12L32 67H49L39 113L69 54H53Z')
      ink(c,glass,'M21 37Q6 61 18 78M78 45Q93 63 80 84',6)
      break
    case 7:
      oval(c,glass,50,40,25)
      oval(c,paint,50,40,14)
      ink(c,glass,'M44 58H56V78H71V88H56V94H73V104H44Z')
  }
}

export function bladeFace(c, i) {
  const [name,glass,edge,paint] = blades[i]
  rect(c,paint,0,0,100,540)
  c.lineJoin = c.lineCap = 'round'
  const height = 384 / name.length
  rect(c,edge,8,117,84,4)
  if (i % 3) {
    rect(c,edge,3,4,3,531)
    rect(c,edge,94,4,3,531)
  }
  crest(c,i,glass,paint)
  c.save()
  c.translate(50, 322)
  c.rotate(-Math.PI / 2)
  c.direction = 'rtl'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const fs = name.length > 6 ? 62 : name.length > 4 ? 72 : 76
  c.font = `900 ${fs}px ${FA_FONT}`
  if (i === 1 || i === 5 || i === 7) {
    c.lineWidth = 7
    c.strokeStyle = '#772134'
    c.strokeText(name, 0, 0, 360)
  }
  c.fillStyle = glass
  c.shadowColor = glass
  c.shadowBlur = 10
  c.fillText(name, 0, 0, 360)
  c.restore()
  rect(c,edge,12,518,76,4)
  rect(c,edge,25,527,50,3)
}
