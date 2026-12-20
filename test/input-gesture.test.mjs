import test from 'node:test'
import assert from 'node:assert/strict'
import { isInPinchZone, canPinch } from '../src/game/input/pinch.js'
import { handForAnchor } from '../src/game/motion/strand.js'

test('pinch is confined to the central playfield, away from thumb-control edges',()=>{
  const w=400,h=800
  assert.equal(isInPinchZone({x:200,y:400},w,h),true)
  assert.equal(isInPinchZone({x:90,y:400},w,h),false)
  assert.equal(isInPinchZone({x:310,y:400},w,h),false)
  assert.equal(isInPinchZone({x:200,y:120},w,h),false)
  assert.equal(isInPinchZone({x:200,y:680},w,h),false)
})

test('pinch requires two central orbit touches that both began in-zone',()=>{
  const a={role:'orbit',pinchStart:true,x:140,y:300}
  const b={role:'orbit',pinchStart:true,x:260,y:500}
  assert.equal(canPinch(a,b,400,800),true)
  assert.equal(canPinch({...a,role:'action'},b,400,800),false)
  assert.equal(canPinch({...a,pinchStart:false},b,400,800),false)
  assert.equal(canPinch({...a,x:90},b,400,800),false)
})

test('swing anchor selects the matching right or left wrist across headings',()=>{
  for (const heading of [{x:0,z:-1},{x:1,z:0},{x:0,z:1},{x:-1,z:0}]) {
    const right={x:-heading.z,y:0,z:heading.x}
    const left={x:heading.z,y:0,z:-heading.x}
    assert.equal(handForAnchor(right,{x:0,y:0,z:0},heading),1,'right-side anchor selects right wrist')
    assert.equal(handForAnchor(left,{x:0,y:0,z:0},heading),-1,'left-side anchor selects left wrist')
  }
})
