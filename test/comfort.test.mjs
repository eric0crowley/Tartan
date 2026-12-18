import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraComfort} from '../src/game/input/comfort.js'

function storage(initial=null,fail=false){
  let value=initial
  return {
    getItem(){if(fail)throw Error('private storage');return value},
    setItem(_key,next){if(fail)throw Error('private storage');value=next},
    value:()=>value,
  }
}

test('camera comfort follows reduced-motion by default and persists an explicit player choice',()=>{
  const calm=storage(), setting=cameraComfort({storage:()=>calm,prefers:()=>true})
  assert.equal(setting.on,true)
  assert.equal(setting.chosen,false)
  setting.set(false)
  assert.equal(setting.on,false)
  assert.equal(setting.chosen,true)
  assert.equal(calm.value(),'off')
  assert.equal(cameraComfort({storage:()=>calm,prefers:()=>true}).on,false,
    'an explicit choice overrides the operating-system preference')

  const regular=storage(), standard=cameraComfort({storage:()=>regular,prefers:()=>false})
  assert.equal(standard.on,false)
  standard.set(true)
  assert.equal(cameraComfort({storage:()=>regular,prefers:()=>false}).on,true)
})

test('camera comfort still works when browser storage is unavailable',()=>{
  const setting=cameraComfort({storage:()=>storage(null,true),prefers:()=>true})
  assert.equal(setting.on,true)
  setting.set(false)
  assert.equal(setting.on,false)
  assert.equal(setting.chosen,true)
})
