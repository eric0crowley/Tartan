// QA-only offline build: emulated touch, not a physical phone or production build.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(process.env.TARTAN_QA_SOURCE||'.cache/assessment/tartan')
const {chromium}=createRequire(root+'/package.json')('playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']})
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
const errors=[]; page.on('pageerror',e=>errors.push(e.message))
try {
 await page.goto(pathToFileURL(resolve(root,'out/qa-rendered-city.html')).href+'?quality=low',{timeout:30000})
 await page.locator('.primary[data-mm="new"]').tap({timeout:120000})
 await page.waitForFunction(()=>window.__qaRendered&&!document.querySelector('#tartan-main-menu')?.checkVisibility(),null,{timeout:120000})
 await page.waitForTimeout(10000)
 const canvas=await page.locator('#scene').evaluate(e=>{const r=e.getBoundingClientRect();const gl=e.getContext('webgl2');return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:e.width,bufferHeight:e.height,lost:gl.isContextLost()}})
 console.log('CANVAS',JSON.stringify(canvas)); assert.equal(canvas.width,390);assert.equal(canvas.height,844);assert.equal(canvas.lost,false)
 const controls={}; for(const selector of ['[data-hold="jump"]','[data-hold="dive"]','[data-hold="grip"]','.pause']){const e=page.locator('.ink-controls '+selector); const box=await e.boundingBox();controls[selector]=box;assert(await e.isVisible(),selector+' hidden');assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844,selector+' clipped')};console.log('CONTROLS',JSON.stringify(controls))
 const snap=()=>page.evaluate(()=>{const p=window.__qaRendered.game.motor.position; return [p.x,p.y,p.z]})
 console.log('HIT',JSON.stringify(await page.evaluate(()=>{const e=document.elementFromPoint(65,700);return {tag:e?.tagName,id:e?.id,cls:e?.className,outer:e?.outerHTML.slice(0,400),visible:[...document.querySelectorAll('dialog[open]')].length}}))); const a=await snap();const cdp=await page.context().newCDPSession(page);const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});const start={x:65,y:700,id:1};
 await send('touchStart',start);await send('touchMove',{...start,y:640});await page.waitForTimeout(10000);const moving=await page.locator('.stick.moving').count();const b=await snap();await send('touchEnd');const distance=Math.hypot(b[0]-a[0],b[2]-a[2]);console.log('TOUCH_WALK',JSON.stringify({a,b,distance,moving}));assert(moving,'joystick not active');assert(distance>.05,'no horizontal movement')
 await page.evaluate(()=>{window.__qaTouchStrike=0;document.querySelector('#tartan-touch-combat [data-combat=strike]').addEventListener('pointerdown',e=>{if(e.isTrusted)window.__qaTouchStrike++},{capture:true})}); await page.locator('#tartan-touch-combat [data-combat=strike]').tap({timeout:30000}); assert.equal(await page.evaluate(()=>window.__qaTouchStrike),1); console.log('TOUCH_STRIKE pointerdown received');
 await page.locator('.pause').tap({timeout:30000});await page.locator('dialog[open]').waitFor({timeout:30000});console.log('PAUSE open');console.log('PAGE_ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[])
} catch(e){console.error('TEST FAILED',e.stack);process.exitCode=1} finally {await browser.close()}
