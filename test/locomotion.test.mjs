import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Bone, Group, Vector3} from 'three'
import {createMotor} from '../src/game/motor.js'
import {createRodinMocap} from '../src/player/rodinMocap.js'
import {director} from '../src/player/phases.js'
import {onSigns} from '../src/player/signs.js'
import {gaitSample,groundBlend,stanceFraction} from '../src/player/gait.js'
import {traversalPose} from '../src/player/traversalPose.js'

const dt=1/60
const floor={x:0,y:-1,z:0,w:220,d:260,h:2,tag:'building'}
const rawRig=gunzipSync(readFileSync(new URL('../assets/hero/tartan.rodinrig',import.meta.url)))
const rig=JSON.parse(rawRig.subarray(16,16+rawRig.readUInt32LE(8)))
const bank=readFileSync(new URL('../out/mocap.bin',import.meta.url))

function actor(onAction){
  const player=new Group(), root=new Group()
  root.name='TartanRodinRig'
  player.add(root)
  const bones=rig.bones.map(meta=>{
    const b=new Bone();b.name='r_'+meta.name
    b.position.fromArray(meta.position).multiplyScalar(.854)
    if(meta.parent<0)b.position.y+=.854
    b.quaternion.fromArray(meta.quaternion)
    return b
  })
  for(const [i,meta] of rig.bones.entries())(bones[meta.parent]??root).add(bones[i])
  return {player,mocap:createRodinMocap(player,bank,{onAction})}
}

function pilot({start=[0,0,0],shapes=[floor],...opts}={}){
  const events=[],ctx={shapes,u:{},...opts}
  const {player,mocap}=actor(e=>events.push(e)),motor=createMotor(ctx),seat=onSigns(ctx),direct=director()
  const toes=['LeftToeBase','RightToeBase'].map(k=>mocap.bones[k]),prev=toes.map(()=>new Vector3())
  const toe=new Vector3()
  let frame=0
  motor.reset(start,0)
  // Keep the collision root and the rendered root separate, as in play.js.
  function animate(reset){
    const delta=reset?0:dt, action=motor.action
    player.position.copy(motor.position).add(seat(motor.position,action,delta))
    player.rotation.y=motor.yaw
    mocap.update(player,frame*dt,delta,motor.runSpeed,reset,direct(action,delta,reset))
  }
  animate(true)
  function step(input={}){
    motor.step(++frame*dt,dt,input,0)
    animate(false)
    const {mode,move,impact,sample,support}=motor.action
    const feet=toes.map((bone,i)=>{
      bone.getWorldPosition(toe)
      const contact=sample?.(toe.x,toe.z)
      const y=Number.isFinite(contact?.y)&&Math.abs(contact.y-motor.position.y)<.46?contact.y:motor.position.y
      const slip=Math.hypot(toe.x-prev[i].x-(support?.x??0)*dt,toe.z-prev[i].z-(support?.z??0)*dt)
      prev[i].copy(toe)
      return {height:toe.y-y,slip,tread:!!contact?.stairs}
    })
    return {clip:mocap.clip,mode,move,impact,y:player.position.y,speed:motor.runSpeed,feet,support}
  }
  return {motor,mocap,player,events,step}
}

function slip90(frames){
  const contacts=[]
  for(let i=1;i<frames.length;i++)for(let k=0;k<2;k++){
    const f=frames[i].feet[k], p=frames[i-1].feet[k]
    if(f.height<.044 && p.height<.044)contacts.push(f.slip)
  }
  assert.ok(contacts.length>24,'there must be genuine adjacent close-to-ground samples')
  contacts.sort((a,b)=>a-b)
  return contacts[Math.ceil(.9*contacts.length)-1]
}

test('gameplay gaits keep left/right toe-off aligned through both blend boundaries',()=>{
  for(let i=0;i<18;i++){
    for(const [a,b] of [['walk_city','run_light'],['run_light','sprint'],['sprint','sprint_ninja']]){
      const duty=(stanceFraction(a,i)+stanceFraction(b,i))*.5
      const x=gaitSample(a,i+.22,duty,{}), y=gaitSample(b,i+.22,duty,{})
      assert.ok(x[i&1]>.8 && y[i&1]>.8)
      assert.equal(x[1-(i&1)],0); assert.equal(y[1-(i&1)],0)
      assert.ok(x.u>=0 && x.u<1 && y.u>=0 && y.u<1)
    }
  }
  for(const [s,l,r] of [[4.55,'run_light','run_light'],[10.8,'sprint','sprint']]){
    const pick=x=>x.mix<.5?x.a:x.b
    assert.equal(pick(groundBlend(s-.001,{})),l)
    assert.equal(pick(groundBlend(s+.001,{})),r)
  }
})

test('real motor + Rodin feet stay planted across walk, jog and Naruto paces',()=>{
  for(const [input,clip,speed,slip] of [
    [{y:1,walk:true},'walk_city',2.55,.02],
    [{y:.52},'run_light',3.952,.045],
    [{y:1},'sprint',7.6,.065],
    [{y:1,run:true},'sprint_ninja',17.4,.195],
  ]){
    const p=pilot(), frames=Array.from({length:210},()=>p.step(input)).slice(48)
    assert.equal(frames.at(-1).clip,clip)
    assert.ok(Math.abs(frames.at(-1).speed-speed)<.012, 'the motor pace is unchanged')
    assert.ok(slip90(frames)<slip,`${clip} toe slip`)
    assert.ok(frames.every(f=>f.feet.every(toe=>toe.height>=-.015)))
    const head=p.mocap.bones.Head.getWorldPosition(new Vector3())
    assert.ok(Number.isFinite(head.y))
    const turn=Array.from({length:38},()=>p.step({x:1}))
    assert.ok(turn.every(f=>f.feet.every(toe=>Number.isFinite(toe.slip))))
    assert.ok(Math.abs(p.motor.position.x)>2)
    for(let i=0;i<70;i++)p.step()
    assert.equal(p.motor.runSpeed,0);assert.equal(p.mocap.clip,'idle')
  }
})

test('tram motion is excluded from the step clock and advects the toe plant',()=>{
  const movers=t=>[{id:1,x:0,y:1.5,z:-t*4,w:14,h:1,d:32,vz:-4,tag:'tram'}]
  const p=pilot({start:[0,2,0],movers})
  for(let i=0;i<54;i++)p.step()
  assert.equal(p.mocap.clip,'idle'); assert.ok(p.motor.position.z<-3)
  const frames=Array.from({length:210},()=>p.step({y:1,walk:true})).slice(48)
  assert.ok(frames.every(f=>f.support && Math.abs(f.support.z+4)<1e-4))
  assert.ok(slip90(frames)<.025)
  assert.equal(frames.at(-1).clip,'walk_city')
})

test('graded treads sample height at the boot rather than at the collision root',()=>{
  const shape=(x,y,w,h,tag)=>({x,y,w,h,tag,z:12,d:tag==='stairs'?3:6,grip:false})
  const p=pilot({start:[15,0,12],shapes:[
    shape(4,-1,25.5,2,'building'),shape(19,-1.375,6,2.75,'stairs'),shape(28,-3.55,13.5,2,'building'),
  ]})
  const ticks=Array.from({length:230},()=>p.step({x:1,walk:true}))
  const grade=ticks.filter(f=>f.feet.every(toe=>toe.tread))
  assert.ok(grade.length>75,'both boots were over the graded stairway')
  assert.ok(grade.every(f=>f.mode==='ground'&&f.feet.every(toe=>toe.height>-.085)))
  assert.ok(slip90(grade)<.06)
  assert.ok(Math.abs(p.motor.position.y+2.55)<.001)
})

test('real jumps, impacts, vaults, climbs and swim select traversal takes',()=>{
  const jump=pilot()
  const j=Array.from({length:180},(_,i)=>jump.step({y:1,jump:i===44}))
  assert.ok(j.some(f=>f.clip==='jump'&&f.y>3))
  assert.ok(j.slice(-25).some(f=>f.mode==='ground'&&f.clip==='sprint'))
  const drop=pilot({start:[0,16,0]})
  const land=Array.from({length:150},()=>drop.step())
  assert.ok(land.some(f=>f.clip==='land_3pt'&&f.mode==='land'&&f.impact>=22))
  assert.equal(drop.events.filter(e=>e.kind==='land').length,1)
  const fall=pilot({start:[0,17,0]});fall.motor.velocity.z=-29
  const tumble=Array.from({length:150},()=>fall.step())
  assert.ok(tumble.some(f=>f.move==='roll'&&f.clip==='roll'))
  assert.ok(tumble.find(f=>f.mode==='land').clip!=='sprint_ninja')
  const box=pilot({shapes:[floor,{x:0,y:.5,z:-5,w:6,h:1,d:1,tag:'prop'}]})
  assert.ok(Array.from({length:120},()=>box.step({y:1})).some(f=>f.mode==='vault'&&f.clip==='jump'))
  const climb=pilot({shapes:[floor,{x:0,y:9,z:-6,w:30,h:18,d:5,tag:'building',grip:true}]})
  const wall=Array.from({length:216},()=>climb.step({y:1}))
  assert.ok(wall.some(f=>f.mode==='wall'&&f.clip==='wall_crawl'&&f.y>7))
  assert.ok(wall.some(f=>f.mode==='ground'&&f.y>17.9))
  const water=pilot({start:[0,-23,0],shapes:[],crossing:true,waterAt:()=>true})
  for(let i=0;i<80;i++)water.step()
  assert.equal(water.mocap.clip,'swim')
  const before=water.motor.position.z
  for(let i=0;i<120;i++)water.step({y:1})
  assert.ok(water.motor.position.z<before-7)
  assert.equal(water.motor.action.mode,'swim')
})

test('surge blends into ordinary air; AFK cycles and foot dance reaches its finish',()=>{
  const air={mode:'air',velocity:new Vector3(0,11.5,20),boost:1,age:0}
  assert.equal(traversalPose(air,0).style,'boost')
  air.boost=0
  assert.equal(traversalPose(air,0).style,'flight')
  const p=pilot()
  const idle=new Set(Array.from({length:1120},()=>p.step().clip))
  assert.ok(idle.has('idle')&&idle.has('idle_cool')&&idle.has('idle_fan'))
  for(let i=0;i<5;i++)p.mocap.triggerEmote()
  assert.equal(p.mocap.clip,'dance_foot')
  for(let i=0;i<640;i++)p.step()
  assert.equal(p.mocap.clip,'dance_foot')
  assert.ok(p.mocap.phase>11)
  for(let i=0;i<44;i++)p.step()
  assert.notEqual(p.mocap.clip,'dance_foot')
  const initial=p.events.length
  assert.equal(p.mocap.previewClip('kick_spin',.61),true)
  p.step()
  assert.equal(p.mocap.phase,.61)
  assert.equal(p.events.length,initial,'a pose preview never emits an accepted strike')
})

test('releasing a sprint selects skid with a finite pose, then returns to idle',()=>{
  const p=pilot()
  for(let i=0;i<120;i++)p.step({y:1,run:true})
  const stop=Array.from({length:90},()=>p.step())
  const skid=stop.filter(f=>f.move==='skid')
  assert.ok(skid.length>0,'sprint release triggers the motor skid')
  assert.ok(skid.some(f=>f.clip==='slide'),'skid selects the authored slide take')
  assert.ok(stop.every(f=>f.feet.every(toe=>Number.isFinite(toe.height)&&Number.isFinite(toe.slip))))
  assert.equal(stop.at(-1).clip,'idle')
  assert.equal(stop.at(-1).speed,0)
})
