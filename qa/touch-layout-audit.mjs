// Full-city QA-only mobile geometry audit; emulated touch, not hardware.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(process.env.TARTAN_QA_SOURCE||'.cache/assessment/tartan')
const {chromium}=createRequire(root+'/package.json')('playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']})
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
const left=process.argv.includes('--left'),custom=process.argv.includes('--custom');
if(left||custom){const {presetHudLayout}=await import(pathToFileURL(resolve(root,'src/game/input/hudLayout.js')).href);const portrait=presetHudLayout('leftHand'); if(custom){portrait.stick.dx=35;portrait.jump.dx=-70};const layout=custom?{portrait,landscape:presetHudLayout('default')}:portrait;await page.addInitScript(data=>localStorage.setItem('tartan_new_dawn_v1',JSON.stringify({hudLayout:data})),layout)}
const errors=[];page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL(resolve(root,'out/qa-rendered-city.html')).href+'?quality=low',{timeout:30000})
 await page.locator('.primary[data-mm="new"]').tap({timeout:120000})
 await page.waitForFunction(()=>window.__qaRendered&&!document.querySelector('#tartan-main-menu')?.checkVisibility(),null,{timeout:120000})
 await page.waitForTimeout(5000)
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.waitForTimeout(4000);const activeLeft=custom?viewport.height>viewport.width:left
  const result=await page.evaluate((left)=>{
   const r=e=>{const x=e.getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height}}
   const combat=[...document.querySelectorAll('#tartan-touch-combat button')].map(e=>({name:e.dataset.combat,...r(e),hit:(()=>{const z=e.getBoundingClientRect();return e.contains(document.elementFromPoint(z.x+z.width/2,z.y+z.height/2))})()}))
   const others=[...document.querySelectorAll('.ink-controls .play [data-hold],.ink-controls .play .pause,#tartan-boost')].filter(e=>e.checkVisibility()).map(e=>({name:e.dataset.hold||e.id||'pause',...r(e)}))
   const zone=left?{x:innerWidth*.53,y:innerHeight*.50,w:innerWidth*.47,h:innerHeight*.50}:{x:0,y:innerHeight*.53,w:innerWidth*.47,h:innerHeight*.47}
   const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))
   return {viewport:[innerWidth,innerHeight],zone,combat,others,zoneOverlap:combat.map(b=>({name:b.name,area:overlap(b,zone)})),otherOverlap:combat.flatMap(a=>others.map(b=>({a:a.name,b:b.name,area:overlap(a,b)})).filter(x=>x.area>0))}
  },activeLeft)
  assert.equal(result.combat.length,6); console.log('LAYOUT',JSON.stringify(result)); assert(result.zoneOverlap.every(x=>x.area===0),'combat overlaps joystick zone'); assert.equal(result.otherOverlap.length,0,'combat overlaps movement controls'); for(const b of result.others)assert(b.x>=0&&b.y>=0&&b.x+b.w<=viewport.width&&b.y+b.h<=viewport.height,b.name+' clipped'); for(const b of result.combat){assert(b.x>=0&&b.y>=0&&b.x+b.w<=viewport.width&&b.y+b.h<=viewport.height, b.name+' clipped');assert(b.hit,b.name+' center occluded')}
  const cdp=await page.context().newCDPSession(page);const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}); const a=await page.evaluate(()=>{const p=__qaRendered.game.motor.position;return [p.x,p.z]});const start={x:activeLeft?Math.round(viewport.width*.90):65,y:Math.round(viewport.height*.90),id:1};console.log('WALK_TARGET',await page.evaluate(({x,y})=>{const e=document.elementFromPoint(x,y);return e?.id||e?.className||e?.tagName},start));await send('touchStart',start);await send('touchMove',{...start,y:start.y-55});await page.waitForTimeout(7000);const moving=await page.locator('.stick.moving').count();const b=await page.evaluate(()=>{const p=__qaRendered.game.motor.position;return [p.x,p.z]});
  const strike=result.combat.find(x=>x.name==='strike');const finger={x:Math.round(strike.x+strike.w/2),y:Math.round(strike.y+strike.h/2),id:2}; const forward={...start,y:start.y-55};await page.evaluate(()=>{window.__qaStrike=0;window.__qaEvents=[];for(const t of ['pointerdown','pointerup','pointercancel','lostpointercapture','touchstart','touchend','touchcancel'])window.addEventListener(t,e=>window.__qaEvents.push({type:e.type,target:e.target?.id||e.target?.dataset?.combat||e.target?.tagName,pointer:e.pointerId,touches:e.touches?.length}),true);document.querySelector('#tartan-touch-combat [data-combat=strike]').addEventListener('pointerdown',e=>{if(e.isTrusted)window.__qaStrike++},{once:true,capture:true})});await send('touchStart',forward,finger);await send('touchEnd',finger);const strikeEvents=await page.evaluate(()=>window.__qaStrike);console.log('EVENTS',JSON.stringify(await page.evaluate(()=>window.__qaEvents)));const stillMoving=await page.locator('.stick.moving').count();console.log('TWO_FINGER',JSON.stringify({strikeEvents,stillMoving}));assert.equal(strikeEvents,1);assert(stillMoving,'joystick released during combat');await send('touchEnd');const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);console.log('WALK',JSON.stringify({viewport,a,b,distance,moving}));assert(moving&&distance>.05,'touch walk failed');await cdp.detach()
 }
 console.log('PAGE_ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[])
}finally{await browser.close()}
