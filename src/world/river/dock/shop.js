import { faMesh } from '../../faMesh.js'
// All heights here are in world metres. Local +z is inboard.
export const deck = -19.05
export const tide = -22.2
export const iron = color => ({kind:'iron',color})
export const paint = color => ({kind:'paint',color})
export const light = (color,glow) => ({kind:'light',color,glow})
export const tar = iron(0x322b3e)
export const steel = iron(0x596074)
export const edge = iron(0xafa198)
export const gold = paint(0xecaa48)
export const salt = paint(0xf2dcb7)
export const soda = light(0xffb26d,-1.75)
export const flare = light(0xff4628,1.85)
export const sides = [-1,1]

export function frame(ctx,x,z,yaw=0,tag='crane') {
  const s = Math.sin(yaw), c = Math.cos(yaw)
  const point = (u,y,v) => [x + c*u + s*v, y, z + c*v - s*u]
  const solid = (u,y,v,w,h,d,options) => {
    ctx.solid(...point(u,y,v),w,h,d,{yaw,tag,...options})
  }
  const contact = (u,y,v,rx,rz,k) => ctx.contact(...point(u,y,v),rx,rz,k,yaw)

  // Narrow upright slices follow steep shafts. Only the exposed fittings
  // at panel joints are suitable for a line, never the holes in the web.
  function shaft(a,b,w,d,step=.2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
    const n = Math.ceil(Math.hypot(dx,dz)/step) || 1
    for (let j=0; j<n; ++j) {
      const t = (j+.5)/n
      solid(a[0]+dx*t,a[1]+dy*t,a[2]+dz*t,w,Math.abs(dy)/n,d,{grip:false})
    }
  }
  return {point,solid,shaft,contact}
}

// Small stock for handrails, guys and rigging. Hide both ends in the joints.
export function line(b,a,z,r,color=steel) {
  b.rod(a,z,r,color,r<.05?3:4,r,false)
}

export function rail(b,x0,z0,x1,z1,y,color=steel,count=1,high=1.05) {
  for (const h of [high*.54,high]) line(b,[x0,y+h,z0],[x1,y+h,z1],.041,color)
  for (let i=0; i<=count; ++i) {
    const x=x0+(x1-x0)*i/count,z=z0+(z1-z0)*i/count
    line(b,[x,y,z],[x,y+high,z],.045,color)
  }
}

export function hatch(b,x,y,z,w,h,n,reverse=1,color=gold) {
  const step = w/(2*n+1)
  for (let i=0; i<n; ++i) {
    const u = x - w*.5 + step*(i*2+1)
    const d = reverse*step
    b.quad([u,y-h/2,z],[u+step,y-h/2,z],[u+step+d,y+h/2,z],[u+d,y+h/2,z],color)
  }
}

// Preserve the original plates; stamp Persian figures and joined titles on them.
export function stencil(b,text,x,y,z,h,color=salt) {
  faMesh(b,text,x,y,z,Math.max(1,text.length)*h*.72,h,color)
}
export function lettersOn(b,str,x,y,z,h,color=salt) {
  faMesh(b,str,x,y,z,str.length*h*.95,h,color)
}
