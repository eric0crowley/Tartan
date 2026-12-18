// A small rendered test stage. Never imported by either release build.
import { Batch } from '../src/world/batch.js'
import { solids } from '../src/world/uptown/summit.js'
import { faMesh } from '../src/world/faMesh.js'
import { type } from '../src/world/tram/stationKit.js'
import { lettersOn } from '../src/world/river/dock/shop.js'
import { caption } from '../src/world/borough/mint/prints.js'
import { pack } from '../src/render/pack.js'
import { DoubleSide } from 'three'

export async function city(ctx,report){
 const {scene}=ctx,b=new Batch()
 ctx.borough=ctx.expanded=ctx.crossing=true
 solids(ctx)
 const paver={color:0x345160,kind:'stone'},enamel={color:0x25455e,kind:'paint'},edge={color:0xa06b37,kind:'iron'},ivory={color:0xffdf9d,kind:'paint',glow:.23},lime={color:0x53ddc8,kind:'light',glow:.53}
 b.box(94,459.4,294,16,1.2,16,paver)
 ctx.solid(94,459.4,294,16,1.2,16,{tag:'building',grip:false})
 for(let i=0;i<=16;i++){
  b.box(86+i,460.014,294,.016,.017,16,0x577276)
  b.box(94,460.014,286+i,16,.017,.016,0x577276)
 }
 b.box(94,460.91,287.52,4.53,1.83,.23,enamel)
 b.box(94,461.72,287.68,4.59,.058,.10,edge)
 b.box(94,460.09,287.68,4.59,.058,.10,edge)
 type(b,'RIVER TRAM',94,461.25,287.65,3.9,.67,ivory)
 type(b,'HOURS',94,460.58,287.65,3.1,.31,lime)
 faMesh(b,'BUS ONLY',94,460.031,290.57,3.62,.66,ivory,{floor:true})
 b.box(91.8,461.66,287.62,.88,3.32,.22,enamel)
 faMesh(b,'سینما چنگ',91.8,461.65,287.748,2.93,.64,lime,{angle:Math.PI/2})
 b.box(97.1,460.87,289.37,2.42,.49,.15,edge)
 lettersOn(b,'TERN 27',97.1,460.87,289.454,.28,ivory)
 faMesh(b,'TERN 27',97.1,460.87,289.286,2.19,.28,ivory,{reverse:true})
 caption(b,'BRIDGE WALK',94,460.65,287.378,.25,ivory)
 // A lower, real collision street for jump, wall and web-line checks.
 const base={color:0x515257,kind:'asphalt'}
 b.box(0,-.5,0,160,1,180,base)
 ctx.solid(0,-.5,0,160,1,180,{tag:'building',grip:false})
 for(const [x,y,z,w,d] of [[-7,13,-20,8,11],[6,14,-28,9,14],[-14,20,-40,14,16],[8,16,-53,13,18]]){
  b.box(x,y,z,w,y*2,d,paver);ctx.solid(x,y,z,w,y*2,d,{tag:'building',grip:true})
 }
 const m=ctx.material();m.side=DoubleSide
 const mesh=b.build(ctx,{material:m});scene.add(mesh)
 pack(ctx);ctx.prime?.();ctx.finish();await report?.(1,'صحنهٔ آزمون آماده است')
}
