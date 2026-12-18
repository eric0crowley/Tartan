import { ShapeUtils, Vector2 } from 'three'
import { faText, FA_FONT } from './faType.js'

// Solid Persian lettering for baked Batch geometry, including paint on the
// ground, raised marquee type, and moving hulls. Shape one complete RTL line
// with the same bundled font as the atlas painters, then turn its ink into
// a small indexed polygon. No new textures, shader, mesh or worker protocol.
const cache = new Map()
let canvas, ctx
const area = ps => ps.reduce((sum,p,i) => {const q=ps[(i+1)%ps.length];return sum+p.x*q.y-p.y*q.x},0)
function inside({x,y}, ps) {
  let hit=false
  for(let i=0,j=ps.length-1;i<ps.length;j=i++){
    const a=ps[i],b=ps[j]
    if((a.y>y)!==(b.y>y) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit
  }
  return hit
}
function simplify(ps){
  // Simplify the digitized border to subpixel tolerance, retaining dots,
  // counters and sharp joins. Two open arcs avoid a degenerate closing edge.
  if(ps.length<8)return ps
  let far=1, max=0
  for(let i=1;i<ps.length;i++){
    const d=ps[0].distanceToSquared(ps[i]); if(d>max){far=i;max=d}
  }
  const out=[]
  function arc(i,j){
    const a=ps[i],b=ps[j%ps.length], dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy
    let split=-1,big=.71*.71
    for(let k=i+1;k<j;k++){
      const x=ps[k].x-a.x,y=ps[k].y-a.y,u=len?Math.max(0,Math.min(1,(x*dx+y*dy)/len)):0
      const d=(x-u*dx)**2+(y-u*dy)**2
      if(d>big){split=k;big=d}
    }
    if(split<0)out.push(a)
    else{arc(i,split);arc(split,j)}
  }
  arc(0,far); arc(far,ps.length)
  return out.length>2?out:ps
}

export function traceInk(rgba,w,h) {
  const pitch=w+1, edges=new Uint8Array(pitch*(h+1)), next=[1,pitch,-1,-pitch]
  const ink=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&rgba[4*(y*w+x)+3]>=124
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(ink(x,y)){
    const i=y*pitch+x
    if(!ink(x,y-1))edges[i]|=1
    if(!ink(x+1,y))edges[i+1]|=2
    if(!ink(x,y+1))edges[i+pitch+1]|=4
    if(!ink(x-1,y))edges[i+pitch]|=8
  }
  const shells=[], holes=[]
  for(let i=0;i<edges.length;i++)while(edges[i]) {
    const loop=[]
    let point=i, d=Math.log2(edges[i]&-edges[i]), prev=-1
    do{
      if(d!==prev)loop.push(new Vector2(point%pitch,Math.floor(point/pitch)))
      prev=d
      edges[point]&=~(1<<d)
      point+=next[d]
      // Prefer the inside edge at diagonal contacts. That keeps distinct
      // letters/dots from becoming one self-intersecting polygon.
      const d1=(d+1)&3,d3=(d+3)&3
      d=edges[point]&(1<<d1)?d1:edges[point]&(1<<d)?d:edges[point]&(1<<d3)?d3:(d+2)&3
    }while(point!==i && edges[point])
    if(loop.length<3)continue
    const path=simplify(loop), size=area(path)
    if(size>0)shells.push({path,size,holes:[]})
    else if(size<0)holes.push(path)
  }
  for(const hole of holes){
    let parent
    for(const s of shells)if((!parent||s.size<parent.size)&&inside(hole[0],s.path))parent=s
    parent?.holes.push(hole)
  }
  return shells
}

function make(text,weight){
  if(!ctx){
    canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):globalThis.document?.createElement('canvas')
    ctx=canvas?.getContext('2d',{willReadFrequently:true})
    if(!ctx)return null
  }
  function setup(){ctx.font=`${weight} 64px ${FA_FONT}`;ctx.textAlign='left';ctx.direction='rtl';ctx.textBaseline='alphabetic'}
  setup()
  const m=ctx.measureText(text)
  const w=Math.ceil(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),h=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)
  if(w<1||h<1)return null
  canvas.width=w+6; canvas.height=h+6
  setup()
  ctx.fillStyle='#fff'
  ctx.fillText(text,3+m.actualBoundingBoxLeft,3+m.actualBoundingBoxAscent)
  const data=ctx.getImageData(0,0,canvas.width,canvas.height)
  const shapes=traceInk(data.data,canvas.width,canvas.height)
  const verts=[],triangles=[]
  for(const s of shapes){
    const n=verts.length
    const faces=ShapeUtils.triangulateShape(s.path,s.holes)
    for(const p of [s.path,...s.holes].flat())verts.push([(p.x-3)/w-.5,.5-(p.y-3)/h])
    for(const f of faces){
      const a=n+f[0],b=n+f[1],c=n+f[2]
      const [x,y]=verts[a], [u,v]=verts[b], [r,t]=verts[c]
      if ((u-x)*(t-y)-(v-y)*(r-x)>0)triangles.push([a,b,c]);else triangles.push([a,c,b])
    }
  }
  return {verts,triangles,ratio:w/h}
}

export function faMeshAt(b,raw,w,h,style,point,weight=900,uv){
  const text=faText(raw)
  if(!text || w<=0 || h<=0)return false
  const key=weight+':'+text
  let g=cache.get(key)
  if(!g){
    g=make(text,weight)
    if(!g?.triangles.length)return false
    if(cache.size>=384)cache.delete(cache.keys().next().value)
    cache.set(key,g)
  }
  // Preserve the character proportions; letterforms on an especially long
  // enamel plate can be slightly widened, but should never become bars.
  const dx=Math.min(w,h*g.ratio*1.23), dy=Math.min(h,dx/g.ratio*1.21)
  const points=g.verts.map(([u,v])=>point(u*dx,v*dy))
  const sample=uv?[uv,uv,uv]:undefined
  for(const [a,c,d] of g.triangles)b.tri(points[a],points[c],points[d],style,sample)
  return true
}

export function faMesh(b,raw,x,y,z,w,h,style,{floor=false,reverse=false,weight=900,uv,angle=0}={}) {
  const c=Math.cos(angle),s=Math.sin(angle)
  return faMeshAt(b,raw,w,h,style,(u,v)=>{
    const a=u*c-v*s,b=u*s+v*c
    return floor
      ? reverse?[x-a,y,z+b]:[x+a,y,z-b]
      : [x+(reverse?-a:a),y+b,z]
  },weight,uv)
}
