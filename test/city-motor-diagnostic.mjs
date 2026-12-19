// QA-only full-city collision test: the generated page deliberately does not
// upload or render city geometry and must never be used as a playable build.
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const build=readFileSync('scripts/build-offline.mjs','utf8'), needle='  setup(build) {\n'
assert.ok(build.includes(needle),'offline builder injection point missing')
const plugin="    // QA only: build the complete city and motor without uploading or drawing it.\n    build.onLoad({filter:/[/\\\\]src[/\\\\]main\\.js$/},({path})=>{\n      let source=readFileSync(path,'utf8');\n      if(!source.includes('ctx = makeStage(canvas, { sky, art, low, quality })') || !source.includes('if (!proof) game.summit()')) throw Error('QA injection point missing');\n      source=source.replace('ctx = makeStage(canvas, { sky, art, low, quality })', 'ctx = makeStage(canvas, { sky, art, low, quality }); ctx.send=null;ctx.finish=()=>{};ctx.prime=()=>{}');\n      source=source.replace('const game = play(ctx, asset)', 'const shapeCount=ctx.shapes.length; window.gc?.(); const heapBefore=performance.memory.usedJSHeapSize; const game = play(ctx, asset); const heapAfter=performance.memory.usedJSHeapSize');\n      source=source.replace('if (!proof) game.summit()', 'if (!proof) game.summit(); window.__qaCity={game,ctx,shapeCount,heapBefore,heapAfter}; console.log(\"QA FULL CITY MOTOR READY\",shapeCount); return;');\n      return {contents:source,loader:'js'};\n    });\n"
mkdirSync('out',{recursive:true})
writeFileSync('out/qa-city-motor-build.mjs',build.replace(needle,needle+plugin))
const diagnostic=resolve('out/qa-city-motor-diagnostic.html')
execFileSync(process.execPath,['out/qa-city-motor-build.mjs'],{env:{...process.env,TARTAN_OFFLINE_OUT:diagnostic},stdio:'inherit'})
const cache=join(homedir(),'.cache/ms-playwright')
const executablePath=process.env.CHROME||(existsSync(cache)&&readdirSync(cache)
  .filter(n=>n.startsWith('chromium_headless_shell-')).sort().reverse()
  .map(n=>join(cache,n,'chrome-headless-shell-linux64/chrome-headless-shell')).find(existsSync))||undefined
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--single-process','--enable-precise-memory-info','--js-flags=--expose-gc --max-old-space-size=380'],headless:true})
try{
 const page=await browser.newPage({viewport:{width:180,height:100}}), errors=[]
 page.on('pageerror',e=>{console.error('PAGEERROR',e.stack);errors.push(e.message)})
 page.on('console',m=>{if(m.text().startsWith('QA'))console.log(m.text())})
 await page.goto(pathToFileURL(diagnostic).href+'?quality=low',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.__qaCity,{timeout:120000})
 const result=await page.evaluate(()=>{
  const {game:g,shapeCount,heapBefore,heapAfter}=__qaCity, snap=()=>({x:g.motor.position.x,y:g.motor.position.y,z:g.motor.position.z,mode:g.motor.action.mode,clip:g.actor.mocap.clip,speed:g.motor.runSpeed})
  // Compare the hidden legacy driver's output with the pre-optimization
  // world-space walk → swing → air poses; this does not render the model.
  const capture=()=>{
    g.actor.root.updateMatrixWorld(true)
    return ['Hips','Spine','Head','LeftHand','RightHand','LeftFoot','RightFoot'].flatMap(n=>{
      const bone=g.actor.mocap.bones[n],q=bone.getWorldQuaternion(bone.quaternion.clone()),p=bone.getWorldPosition(bone.position.clone())
      return [...p.toArray(),...q.toArray()]
    })
  }
  for(let i=0;i<45;i++)g.step({y:1,walk:true},{})
  const poses=[capture()],m=g.motor,a=g.actor
  const swing={...m.action,mode:'swing',anchor:m.position.clone().add({x:8,y:16,z:-12}),hand:1,tension:.6,velocity:m.velocity.clone().set(5,2,-18),age:.5}
  for(let i=0;i<18;i++)a.update(i/60,1/60,18,false,swing)
  poses.push(capture());swing.mode='air';swing.anchor=null
  for(let i=0;i<12;i++)a.update((18+i)/60,1/60,18,false,swing)
  poses.push(capture());g.summit()
  const start=snap(),walk=[];for(let i=0;i<60;i++){g.step({y:1,walk:true},{});walk.push(snap())}
  const jump=[];for(let i=0;i<100;i++){g.step({y:1,walk:true,jump:i===0},{});jump.push(snap())}
  g.summit();const api=window.__tartanMocap
  api.preview('kick_spin',1.6);for(let i=0;i<60;i++)g.step({},{});
  const previewScore=api.sparring();api.preview(null);g.summit()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX',key:'x',bubbles:true}))
  const immediate={clip:api.current(),stats:api.sparring()};for(let i=0;i<5;i++)g.step({},{})
  const windup=api.sparring();for(let i=0;i<55;i++)g.step({},{});
  const contact=api.sparring();for(let i=0;i<20;i++)g.step({},{});
  const recovery=api.sparring()
  for(let i=0;i<80;i++){
    const clock=api.sparring().telegraph
    if(clock>0 && clock<=.23)break
    g.step({},{})
  }
  const beforeParry=api.sparring()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ',key:'j',bubbles:true}))
  const afterParry=api.sparring()
  return {shapeCount,heapBefore,heapAfter,poses,start,walk:walk.at(-1),walkGrounded:walk.filter(x=>x.mode==='ground').length,jumpMax:Math.max(...jump.map(x=>x.y)),jumpTake:jump.some(x=>x.clip==='jump'),last:jump.at(-1),previewScore,immediate,windup,contact,recovery,beforeParry,afterParry}
 })
 const reference=JSON.parse(readFileSync(new URL('./fixtures/hero-walk-swing-air.json',import.meta.url),'utf8')).flat()
 assert.equal(result.poses.flat().length,reference.length)
 assert.ok(result.poses.flat().every((x,i)=>Math.abs(x-reference[i])<1e-5),'walk/swing/air pose changed')
 delete result.poses
 assert.ok(result.shapeCount>1000);assert.ok(result.start.y>450&&result.start.mode==='ground')
 assert.ok(result.walkGrounded>45);assert.ok(result.walk.z<result.start.z-1)
 assert.ok(result.jumpMax>result.start.y+1);assert.ok(result.jumpTake)
 assert.equal(result.previewScore.hits,0);assert.equal(result.immediate.clip,'punch')
 assert.equal(result.immediate.stats.hits,0);assert.equal(result.windup.hits,0)
 assert.equal(result.contact.hits,1);assert.equal(result.recovery.hits,1)
 assert.ok(result.beforeParry.telegraph>0 && result.beforeParry.telegraph<=.23)
 assert.equal(result.afterParry.parries,1)
 assert.deepEqual(errors,[]);console.log('FULL CITY MOTOR AND COMBAT PASS',JSON.stringify(result))
}finally{await browser.close()}
