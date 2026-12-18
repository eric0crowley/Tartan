// Round-shouldered sign painter's gothic (numeric badges) + RTL Persian Vazirmatn
// localization so all 200+ building/shop/poster signs render authentically in Persian.
import { faBox } from '../../faType.js'

export function caps(c,word,x,y,w,h,color,tracking=9,rake=0,keyline=0) {
  faBox(c,word,x,y,w,h,{ink:keyline?false:color,stroke:keyline?color:undefined,line:Math.max(1,keyline*h/100),slant:-rake*.42})
}

export function ink(c, color, d, weight = 0) {
  if (weight) {
    c.lineWidth = weight
    c.strokeStyle = color
    c.stroke(new Path2D(d))
  } else {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
}

export function oval(c, color, x, y, rx, ry = rx, tilt = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, 6.284)
  c.fill()
}

export function rect(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
