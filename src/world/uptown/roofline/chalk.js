import { faMesh } from '../../faMesh.js'

// The drawn line lies on the work surface. Use the intersection of the
// two edges at a corner so a pen can turn without any overlapping faces.
export function stroke(b,y,width,style,points) {
  let a,c,nx,nz
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i]
    const [u,v]=points[i+1]??points[i]
    const span=Math.hypot(u-x,v-z)
    const dx=span?(v-z)/span:nx, dz=span?(x-u)/span:nz
    nx??=dx
    nz??=dz
    const scale=width*.5/Math.max(.55,1+nx*dx+nz*dz)
    const rx=(nx+dx)*scale, rz=(nz+dz)*scale
    const l=[x-rx,y,z-rz],r=[x+rx,y,z+rz]
    if(i)b.quad(a,l,r,c,style)
    a=l
    c=r
    nx=dx
    nz=dz
  }
}

export function numeral(b,x,y,z,digit,size,style) {
  faMesh(b,digit,x,y,z,size*.98,size*1.49,style,{floor:true,weight:700})
}
