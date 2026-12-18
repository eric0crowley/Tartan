import { faBox } from '../faType.js'
// Paint and stickers the car wash missed.
function shape(c, curve, style, width, ink) {
  const path = new Path2D(curve)
  if (width) { c.lineWidth = width; c.strokeStyle = ink; c.stroke(path) }
  if (style) { c.fillStyle = style; c.fill(path) }
}

function bubble(c, index) {
  const [x, size, accent, fill] = [
    [5.4, 1, '#ff7488', '#bfb3d4'], [-5.5, .83, '#f7cf5e', '#84ccd1'],
    [0, 1, '', ''], [-5.6, 1.2, '#90e7b4', '#8995d5'],
    [0, 1, '', ''], [4.5, .78, '#eca75a', '#ec9588']
  ][index]
  if (!size || !accent) return
  c.save()
  c.translate(x, 1.24)
  c.transform(size, -.03 * size, -.15, -size, 0, 0)
  c.lineJoin = 'round'
  const label=index===1||index===3?'رنگ':'کوچه'
  c.scale(1,-1)
  faBox(c,label,-1.42,-.43,2.79,.98,{ink:'#28233c',stroke:accent,line:.18,slant:-.19})
  faBox(c,label,-1.40,-.48,2.79,.96,{ink:fill,stroke:'#28233c',line:.065,slant:-.19})
  c.scale(1,-1)
  shape(c, 'M1.02-.67L1.16-.48L1.36-.62L1.31-.46L1.54-.47L1.26-.35', null, .041, accent)
  shape(c, 'M-1.45-.16L-1.56-.26L-1.58-.1L-1.78-.01L-1.62.03L-1.69.14L-1.49.09', accent)
  c.restore()
}

export function graffiti(c, index) {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.globalAlpha = .84
  bubble(c, index)
  for (let n = 0; n < 2; n++) {
    c.save()
    const x = n ? 2.9 - index * .8 : index % 2 ? -8.71 : 8.75
    c.translate(x, n ? 1.08 : 2.75)
    c.transform(.7, n ? .18 : -.31, .32, -.68, 0, 0)
    const color = n ? '#20172c' : index % 2 ? '#f8ede1' : '#eb5362'
    shape(c, 'M-.32-.24Q-.14-.28-.02-.24 M-.24-.12 Q.01-.27-.08-.13 L-.31.09 Q-.42.29-.09.19 L.17.16 M-.22-.06L.07.06 M-.06-.05 Q.03-.27.02.1 Q0-.17.12-.14L.07.07 M.23-.21L.12.04L.29-.14L.27.06 M-.09.21Q.18.23.34.14 M.3-.25L.33-.34 M.34-.2L.42-.25', null, .022, color)
    c.restore()
  }
  c.restore()
}
