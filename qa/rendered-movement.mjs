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
await page.keyboard.down('w');await page.waitForTimeout(7000);await page.keyboard.up('w');let b=await snap();console.log('AFTER WALK',JSON.stringify(b));let dist=Math.hypot(b.pos[0]-a.pos[0],b.pos[2]-a.pos[2]);console.log('HORIZONTAL DISTANCE',dist);
await page.keyboard.press('x');await page.waitForTimeout(5000);let c=await snap();console.log('AFTER X',JSON.stringify(c));console.log('ERRORS',JSON.stringify(errors));if(!(dist>0.05))throw Error('movement not observed');if(errors.length)throw Error('page errors');
}catch(e){console.log('TEST FAILED',e.message.split('\n')[0]);process.exitCode=1}finally{await browser.close()}
