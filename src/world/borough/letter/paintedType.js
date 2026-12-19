import { faBox } from '../../faType.js'
// Lettering is shaped in one run even when there is a shadow or keyline.
export function type(c,text,x,y,w,h,color,{weight=2.15,slant=0,shadow,inline,script=false,arch=0}={}) {
  const x0=x-w/2,y0=y-h/2
  const face=weight<1.3?600:script?700:900, slantX=-(slant+.12*(script?1:0))*.53
  if(shadow)faBox(c,text,x0+h*.042,y0+h*.067,w,h*.90,{ink:shadow,weight:face,slant:slantX})
  faBox(c,text,x0,y0,w,h*.9,{ink:inline||color,stroke:inline?color:undefined,line:h*.047,weight:face,slant:slantX})
}
