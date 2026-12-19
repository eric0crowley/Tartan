import {makePlayer} from '../player/index.js'
import {onSigns} from '../player/signs.js'
import {createMotor} from './motor.js'
import {boostVelocity} from './boost.js'
import {createLens} from './camera.js'
import {createFiber} from './fiber.js'
import {createRoutes} from './routes.js'
import {canyon} from '../render/canyon.js'
import {createTimeOfDay, TIME_PRESETS} from './timeOfDay.js'
import {createSummitCombat} from './summitCombat.js'

export const beat=1/60

export function play(ctx,asset){
  const {scene,u,camera}=ctx
  u.heroBoost ??= { value: 0 }
  const actor=makePlayer(asset,u)
  scene.add(actor.root)
  const motor=createMotor(ctx)
  ctx.actor=actor
  ctx.action=motor.action
  const lens=createLens(camera,motor,ctx)
  const fiber=createFiber(ctx)
  const routes=createRoutes(ctx)
  const shade=canyon(ctx.shapes)
  const standoff=onSigns(ctx)
  const tod=createTimeOfDay()
  const state={paused:false,paint:true,night:tod.isNight,summit:false,titleOrbit:false,timeMode:tod.mode,timeHours:tod.hours}
  const combat=createSummitCombat({ctx,actor,motor,state,routes})
  let frame=0,t=0,origin=0,boostGlow=0,orbitAngle=0,menuTime=0,preMenuCam=null,feedbackClock=0
  const zeroVel=motor.velocity.clone().set(0,0,0)

  function syncTimeState(){
    state.night=tod.isNight
    state.timeMode=tod.mode
    state.timeHours=tod.hours
  }

  function animate(first=false){
    const p=motor.position
    const wind=.50+Math.sin(t*.97+.052*p.x)*.13+Math.cos(t*1.59+.037*p.z)*.09
    u.time.value=t
    u.wind.value=Math.min(1,wind+.28*lens.flight+.118*Math.sin(2.19*t))
    u.focus.value=lens.focus
    u.vision.value=lens.flight
    const key=shade(p,motor.velocity,first?0:beat)
    tod.apply(u,key)
    syncTimeState()
    actor.root.rotation.y=motor.yaw
    motor.action.boost=boostGlow
    actor.update(t,first?0:beat,motor.runSpeed,first,motor.action)
    if(!first&&Math.abs(p.y)<3.1&&actor.feet.contact)
      ctx.footfall?.(actor.feet,Math.min(1.,.3+motor.runSpeed*.113),t)
    fiber.step(t,first?0:beat,motor,actor,camera)
  }

  function reset({position,heading,view,start=0,scoreTime=start}={}){
    state.summit=false
    t=origin=start
    ctx.scoreOffset=scoreTime-start
    ctx.cut?.()
    frame=0
    routes.reset()
    combat?.reset()
    boostGlow=0
    motor.reset(position,heading,start)
    actor.root.position.copy(motor.position).add(standoff(motor.position,motor.action,0))
    lens.reset(view)
    fiber.reset()
    animate(true)
  }

  function step(input,look){
    if(state.paused)return
    t=origin+(++frame)*beat
    lens.look(look)
    if(look?.locked)input.locked=true
    combat?.beforeStep(beat,input)
    motor.step(t,beat,input,lens.yaw,lens.pitch)
    combat?.steer(beat)
    // A thrown corner swing asks the view to come round with it.
    if(motor.action.swivel)lens.look({dx:motor.action.swivel,locked:look?.locked})
    // Climbing the face of an awning can carry the body well away
    // from the wall. The view and the rig must share that displacement.
    actor.root.position.copy(motor.position).add(standoff(motor.position,motor.action,beat))
    lens.update(beat,input,actor.root.position,routes.target,routes.onward)
    routes.step(t,beat,motor,input)
    tod.step(beat,false)
    animate()
    combat?.afterStep(beat)
  }

  function listen(){
    const {x,y,z}=motor.position
    const {mode,age,hand,tension,impact}=motor.action
    return {t,scoreTime:t+ctx.scoreOffset,x,y,z,yaw:lens.yaw,wind:u.wind.value,foot:actor.feet.contact,
      paused:state.paused,speed:mode==='ground'||mode==='land'||mode==='swim'?motor.runSpeed:motor.velocity.length(),
      mode,age,hand,tension,impact,vy:motor.velocity.y,act:actor.feet.act,peak:actor.pace.peak,
      corners:(motor.action.cornerLeft?1:0)|(motor.action.cornerRight?2:0),
      water:motor.action.water,splash:motor.action.splash,
      immersion:motor.action.immersion,splashAge:motor.action.splashAge,stroke:actor.feet.stroke??0,
      crossing:ctx.crossing===true,borough:ctx.borough===true,
      mark:routes.mark}
  }

  function applyOrbitCamera(dt){
    const stepDt=Math.min(0.06,Math.max(0,dt||beat))
    orbitAngle+=stepDt*0.21
    menuTime+=stepDt
    tod.step(stepDt,true)
    const key=shade(motor.position,motor.velocity,0)
    tod.apply(u,key)
    syncTimeState()
    // Keep hero calmly standing & breathing in a heroic overlook pose during the live Dying Light menu
    // (never flailing in mid-air even if paused mid-flight or on sparse scenes!).
    u.time.value=t+menuTime
    u.wind.value=0.46+Math.sin(menuTime*0.9)*0.12
    const menuAction={...motor.action,mode:'ground',age:menuTime,clearance:0,impact:0,move:null,moveAge:0,
      anchor:null,swivel:0,water:false,splash:false,velocity:zeroVel}
    actor.update(t+menuTime,stepDt,0,menuTime===0,menuAction)
    const pivot=actor.root.position
    const aspect=camera.aspect||1.6
    const portrait=aspect<1.05
    // Full cinematic 360° orbit around TartanHero overlooking the city horizon.
    const dist=portrait?4.45:3.52
    const baseAngle=portrait?0.40:0.46
    const a=orbitAngle+baseAngle
    const camX=pivot.x+Math.sin(a)*dist
    const camZ=pivot.z+Math.cos(a)*dist
    const camY=pivot.y+(portrait?1.36:1.18)+Math.sin(a*1.15)*0.12
    camera.position.set(camX,Math.max(pivot.y+0.82,camY),camZ)
    // Shift look target along camera's LEFT vector (-right) so hero ALWAYS stands on the RIGHT
    // side of the frame (Dying Light main menu framing!) at every angle of the orbit.
    let fx=pivot.x-camX,fz=pivot.z-camZ
    const fl=Math.hypot(fx,fz)||1
    fx/=fl;fz/=fl
    const rx=-fz,rz=fx // camera right = forward × up
    const offsetRight=portrait?-0.22:-1.02
    const targetY=pivot.y+(portrait?0.46:0.96)
    camera.lookAt(pivot.x+rx*offsetRight,targetY,pivot.z+rz*offsetRight)
    camera.fov=portrait?48:43
    camera.updateProjectionMatrix()
  }

  function enterMenuOrbit(){
    if(!preMenuCam){
      preMenuCam={
        pos:camera.position.clone(),
        quat:camera.quaternion.clone(),
        fov:camera.fov||56,
      }
    }
    state.titleOrbit=true
    orbitAngle=0
    applyOrbitCamera(0)
  }

  function exitMenuOrbit(){
    state.titleOrbit=false
    if(preMenuCam){
      camera.position.copy(preMenuCam.pos)
      camera.quaternion.copy(preMenuCam.quat)
      camera.fov=preMenuCam.fov
      camera.updateProjectionMatrix()
      preMenuCam=null
    }
    const key=shade(motor.position,motor.velocity,0)
    tod.apply(u,key)
    syncTimeState()
    actor.update(t,0,motor.runSpeed,true,motor.action)
  }

  function render(dt,hide=false,elapsed=dt){
    const visualDt=Math.max(0,Math.min(.05,elapsed||0))
    feedbackClock+=visualDt
    u.paint.value=+state.paint
    combat?.draw(visualDt,hide,elapsed)
    if(state.titleOrbit)applyOrbitCamera(dt)
    if(!state.paused && !state.titleOrbit)boostGlow=Math.max(0,boostGlow-visualDt*1.6)
    actor.setBoost(Math.max(boostGlow,(combat?.punch??0)*.45,(combat?.slow??0)*.32))
    // Apply the kick only during the draw, without feeding it back into the
    // camera solver's next framing / zoom calculation.
    const kick=state.titleOrbit||state.paused ? 0 : boostGlow*7+(combat?.punch??0)*4+(combat?.slow??0)*2.7
    const fov=camera.fov
    const strength=(combat?.shake??0)
    const sx=strength>.003? Math.sin(feedbackClock*63)*strength*.47:0
    const sy=strength>.003? Math.cos(feedbackClock*81)*strength*.32:0
    if(sx||sy){camera.translateX(sx);camera.translateY(sy)}
    if(kick>.01){camera.fov=fov+kick;camera.updateProjectionMatrix()}
    routes.draw(camera,{paused:state.paused||state.titleOrbit,hide:hide||state.titleOrbit})
    ctx.render(t+(state.titleOrbit?menuTime:0),dt,motor.position,actor)
    if(sx||sy){camera.translateX(-sx);camera.translateY(-sy);camera.updateMatrixWorld()}
    if(kick>.01){camera.fov=fov;camera.updateProjectionMatrix()}
    routes.painted(dt,ctx.canvas)
  }

  // Forward-upward «جهش تارتن» (Web Boost / Air Zip Surge) along current look direction
  function boost(power = 19) {
    const yaw = lens.yaw
    const v = motor.velocity
    const grounded = motor.action.mode === 'ground' || motor.action.mode === 'land'
    boostVelocity(v, yaw, power, grounded)
    if (grounded) {
      motor.position.y += 0.35
      motor.action.mode = 'air'
    }
    boostGlow = 1.0
    actor.setBoost(1.0)
    return Math.hypot(v.x, v.y, v.z) * 3.6
  }

  // Safe instant landmark teleport for sightseeing & quick action across on-land city districts
  function warpTo(pos, yaw = 0, pitch = 0.25) {
    state.summit = false
    reset({
      position: [...pos],
      heading: Math.PI + yaw,
      start: t,
      view: { yaw, pitch, zoom: 6.2 },
    })
    motor.action.mode = 'air'
    motor.velocity.set(0, -1, 0)
  }

  function getSnapshot() {
    const p = motor.position
    const grounded = !!state.summit || motor.action.mode === 'ground'
    return {
      position: [Number(p.x.toFixed(1)), Number(Math.max(4, p.y + (grounded ? 0.15 : 0.8)).toFixed(1)), Number(p.z.toFixed(1))],
      yaw: Number((lens.yaw || 0).toFixed(3)),
      pitch: Number((lens.pitch || 0.25).toFixed(3)),
      night: tod.isNight,
      timeHours: Number(tod.hours.toFixed(2)),
      timeMode: tod.mode,
      summit: !!state.summit,
    }
  }

  function applySnapshot(snap) {
    if (!snap || !Array.isArray(snap.position) || snap.position.length < 3) return false
    if (Number.isFinite(Number(snap.timeHours))) {
      tod.setTime(Number(snap.timeHours), snap.timeMode || (snap.night ? 'night' : 'auto'))
    } else if (typeof snap.night === 'boolean') {
      tod.setTime(snap.night ? TIME_PRESETS.night : TIME_PRESETS.sunset, snap.night ? 'night' : 'auto')
    }
    syncTimeState()
    if (snap.summit) {
      summit()
      return true
    }
    state.summit = false
    reset({
      position: snap.position.map(Number),
      heading: Math.PI + (Number(snap.yaw) || 0),
      start: t,
      view: { yaw: Number(snap.yaw) || 0, pitch: Number(snap.pitch) || 0.28, zoom: 6.1 },
    })
    motor.action.mode = 'air'
    return true
  }

  // The race starts from the summit: the clock starts on leaving the roof.
  function summit(){
    // Look out toward the river, down at the first sphere. Keep Tartan
    // aligned with forward input.
    const yaw=0
    preMenuCam=null
    routes.setMission(null)
    reset({position:[94,460,294],heading:Math.PI+yaw,start:t,
      view:{yaw,pitch:.56,zoom:5.65}})
    state.summit=true
    combat?.spawn(motor.position,yaw)
  }

  function startMission(mission){
    if(!mission)return summit()
    preMenuCam=null
    if(mission.timeMode==='auto'){
      tod.setTime(mission.timeHours??17.65,'auto')
    }else if(mission.timeMode){
      tod.setTime(mission.timeHours??17.65,mission.timeMode)
    }
    syncTimeState()
    const st=mission.start||{x:94,y:460,z:294}
    reset({
      position:[st.x,st.y,st.z],
      heading:Math.PI+(mission.yaw||0),
      start:t,
      view:{yaw:mission.yaw||0,pitch:mission.pitch??0.35,zoom:6.10}
    })
    state.summit=st.y>=440
    routes.setMission(mission)
    if(mission.autoAir){
      motor.action.mode='air'
      motor.velocity.set(-Math.sin(mission.yaw||0)*14,-2,-Math.cos(mission.yaw||0)*14)
    }
  }

  reset()
  return {lens,actor,motor,step,render,reset,summit,startMission,boost,warpTo,getSnapshot,applySnapshot,
    enterMenuOrbit,exitMenuOrbit,time:tod,
    state,listen,race:routes,
    get timeScale(){return combat?.scale??1},
    get bulletTimeActive(){return combat?.slow??0},
    get boostGlow(){return boostGlow},
    get t(){return t},get challengeOn(){return routes.active},get finished(){return routes.finished}}
}
