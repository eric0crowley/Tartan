import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:'/opt/playwright/browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--single-process']})
try {
 const page=await browser.newPage({viewport:{width:768,height:432}}), errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(process.cwd()+'/out/r22-focus-fixture.html').href+'?quality=low')
 await page.waitForFunction(()=>document.querySelector('#dawn')?.hidden&&window.__qa,{timeout:60000})
 await page.locator('.primary[data-mm="new"]').click()
 await page.waitForFunction(()=>!document.querySelector('#tartan-main-menu')?.checkVisibility())
 await page.keyboard.press('q')
 await page.waitForFunction(()=>window.__tartanMocap.bulletTime()>0,{timeout:5000})
 const active=await page.evaluate(()=>({slow:__tartanMocap.bulletTime(),scale:__qa.game.timeScale,dive:__qa.game.motor.action.dive}))
 assert.equal(active.scale,.43);assert.equal(active.dive,false)
 await page.keyboard.press('q')
 await page.waitForFunction(()=>window.__tartanMocap.bulletTime()===0,{timeout:5000})
 const end=await page.evaluate(()=>__qa.game.timeScale)
 assert.equal(end,1)
 const airborne=await page.evaluate(()=>{
   const g=__qa.game;g.motor.action.mode='air';g.motor.action.anchor=null
   const accepted=__tartanMocap.strike(true)
   return {accepted,clip:__tartanMocap.current(),airAttacking:g.actor.mocap.airAttacking}
 })
 assert.equal(airborne.accepted,true);assert.equal(airborne.clip,'kick_jump');assert.equal(airborne.airAttacking,true)
 assert.deepEqual(errors,[]);console.log('FOCUS KEY AND AIR KICK PASS',JSON.stringify({active,end,airborne}))
}finally{await browser.close()}
