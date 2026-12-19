import { faBox } from '../../faType.js'
export function caps(c,word,x,y,w,h,color,pen=18,spacing=10,slope=0) {
  faBox(c,word,x,y,w,h,{ink:color,weight:pen<10?600:900,slant:-slope*.42})
}

export function path(c,color,contour,pen=0) {
  const p=new Path2D(contour)
  if (pen) {
    c.lineWidth=pen
    c.strokeStyle=color
    c.stroke(p)
  } else {
    c.fillStyle=color
    c.fill(p,'evenodd')
  }
}

export function dot(c,color,x,y,rx,ry=rx,tilt=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,tilt,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

export function rect(c,color,x,y,w,h) {
  c.fillStyle=color
  c.fillRect(x,y,w,h)
}

export function wash(c,x,y,w,h, ...colors) {
  const g=c.createLinearGradient(x,y,x+w,y+h)
  colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink))
  return g
}

export function glint(c,color,x,y,r) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  path(c,color,'M-1 0Q0-.04 0-1.6Q0-.04 1 0Q0 .04 0 1.6Q0 .04-1 0')
  c.restore()
}
