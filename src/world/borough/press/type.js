import { faMesh } from '../../faMesh.js'

// Match the old sign envelope; shape the complete inscription rather
// than giving each character a separate cabinet or a geometric placeholder.
export function word(b,text,x,y,z,h,paint,weight=.69,width=1,tracking=6.12) {
  if(!text)return
  const w=Math.max(h*.9,String(text).length*tracking*width*h*.12)
  faMesh(b,text,x,y,z,w,h*.82,paint,{weight:weight>.72?900:800})
}
