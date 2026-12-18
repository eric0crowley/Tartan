import { faBox } from '../../faType.js'
import {brush} from '../../borough/fresco/ink.js'

export function pens(c) {
  const tools=brush(c)
  function write(col,txt,x,y,w,h,g=1,gap=3,tilt=0) {
    faBox(c,txt,x,y,w,h,{ink:col,weight:g<2?600:900,slant:-tilt*.43})
  }
  function arc(col,x,y,r,g,a=0,b=Math.PI*2) {
    c.strokeStyle=col
    c.lineWidth=g
    c.beginPath()
    c.arc(x,y,r,a,b)
    c.stroke()
  }
  function ring(col,x,y,w,h,g=1){
    c.strokeStyle=col
    c.lineWidth=g
    c.strokeRect(x,y,w,h)
  }
  function stripes(col,x,y,w,h,n,skew=0) {
    c.save()
    c.beginPath()
    for(let i=0;i<n;i++){
      c.moveTo(x,y+i*h/n)
      c.lineTo(x+w,y+i*h/n+skew)
    }
    c.strokeStyle=col
    c.lineWidth=h/(n*2.5)
    c.stroke()
    c.restore()
  }
  return {...tools,write,arc,ring,stripes}
}
