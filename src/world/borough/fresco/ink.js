import { faBox } from '../../faType.js'

// Sign painters compose whole RTL lines; no letter tiles or isolated forms.
export function brush(c) {
  function path(col,d) {
    c.fillStyle=col
    c.fill(new Path2D(d),'evenodd')
  }
  function line(col,t,d) {
    c.strokeStyle=col
    c.lineWidth=t
    c.stroke(new Path2D(d))
  }
  function daub(col,x,y,a,b=a,tilt=0) {
    c.fillStyle=col
    c.beginPath()
    c.ellipse(x,y,a,b,tilt,0,Math.PI*2)
    c.fill()
  }
  function slab(col,x,y,w,h) {
    c.fillStyle=col
    c.fillRect(x,y,w,h)
  }
  function wash(x,y,dx,dy,...colors) {
    const g=c.createLinearGradient(x,y,x+dx,y+dy)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function type(col,word,x,y,w,h,space=1.5,italic=0) {
    faBox(c,word,x,y,w,h,{ink:col,slant:-italic*.43})
  }
  function turn(x,y,angle,scale=1) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(scale,scale)
  }
  function star(col,x,y,r,t=1) {
    turn(x,y,0,r)
    c.scale(t,1)
    path(col,'M-1 0Q0-.11 0-1Q.07-.08 1 0Q.04.06 0 1Q-.05.1-1 0')
    c.restore()
  }
  return {path,line,daub,slab,wash,type,turn,star}
}
