import { Quaternion, Vector3, MathUtils } from 'three'
const { clamp, smoothstep } = MathUtils

// Keep the ball of each boot fixed during its measured stance window. A
// two-bone solve preserves the authored knee pole, ankle/toe orientation
// and leg lengths. No root motion, collision changes or per-frame garbage.
export function footPlant(bones) {
  const limbs = ['Left','Right'].map(side => {
    const [hip,knee,ankle,toe] = ['UpLeg','Leg','Foot','ToeBase'].map(k=>bones[side+k])
    return hip && knee && ankle && toe && {hip,knee,ankle,toe, a:knee.position.length(), b:ankle.position.length(), held:false, spot:new Vector3()}
  })
  const h=new Vector3(), k=new Vector3(), a=new Vector3(), toe=new Vector3(), goal=new Vector3(), axis=new Vector3(), pole=new Vector3()
  const from=new Vector3(), to=new Vector3(), newKnee=new Vector3(), aim=new Quaternion(), parent=new Quaternion(), q=new Quaternion(), boot=new Quaternion()
  function drive(b,source,dest) {
    if (source.lengthSq()<1e-10 || dest.lengthSq()<1e-10) return
    aim.setFromUnitVectors(source.normalize(),dest.normalize())
    b.getWorldQuaternion(q).premultiply(aim).premultiply(b.parent.getWorldQuaternion(parent).invert())
    b.quaternion.copy(q).normalize()
  }
  function leg(l, target) {
    l.hip.getWorldPosition(h); l.knee.getWorldPosition(k); l.ankle.getWorldPosition(a)
    l.ankle.getWorldQuaternion(boot)
    goal.copy(target).sub(toe).add(a) // same toe offset from the ankle
    axis.copy(goal).sub(h)
    const raw = axis.length()
    if (raw < 1e-5) return
    axis.divideScalar(raw)
    const d=clamp(raw,Math.abs(l.a-l.b)+.008,l.a+l.b-.006)
    const along=(d*d+l.a*l.a-l.b*l.b)/(2*d)
    pole.copy(k).sub(h).addScaledVector(axis,-axis.dot(from.copy(k).sub(h)))
    if(pole.lengthSq()<1e-7) {
      pole.set(0,0,1).applyQuaternion(l.hip.parent.getWorldQuaternion(q))
      pole.addScaledVector(axis,-axis.dot(pole))
    }
    pole.normalize()
    newKnee.copy(h).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,l.a*l.a-along*along)))
    goal.copy(h).addScaledVector(axis,d)
    drive(l.hip,from.copy(k).sub(h),to.copy(newKnee).sub(h))
    l.knee.getWorldPosition(k); l.ankle.getWorldPosition(a)
    drive(l.knee,from.copy(a).sub(k),to.copy(goal).sub(k))
    l.ankle.quaternion.copy(l.knee.getWorldQuaternion(parent).invert().multiply(boot)).normalize()
  }
  const target=new Vector3(), shift=new Vector3()
  return {
    reset(){for(const l of limbs) if(l) l.held=false},
    update(root,action,dt,left,right,weight,cut=false,leftLift=0,rightLift=0,maxShift=.30){
      if(!weight) {this.reset(); return}
      root.updateWorldMatrix(true,true)
      for(let i=0;i<2;i++){
        const l=limbs[i]
        if(!l)continue
        const contact=i===0?left:right
        l.toe.getWorldPosition(toe)
        const floor=action?.sample?.(toe.x,toe.z)?.y
        const height=Number.isFinite(floor)&&Math.abs(floor-root.position.y)<.46 ? floor : root.position.y
        if(contact>.025) {
          if(!l.held || cut){ l.spot.copy(toe); l.held=true }
          else if(action?.support)l.spot.addScaledVector(action.support,dt)
          const planted=action?.sample?.(l.spot.x,l.spot.z)?.y
          l.spot.y=Number.isFinite(planted)&&Math.abs(planted-height)<.23?planted:height
        } else l.held=false
        target.copy(toe)
        if(l.held){
          // A hard cut, stair lip or very fast travel is allowed to release
          // rather than stretching the leg or leaving the boot behind.
          shift.copy(l.spot).sub(toe).clampLength(0,maxShift)
          target.x+=shift.x*contact*weight
          target.z+=shift.z*contact*weight
          target.y=MathUtils.lerp(toe.y,l.spot.y+.024,contact*weight*(1-smoothstep(Math.abs(shift.y),.16,.30)))
        }
        const clearance=height+Math.max(.018,i===0?leftLift:rightLift)
        if(target.y<clearance)target.y=MathUtils.lerp(target.y,clearance,weight)
        if(target.distanceToSquared(toe)>1e-7)leg(l,target)
      }
    },
  }
}
