import {manhattan} from './world/manhattan.js'
import {bridge} from './world/bridge.js'
import {river} from './world/river.js'
import {riverMasts} from './world/masts.js'
import {tehran} from './world/tehran.js'
import {blocks} from './world/blocks.js'
import {uptown} from './world/uptown.js'
import {borough} from './world/borough.js'
import {downtown} from './world/downtown.js'
import {heights} from './world/heights.js'
import {mills} from './world/mills.js'
import {el} from './world/el.js'
import {landmark} from './world/landmark.js'
import {street} from './world/street.js'
import {trees} from './world/trees.js'
import {rail,trains} from './world/rail.js'
import {foundry} from './world/foundry.js'
import {roofs} from './world/roofs.js'
import {links} from './world/links.js'
import {tank} from './world/tank.js'
import {studio} from './world/studio.js'
import {garden} from './world/garden.js'
import {utility} from './world/utility.js'
import {rigging} from './world/rigging.js'
import {details} from './world/details.js'
import {hoists} from './world/hoists.js'
import {loft} from './world/loft.js'
import {vapor} from './world/vapor.js'
import {sidewalk} from './world/sidewalk.js'
import {pack} from './render/pack.js'
import {palette} from './render/palette.js'
import {release} from './render/release.js'
import {perf} from './perf.js'
import {Group} from 'three'
import {offscreen,warm,workshop} from './world/offload.js'
import {apply} from './world/workshop.js'
import {builders} from './world/offloaded.js'

// Start the district workers while the page boots.
warm(Object.keys(builders))

// Build the skyline in layers. Yield between districts on small machines
// so the loader stays responsive while we make the procedural atlases.
export async function city(ctx,progress){
  ctx.expanded=true
  ctx.borough=true
  ctx.crossing=true
  const proof=typeof __CAPTURE__!=='undefined'&&__CAPTURE__&&typeof location!=='undefined'
    ? new URLSearchParams(location.search) : null
  const pigments=proof?.has('proof')&&proof.has('originalColors') ? null : palette(ctx)
  const order=[manhattan,bridge,river,riverMasts,tehran,blocks,landmark,street,trees,uptown,rail,foundry,roofs,
    links,tank,studio,garden,utility,rigging,details,hoists,loft,vapor,borough,downtown,heights,mills,el,sidewalk]
  // Keyed by the builder function reference (not its .name) so the lookup
  // survives minification — the same reference lives in `order` and here.
  const districtLabels=new Map([
    [manhattan,'ساخت بافت کلان‌شهر مرکزی…'],
    [bridge,'ساخت پل معلق و عرشه…'],
    [river,'آماده‌سازی رودخانه و اسکله…'],
    [riverMasts,'ساخت شناورها و دکل‌ها…'],
    [tehran,'ساخت افق البرز و دماوند…'],
    [blocks,'ساخت برج‌ها و ساختمان‌ها…'],
    [landmark,'ساخت بناهای شاخص…'],
    [street,'ساخت خیابان‌ها و خودروها…'],
    [trees,'کاشت درختان و فضاهای سبز…'],
    [uptown,'ساخت برج قله و سکوی آغاز…'],
    [rail,'ساخت خطوط قطار شهری…'],
    [foundry,'ساخت محله کارگاه‌ها…'],
    [roofs,'افزودن جزئیات پشت‌بام‌ها…'],
    [links,'ساخت گذرگاه‌ها و ارتباطات…'],
    [tank,'ساخت مخازن آب و تاسیسات…'],
    [studio,'ساخت استودیوها و کارگاه‌ها…'],
    [garden,'ساخت باغ‌بام‌ها و حیاط‌ها…'],
    [utility,'ساخت تجهیزات شهری…'],
    [rigging,'نصب کابل‌ها و دکل‌ها…'],
    [details,'افزودن جزئیات معماری…'],
    [hoists,'نصب جرثقیل‌های بامی…'],
    [loft,'افزودن پرواز پرندگان…'],
    [vapor,'افزودن بخار و اتمسفر خیابان…'],
    [borough,'ساخت محله‌ها و تابلوهای فارسی…'],
    [downtown,'ساخت مرکز تجاری جنوب…'],
    [heights,'ساخت بلندی‌ها و برج‌های دور…'],
    [mills,'ساخت محله قدیمی غربی…'],
    [el,'ساخت خط متروی هوایی…'],
    [sidewalk,'تکمیل پیاده‌روها و مبلمان…'],
  ])
  ctx.readbacks=[]
  const sent=new WeakSet()
  // Some districts build in workers while the main thread builds the others.
  // Each is added to the stage at its own place in the order.
  const away=new Map(Object.entries(builders).map(([name,builder])=>[builder,name]))
  const dispatched=perf.now(),shop=workshop(ctx,[...away.values()])
  if(shop){
    await shop.started
    perf.span('start workers',dispatched)
  }
  if(proof)ctx.offloaded=[]
  let start=performance.now()
  const isFinal=i=>i===order.length-1
  const flushAt=new Set([tehran,uptown,borough])
  for(let i=0;i<order.length;i++){
    const began=perf.now(),name=away.get(order[i])
    const made=name&&await shop?.take(name)
    let result
    if(made?.parcel){
      const applying=perf.span('wait for '+name,began)
      result=apply(ctx,made.parcel)
      // The stage holds the arrays now: let release() drop them.
      made.parcel=null
      const added=perf.span('add '+name+' (worker '+Math.round(made.ms)+' of '+Math.round(made.wall)+' ms)',applying)
      // The capture build keeps the timeline, to model slower devices.
      ctx.offloaded?.push({name,turn:began-dispatched,wait:applying-began,add:added-applying,
        dispatched:performance.timeOrigin+dispatched,sent:made.received-made.wall,posted:made.posted,
        received:made.received,...made.marks})
    }else{
      if(made?.error)console.warn('Building '+name+' on the main thread: '+made.error.split('\n')[0])
      result=await (name?offscreen(()=>order[i](ctx)):order[i](ctx))
      perf.span('build '+order[i].name,began)
    }
    if(result?.cars){
      const {cars}=result
      ctx.movers=(t,p)=>{
        const moving=trains(t,ctx.borough).concat(ctx.inlandTrains?.(t)??[],cars(t,p,100))
        if(ctx.bridgeCars && (!p || Math.abs(p.x+p.z+252) < 135))moving.push(...ctx.bridgeCars(t,p))
        if(ctx.trams && (!p || p.z< -92 && p.x>190 && p.x<440))moving.push(...ctx.trams(t,p))
        return ctx.vessels && (!p || p.z < -65) ? moving.concat(ctx.vessels(t,p)) : moving
      }
    }
    const elapsed=performance.now()-start
    if(flushAt.has(order[i])||elapsed>240||isFinal(i)){
      const packing=perf.now()
      pack(ctx)
      pigments?.add()
      if(isFinal(i)||!shop)ctx.prime?.()
      send(ctx,sent)
      perf.span('pack and prime',packing)
      start=performance.now()
    }
    // Always yield cleanly per district when workers are absent so the UI paints every step
    if(progress)await progress((i+1)/order.length,districtLabels.get(order[i])||'')
  }
  // The capture build reports the collision shapes, to compare build paths.
  if(proof)ctx.collision=fingerprint(JSON.stringify(ctx.shapes))
  let began=perf.now()
  pigments?.finish()
  for(const read of ctx.readbacks)read()
  ctx.readbacks=null
  release(ctx)
  began=perf.span('readbacks and release',began)
  ctx.finish()
  began=perf.span('shadow bake',began)
  freeze(ctx)
  perf.span('freeze static transforms',began)
}

// Each step's meshes are final once packed: send their vertex buffers now and
// drop the sources, instead of holding the whole city until the shadow bake.
// A later step reads some vertices back: the river traces the island's quay
// and the bridge span into its reflection, and the street's spray reads the
// asphalt after the build. Those wait for the last release.
const readLater=o=>o.userData.bridgeReflection||o.name==='Island · quay'||o.name==='Asphalt'
function send(ctx,sent){
  if(!ctx.send)return
  const fresh=new Group()
  for(const o of ctx.scene.children)if(!sent.has(o)){
    sent.add(o)
    if(!readLater(o))fresh.children.push(o)
  }
  ctx.send(release(ctx,fresh,{textures:false}))
}

function fingerprint(text){
  let h=2166136261
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619)
  return (h>>>0).toString(16)+':'+text.length
}

// A batch built without dynamic: true never moves: the static shadow bake
// already relies on it. Stop recomputing its transform every frame.
function freeze(ctx){
  const {scene}=ctx,frozen=[]
  scene.updateMatrixWorld(true)
  scene.matrixAutoUpdate=false
  scene.traverse(o=>{
    if(o.userData.dynamic!==false||!o.matrixAutoUpdate)return
    o.matrixAutoUpdate=false
    frozen.push(o)
  })
  // Each draw of the scene walks every object for its world matrix. A frozen
  // batch without children has nothing to update there: leave it out of the
  // walk, and keep the rest in the scene's order.
  const still=new Set(frozen.filter(o=>o.parent===scene&&!o.children.length))
  const walk=scene.updateMatrixWorld
  let moving=null
  const changed=()=>{moving=null}
  scene.addEventListener('childadded',changed)
  scene.addEventListener('childremoved',changed)
  scene.updateMatrixWorld=function(force){
    if(force||this.matrixWorldNeedsUpdate)return walk.call(this,force)
    moving??=this.children.filter(o=>!still.has(o))
    for(const o of moving)o.updateMatrixWorld(false)
  }
  // The capture build checks the promise and names any batch that moved.
  if(typeof __CAPTURE__!=='undefined'&&__CAPTURE__){
    const pose=o=>[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].join()
    const poses=frozen.map(pose)
    let frame=0
    ctx.tick(()=>{
      if(++frame%120)return
      frozen.forEach((o,i)=>{
        if(pose(o)!==poses[i]||still.has(o)&&o.matrixWorldNeedsUpdate)console.error('A static batch moved: '+o.name)
      })
    })
  }
}
