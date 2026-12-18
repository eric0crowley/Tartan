import { faBox } from '../../faType.js'
import {trades} from './lease.js'

export function lettering(c,text,x,y,w,h,paint,pen=1.52,tracking=2.9,tilt=0) {
  faBox(c,text,x-w/2,y-h/2,w,h,{ink:paint,weight:pen<1.4?700:900,slant:-tilt*.52})
}

function brush(c,text,ink) {
  faBox(c,text,23,12,211,29,{ink,weight:800,slant:-.23})
}

// The three ink separations hold unrelated signs. Every letter remains
// tintable in the shader, including the lifted gold edge and dark keyline.
export function marquees(c) {
  c.fillStyle='#000'
  c.fillRect(0,768,1024,384)
  c.save()
  c.globalCompositeOperation='lighter'
  for (let i=0;i<96;i++) {
    const k=i%32
    const ink=['#f00','#0f0','#00f'][Math.floor(i/32)]
    const id=Math.floor(i/6), title=trades[id][1+i%6]
    const fine=id===7||id===9||id===11||id===13||id===15
    const tilt=(i%7===1 || i%7===5)&&!fine?.166:0
    const pen=fine?1.12:[1.55,2.12,1.51,1.87,2.03,1.74][i%6]
    const track=fine?4.4:pen+.96
    const w=Math.min(213,title.length*(fine?22:23))
    c.save()
    c.translate(256*(k%4),768+48*Math.floor(k/4))
    const swash=(id<5 || id===12 || id===15) && i%3!==1
    if (swash) brush(c,title,ink)
    else if (id===6 || id===5 || id===14) {
      lettering(c,title,128,24,w*.88,31,ink,2.1,3.5,tilt)
      c.fillStyle=ink
      for(let j=0;j<3;j++) {
        c.fillRect(10,17+j*6,13+j*1.5,2.4)
        c.fillRect(246,17+j*6,-13-j*1.5,2.4)
      }
    } else lettering(c,title,128,24,w,fine?24:28,ink,pen,track,tilt)
    if (!swash && w<196 && id!==6 && id!==5 && id!==14) {
      c.fillStyle=ink
      for (const x of [21,235]) {
        c.save()
        c.translate(x,24)
        c.rotate(Math.PI*.25)
        c.fillRect(-3,-3,6,6)
        c.restore()
      }
    }
    c.restore()
  }
  c.restore()
}
