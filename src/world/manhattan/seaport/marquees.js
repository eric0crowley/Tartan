import * as THREE from 'three'
import {cherry, gold, iron, lamp, local, margin, plate, roundel, shell, soot, strip, tin, wine} from './metal.js'
import {mountNeonSign, faText} from '../../faType.js'

export function billboard(p,m,word,w,h){
  const {x,top}=m,z=m.z+m.d/2-1.9
  const lark=word==='LARK'
  const frame=lark?wine:{kind:'paint',color:0x254458}
  const letters=lark?{color:0xff4271,kind:'light',glow:1.16}:
    {color:0xffb572,kind:'light',glow:1.14}
  const legs=[-w*.404,0,w*.404]
  const y=top+1.73+h*.5, line=h*.092
  m.mural=false
  margin(m,x,z-1.75,w+.8,5.7)
  p.solid(x,y,z,w,h,.53)
  for(const u of legs)p.solid(x+u,top+.87,z-.23,.28,1.74,.28,{grip:false})
  local(p,x,y,z,0,Infinity,b=>{
    b.box(0,0,0,w,h,.53,frame)
    for(const u of legs)plate(b,u,(-h-1.73)*.5,-.23,.33,1.73,iron)
    plate(b,0,-h*.43,.66,w-.38,.17,lark?cherry:gold)
  })
  mountNeonSign(p.scene, {
    THREE, x: p.x + x, y, z: p.z + z + 0.56, w: w * 0.96, h: h * 0.92,
    text: faText(word),
    bg: lark ? '#541e36' : '#1f3b4f',
    ink: lark ? '#ff5c84' : '#ffcf8f',
    border: lark ? '#ff3658' : '#d99152',
    vertical: false,
  })
  local(p,x,y,z,0,190,b=>{
    for(const u of legs) {
      b.box(u,-1.03,-.4,.23,h+1.8,.26,iron)
      b.beam([u,-h*.5-1.68,-4.2],[u,h*.35,-.47],.13,.16,iron)
      b.box(u,-h*.5-1.65,-2.29,.28,.16,4.18,iron)
    }
    for(const s of [-1,1])b.box(0,s*(h*.5-.08),.071,w+.18,.19,1.02,lark?tin:gold)
    b.box(0,-h*.5-1.06,-1.17,w-.4,.14,1.66,iron)
    plate(b,0,h*.424,.424,w-.64,.072,lark?gold:tin)
  })
  p.solid(x,y-h*.5-1.06,z-1.17,w-.4,.14,1.66,{grip:false})
  local(p,x,y,z,0,70,b=>{
    const n=Math.round(w/1.88)
    for(let j=0;j<=n;j++){
      const u=(j/n-.5)*(w-.17)
      b.box(u,0,-.35,.084,h-.27,.16,iron)
      if(j%3===1)b.box(u,-h*.35,-.47,.63,.44,.22,soot)
    }
    for(const v of [-.5,-.06,.4])b.box(0,h*v,-.48,w-.15,.072,.09,tin)
    // Power leads along the service walk, with a little slack.
    for(let j=0;j<2;j++){
      let from=[legs[j],-.3*h,-.56]
      for(let i=1;i<=6;i++){
        const to=[legs[j]+(legs[j+1]-legs[j])*i/6,-.3*h-.61*Math.sin(i*Math.PI/6),-.56]
        strip(b,from[0],from[1],to[0],to[1],-.56,.046,soot)
        from=to
      }
    }
  })
}

// Applied to the central masonry stair shaft. The arch of little bulbs
// runs on after the hotel name, all the way up to the lantern.
export function hotel(p,m) {
  const x=m.x, z=m.z+m.d*.5
  const w=m.w*.81, h=Math.min(38,m.top+8), y=m.top-h*.5-4.4
  const ink={color:0xffae70,kind:'light',glow:1.26}
  m.faces[0].face=false
  m.mural=false
  m.trim=false
  p.solid(x,y,z+.42,w,h,.84)
  local(p,x,y,z,0,Infinity,b=>{
    b.box(0,0,.42,w,h,.84,wine)
    plate(b,-w*.47,0,1.28,.31,h-.11,cherry)
    plate(b,0,h*.49,1.29,w+.96,.54,cherry)
    plate(b,0,-h*.49,1.29,w+.96,.54,cherry)
  })
  mountNeonSign(p.scene, {
    THREE, x: p.x + x, y, z: p.z + z + 1.08, w: w * 0.88, h: h * 0.94,
    text: 'هتل', bg: '#5a1e38', ink: '#ffbe8f', border: '#ff3658', vertical: true,
  })
  local(p,x,y,z,0,190,b=>{
    for(const s of [-1,1]){
      b.box(w*s*.496,0,.55,.18,h,.97,iron)
      b.box(0,h*.5*s,.648,w+.71,.28,1.3,gold)
      plate(b,w*.44*s,0,.97,.15,h-.8,gold)
    }
    roundel(b,0,h*.5+1.79,.32,1.49,0,soot)
    roundel(b,0,h*.5+1.79,.55,1.39,1.18,gold)
    for(let i=0;i<8;i++) {
      const a=i*Math.PI*.25,s=Math.sin(a),c=Math.cos(a)
      strip(b,s*.2,h*.5+1.79+c*.2,s*(i%2?.64:1.12),h*.5+1.79+c*(i%2?.64:1.12),.63,.15,ink)
    }
    // Ribs of pilasters below the cabinet down to the entrance.
    const base=-14.14-y,rise=-h*.5-base
    for(const k of [-1,0,1])b.box(k*.92,base+rise*.5,.11,.34,rise,.32,shell)
  })
  local(p,x,y,z,0,70,b=>{
    for(let i=0;i<38;i++)plate(b,w*.44,h*.93*(i/37-.5),1.07,.15,.195,i===9||i===11?soot:lamp)
  })
}
