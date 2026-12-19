// Bent tubing and stencil silhouettes, drawn as strokes so even a small
// sign still reads as a brief stroke of coloured light across the windows.
import { CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { GLOW,PAINT } from './glass.js'
import { swatch } from './masonry.js'
import { faNeonCanvas, faText } from '../faType.js'

const neonTexCache = new Map()
function mountNeon(ctx, a, x, y, z, w, h, text, opts) {
  if (!ctx?.scene || typeof document === 'undefined') return
  const key = `${text}|${opts.bg}|${opts.ink}|${opts.border}|${opts.vertical ? 1 : 0}`
  let mat = neonTexCache.get(key)
  if (!mat) {
    const cw = opts.vertical ? 160 : 512
    const ch = opts.vertical ? 512 : 160
    const canvas = faNeonCanvas(text, cw, ch, opts)
    if (!canvas) return
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = 4
    mat = new MeshBasicMaterial({ map: tex, side: DoubleSide, fog: false, toneMapped: false })
    neonTexCache.set(key, mat)
  }
  const mesh = new Mesh(new PlaneGeometry(w, h), mat)
  const [wx, wy, wz] = a.p(x, y, z)
  mesh.position.set(wx, wy, wz)
  mesh.rotation.y = Math.atan2(a.s, a.c)
  mesh.name = `Neon:${text}`
  ctx.scene.add(mesh)
}

const ice=swatch(0x57dfdc,GLOW,0,0,.41,1.03)
const peach=swatch(0xf4a58b,GLOW,0,0,.55,1.03)
const rose=swatch(0xff3e7d,GLOW,0,0,.3,1.09)
const cream=swatch(0xffdea5,GLOW,0,0,.4,1.2)
const steel=swatch(0x302846)
const thistle=swatch(0x96537d,PAINT,.07,.19)
const plum=swatch(0x732e55,PAINT,.11,.26)
const green=swatch(0x1e4265,PAINT,.09,.3)

function marquee(ctx,a,w,d,y,word,mark,raised=true){
  const rise=Math.min(7.5,w*.94/Math.max(4,word.length))
  const z=d*.5+(raised?-1:2.2),h=rise+3.2
  if(raised){
    for(let j=-2;j<=2;j++){
      const x=j*w*.19
      a.stroke([x,y,z],[x,y+h+3,z],.61,steel)
      a.stroke([x,y,z-6],[x,y+h+1,z],.6,steel)
    }
    y+=2.4
  }
  a.panel(0,y,z,.87*w,h,mark===ice?green:plum)
  a.panel(0,y-.48,z+1,w,.65,steel)
  a.panel(0,y+h,z+1,w,.66,thistle)
  const hex = mark === ice ? '#57dfdc' : mark === rose ? '#ff3e7d' : '#ffdea5'
  const bg = mark === ice ? '#152e4a' : '#431a32'
  const border = mark === ice ? '#75f0ea' : '#f4a58b'
  mountNeon(ctx, a, 0, y + h * 0.5, z + 1.85, Math.max(12, w * 0.86), Math.max(6, h * 0.96), faText(word), { bg, ink: hex, border, vertical: false })
}

function hotel(ctx,a,w,d,h){
  const x=w*.39,z=d*.5+3
  a.mass(9,2,h-51,h-2.5,plum,x,z)
  a.panel(x-3.83,h-51,z+1.4,.92,48.7,rose)
  mountNeon(ctx, a, x + 0.35, h - 26.8, z + 2.8, 9.6, 46, 'هتل', { bg: '#3e1830', ink: '#ffbe8f', border: '#ff3e7d', vertical: true })
  a.stroke([x-5.6,h-3,z],[x+4.5,h-2.6,z],1.16,rose)
  a.stroke([x-3,h-54,z],[x+4,h-54.5,z],1.4,rose)
}

// A tired rooftop radio advert with two metal arcs still burning.
function radio(ctx,a,w,d,h){
  const z=d*.41
  for(const sign of [1,-1]){
    a.stroke([sign*9,h,z],[sign*5,h+15,z],.6,steel)
    for(let j=0;j<2;j++){
      let p
      const radius=5+j*4
      for(let i=-4;i<=4;i++){
        const angle=i*.23
        const u=sign*radius*Math.cos(angle),v=radius*Math.sin(angle)+h+15
        const pt=[u,v,z]
        if(p)a.stroke(p,pt,1,j?ice:rose)
        p=pt
      }
    }
  }
  a.stroke([0,h,z],[0,h+15,z],1.8,steel)
  a.stroke([0,h+14,z],[0,h+16,z],2.95,cream)
  marquee(ctx,a,w*.69,d,h,'RADIO',ice)
}

function suns(a,w,d,h){
  const z=d*.5+.9
  const half=w*.34
  a.panel(0,h,z,w*.82,half*1.52,green)
  a.panel(0,h+half*.24,z+1.4,w*.77,half*1.19,plum)
  for(let i=0;i<7;i++){
    const v=h+half*(.57+i*.115)
    const width=Math.sqrt(1-(i/7)**2)*half*.68
    a.stroke([-width,v,z+2.6],[width,v+.06,z+2.6],half*.091,i<4?rose:peach)
  }
  for(let i=-2;i<=2;i++){
    const tilt=i*1.56
    a.stroke([tilt-half*.4,h+1-i,z+2.6],[tilt+half*.31,h+1.21-i,z+2.6],.63,i%2?cream:ice)
  }
  for(const side of [1,-1]){
    a.stroke([side*w*.38,h-2,z],[side*w*.38,h+half*1.5,z],.86,steel)
  }
}

// Named rooftop sites are resolved once. A street may have several
// vacancies in front of one another, but there is only one station.
export function letters(a,w,d,h,name,ctx){
  switch(name){
    case 'hotel': hotel(ctx,a,w,d,h);break
    case 'station': radio(ctx,a,w,d,h);break
    case 'lark': marquee(ctx,a,w*.74,d,h,'LARK',rose);break
    case 'pier': marquee(ctx,a,w*.94,d,h,'PIER 8',peach);break
    case 'disc': suns(a,w*.76,d,h-32);break
    case 'east': marquee(ctx,a,w*.67,d,h,'EAST',ice);break
    case 'sun': marquee(ctx,a,w*.62,d,h-16,'SUN',peach,false);break
  }
}

export const boards=[
  [-424,833,'hotel'],[-367,767,'pier'],[-225,908,'station'],[-103,774,'lark'],
  [519,918,'disc'],[621,915,'east'],[-1193,1116,'disc'],[1195,1025,'hotel'],
  [1372,1226,'sun']
]
