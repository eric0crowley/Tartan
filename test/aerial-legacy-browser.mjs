// QA-only: compare optimized legacy swing-driver against the full original
// Rook driver, using the same live Three.js player and procedural poses.
// Requires out/r22-focus-fixture.html and out/r22-focus-legacy.html diagnostic builds.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const executablePath = process.env.CHROME || '/opt/playwright/browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'
async function sample(name) {
  const browser = await chromium.launch({ executablePath, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--single-process'] })
  try {
    const page = await browser.newPage({ viewport:{width:390,height:700}, hasTouch:true, isMobile:true }), errors=[]
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(pathToFileURL(process.cwd() + '/out/' + name).href+'?quality=low')
    await page.waitForFunction(() => document.querySelector('#dawn')?.hidden && window.__qa, null, {timeout:60000})
    const result = await page.evaluate(() => {
      const {game:g}=__qa, actor=g.actor, m=g.motor
      g.summit()
      const action={...m.action,mode:'swing',anchor:m.position.clone().add({x:8,y:16,z:-12}),hand:1,tension:.6,velocity:m.velocity.clone().set(5,2,-18),age:.5}
      const capture=()=>{
        actor.root.updateMatrixWorld(true)
        return ['Hips','Spine','Head','LeftHand','RightHand','LeftFoot','RightFoot'].flatMap(n=>{
          const b=actor.mocap.bones[n]
          return [...b.getWorldPosition(b.position.clone()).toArray(),...b.getWorldQuaternion(b.quaternion.clone()).toArray()]
        })
      }
      const samples=[]
      for (let i=0;i<18;i++) actor.update(i/60,1/60,18,false,action)
      samples.push(capture())
      action.mode='air'; action.anchor=null
      for (let i=0;i<12;i++) actor.update((18+i)/60,1/60,18,false,action)
      samples.push(capture())
      action.mode='jump'; action.velocity.y=8
      for (let i=0;i<12;i++) actor.update((30+i)/60,1/60,18,false,action)
      samples.push(capture())
      return samples
    })
    assert.deepEqual(errors,[])
    return result.flat()
  } finally { await browser.close() }
}
const legacy=await sample('r22-focus-legacy.html'), optimized=await sample('r22-focus-fixture.html')
assert.equal(legacy.length,optimized.length)
const max=Math.max(...legacy.map((x,i)=>Math.abs(x-optimized[i])))
assert.ok(max<1e-5, `legacy driver pose mismatch: ${max}`)
console.log(`ORIGINAL DRIVER SWING / AIR / JUMP PARITY PASS; ${legacy.length} values; max delta ${max}`)
