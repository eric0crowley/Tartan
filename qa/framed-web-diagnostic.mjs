// Observe the actual multi-file test build in a same-origin frame; never inject a game hook.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=resolve(process.env.TARTAN_QA_SOURCE||'.cache/assessment/tartan')
const {serve}=await import(pathToFileURL(resolve(root,'scripts/serve.mjs')).href)
const {chromium}=createRequire(root+'/package.json')('playwright-core')
const server=await serve('test',0), origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROME||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']})
const page=await browser.newPage({viewport:{width:600,height:315},serviceWorkers:'block'})
const events=[];page.on('console',m=>{if(m.type()==='error')events.push(['console',m.text()])});page.on('pageerror',e=>events.push(['pageerror',e.message]));page.on('requestfailed',r=>events.push(['requestfailed',new URL(r.url()).pathname,r.failure()?.errorText]));page.on('response',r=>{if(r.status()>=400)events.push(['response',new URL(r.url()).pathname,r.status()])})
try{
 await page.route(origin+'/frame-parent',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><iframe src="/" style="width:100vw;height:100vh;border:0"></iframe>'}))
 await page.goto(origin+'/frame-parent');const frame=page.frameLocator('iframe');await frame.locator('#poster').waitFor({timeout:30000});await frame.locator('#poster').click({timeout:30000})
 for(const delay of [30000,30000,30000,30000]){
  await page.waitForTimeout(delay)
  const f=page.frames().find(f=>f.url()===origin+'/')
  console.log('STATE',JSON.stringify(await f.evaluate(()=>({ready:document.readyState,dawn:document.querySelector('#dawn')?.className,message:document.querySelector('#dawn-message')?.textContent,progress:document.querySelector('#dawn-progress')?.getAttribute('aria-valuenow'),controls:!!document.querySelector('.ink-controls'),poster:!!document.querySelector('#poster')}))))
  console.log('EVENTS',JSON.stringify(events));if(await f.locator('.ink-controls').count())break
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
