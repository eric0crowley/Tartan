import { MathUtils } from 'three'
const { clamp, smoothstep, lerp } = MathUtils

// Shot windows in source seconds, calibrated at the Rodin feet. These are
// poses of the motor's action, not requests to move the motor. In particular
// jumps and tucks must not replay a second jump baked into the FBX root.
export function traversalPose(action, speed) {
  const {mode, move, runWall} = action ?? {}
  const age = action?.age ?? 0, moveAge = action?.moveAge ?? age
  const vy = action?.velocity?.y ?? action?.vy ?? 0
  const impact = action?.impact ?? 0
  if (mode === 'swim') return { name:'swim', rate:lerp(.38,1.48,smoothstep(speed,0,6.5)), blend:.21, style:'swim' }
  if (mode === 'wall' || mode === 'climb') {
    const rate = clamp(Math.hypot(action.velocity?.x ?? 0,vy,action.velocity?.z ?? 0)/3.1,0,2.7)
    return { name:'wall_crawl', rate, blend:.15, style:'climb' }
  }
  if (mode === 'vault') {
    const u = clamp(age/.38,0,1)
    return { name:'jump', time:lerp(.065,.595,smoothstep(u,0,1)), blend:.087, style:'vault', tuck:Math.sin(Math.PI*u) }
  }
  if (move === 'wallrun' && runWall) return { name:'sprint', rate:clamp(Math.hypot(action.velocity?.x ?? 0,action.velocity?.z ?? 0)/6.1,1.15,2.30), blend:.13, style:'wallrun' }
  if (mode === 'jump' || mode === 'air' || mode === 'swing' || mode === 'dive') {
    // The only swing path here is the missing-procedural-rig fallback.
    if (action?.dive || mode === 'dive') return { name:'swim', time:.03+.018*Math.sin(age*6), blend:.16, style:'glide' }
    const horizontal=Math.hypot(action?.velocity?.x ?? 0, action?.velocity?.z ?? 0)
    const boost=action?.boost ?? 0
    if(boost>.22&&horizontal>12&&vy> -1) {
      const f=1-smoothstep(boost,.22,1)
      return {name:'jump',time:lerp(.155,.40,f),blend:.116,style:'boost',bank:1-f}
    }
    const prepare = 1 - smoothstep(action?.touchdown ?? Infinity,.06,.34)
    if (mode !== 'jump' && (horizontal < 3 || vy < -13) && move!=='launch') {
      return { name:'land_3pt', time:lerp(.065+.018*Math.sin(age*4),.238,prepare), blend:.15, style:'fall' }
    }
    const u = mode==='jump' ? lerp(.068,.333,smoothstep(age,0,.32)) : lerp(.345,.581,smoothstep(-vy,-5,11))
    return { name:'jump', time:lerp(u,.605,prepare*.66), blend:.11, style:'flight' }
  }
  if (move === 'skid') {
    // Stay low for the brake; let the ground gait/idle stand up after it.
    return { name:'slide', time:lerp(.14,.58,smoothstep(moveAge,0,.23)), blend:.09, style:'skid' }
  }
  if (move === 'roll') {
    const finish = lerp(.57,.72,smoothstep(action.landSpeed ?? speed,30,60))
    return { name:'roll', time:lerp(.15,1.375,clamp(moveAge/finish,0,1)), blend:.082, style:'roll' }
  }
  if (mode === 'land') {
    // Bridge the impact tick until the motor chooses a roll, skid or
    // running landing. Avoid a one-tick stand-up into the ground gait.
    if(age<.015 && (action.landSpeed ?? speed)>12.5)
      return {name:'jump',time:.581,blend:.088,style:'flight'}
    // At ~.29s #39 has already made contact (the first .29s are air). The
    // motor may still be carrying a run, so blend the light impact into it.
    const heavy = impact>=22 && (action.landSpeed ?? speed)<7.5
    if(heavy && age < .32) return { name:'land_3pt', time:lerp(.288,.875,smoothstep(age,0,.32)), blend:.071, style:'heavyLand' }
  }
  return null
}

// A short load/unload of the legs on ordinary landings, including a
// walking step off a curb, without resetting the stride to a standing idle.
export function landingCompression(action) {
  if(action?.mode!=='land' || action.move==='skid' || action.move==='roll')return 0
  const age=action.age ?? 0
  const strength=lerp(.052,.20,smoothstep(action.impact ?? 0,3,23))
  return strength * smoothstep(age+.036,0,.09)*(1-smoothstep(age,.09,.30))
}
