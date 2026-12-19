import { faMesh } from '../faMesh.js'
// Vitreous signs and architectural metals common to both ends of the line.
// Draw in the plane of the wall, reading from +Z. All dimensions in metres.
export const sides=[-1,1], ground=-19.05
export const ink={kind:'iron',color:0x1d2035,ao:.79}
export const navy={kind:'paint',color:0x203253}
export const steel={kind:'iron',color:0x4e586c}
export const nickel={kind:'zinc',color:0xa9a5a2}
export const brass={kind:'zinc',color:0xc8884f}
export const gold={kind:'paint',color:0xfbb85c,glow:.29}
export const red={kind:'paint',color:0xed492f,glow:.14}
export const oxide={kind:'iron',color:0x934338}
export const cream={kind:'paint',color:0xffe7bd,glow:.41}
export const teal={kind:'iron',color:0x356563}
export const copper={kind:'zinc',color:0x549790}
export const mint={kind:'paint',color:0x98cfb9}
export const glass={kind:'glass',color:0x405173}
export const sky={kind:'glass',color:0x6886a1,glow:.17}
export const warm={kind:'glass',color:0xf9ac6a,glow:-.83}
export const lamp={kind:'light',color:0xffce86,glow:1.22}
export const neon={kind:'light',color:0x87fff3,glow:1.31}
export const dot={kind:'light',color:0xff4c22,glow:1.71}
export const clay={kind:'brick',color:0x9c4d38}
export const stone={kind:'stone',color:0xdab38c}
export const granite={kind:'stone',color:0x7b6162}

export function plate(b,x,y,z,w,h,c,skew=0) {
  b.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],
    [x+w/2+skew,y+h/2,z],[x-w/2+skew,y+h/2,z],c)
}

export function tread(b,x,y,z,w,d,c) {
  b.quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],
    [x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c)
}

export function pin(b,x,y,z,r,c,n=16) {
  const at=i=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n),z]
  for(let i=1;i<n-1;i++)b.tri(at(0),at(i),at(i+1),c)
}

export function type(b,str,x,y,z,width,height,c) {
  faMesh(b,str,x,y,z,width,height*.86,c)
}
