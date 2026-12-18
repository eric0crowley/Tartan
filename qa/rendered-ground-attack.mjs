import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const root = resolve(process.env.TARTAN_QA_SOURCE || '.cache/assessment/tartan');
const require = createRequire(root + '/package.json');
const { chromium } = require('playwright-core');
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({executablePath:process.env.CHROME || '/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']});
const page=await browser.newPage({viewport:{width:480,height:270}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.log('PAGE CRASH'));
const snap=()=>page.evaluate(()=>{const g=window.__qaRendered.game,p=g.motor.position;return {pos:[p.x,p.y,p.z],mode:g.motor.action.mode,clip:g.actor.mocap.clip,combat:window.__tartanMocap.sparring()}});
try{await page.goto(pathToFileURL(resolve(root, 'out/qa-rendered-city.html')).href+'?quality=low',{timeout:30000});await page.locator('.primary[data-mm="new"]').click({timeout:120000});await page.waitForFunction(()=>window.__qaRendered&&!document.querySelector('#tartan-main-menu')?.checkVisibility(),null,{timeout:60000});
await page.waitForTimeout(10000);let a=await snap();console.log('BEFORE',JSON.stringify(a));
await page.keyboard.press('x');await page.waitForTimeout(10000);let b=await snap();console.log('AFTER GROUND X',JSON.stringify(b));console.log('ERRORS',JSON.stringify(errors));assert.equal(b.combat.hits, 1, 'ground attack should land once');if(errors.length)throw Error('page errors');
}catch(e){console.log('TEST FAILED',e.message.split('\n')[0]);process.exitCode=1}finally{await browser.close()}
