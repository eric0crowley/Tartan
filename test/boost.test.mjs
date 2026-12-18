import test from 'node:test'
import assert from 'node:assert/strict'
import {boostVelocity} from '../src/game/boost.js'
import {PHYSICS_VERSION} from '../src/game/motor.js'
import {physics,version} from '../src/game/routes/course.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`)

test('boost is invariant under a quarter-turn of velocity and camera',()=>{
  // A 90 degree rotation maps (x,z) to (z,-x), and yaw to yaw+π/2.
  for (const yaw of [0,.37,1.2,-2.3]) for (const power of [10,19,32]) {
    const a={x:8,y:-3,z:-14}, b={x:-14,y:-3,z:-8}
    boostVelocity(a,yaw,power,false)
    boostVelocity(b,yaw+Math.PI/2,power,false)
    near(b.x,a.z); near(b.z,-a.x); near(b.y,a.y)
  }
})

test('boost preserves launch and airborne vertical bounds',()=>{
  const ground={x:0,y:0,z:0};boostVelocity(ground,0,19,true)
  near(ground.x,0);near(ground.z,-19);near(ground.y,11.5)
  const falling={x:0,y:-100,z:0};boostVelocity(falling,0,19,false);near(falling.y,10.5)
  const rising={x:0,y:100,z:0};boostVelocity(rising,0,19,false);near(rising.y,28)
})

// Boost changes are allowed in timed runs; preserve the board key but mark
// each new row with the physics that produced it.
test('boost retune records the new physics without resetting the course board',()=>{
  assert.equal(PHYSICS_VERSION,'2.7')
  assert.equal(physics,PHYSICS_VERSION)
  assert.equal(version,'loop-15-p2.5')
})
