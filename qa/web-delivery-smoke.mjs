// Worker-backed multi-file smoke test, no gameplay hooks, localhost test build only.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve(process.env.TARTAN_QA_SOURCE||'.cache/assessment/tartan')
const {serve}=await import(pathToFileURL(resolve(root,'scripts/serve.mjs')).href)
const {chromium}=createRequire(root+'/package.json')('playwright-core')
const server=await serve('test',0),origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROME||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process']})
const page=await browser.newPage({viewport:{width:480,height:270},serviceWorkers:'block'}),errors=[],failed=[]
page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push([r.url(),r.failure()?.errorText]));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
try{
 const scenePromise=page.waitForResponse(r=>new URL(r.url()).pathname.startsWith('/scene/'),{timeout:120000})
 await page.goto(origin+'/?quality=low',{timeout:30000});const res=await scenePromise; const req=res.request(),reqHeaders=await req.allHeaders(),path=new URL(res.url()).pathname
 console.log('SCENE',JSON.stringify({status:res.status(),method:req.method(),origin:reqHeaders.origin,bytes:req.postDataBuffer()?.length,headers:res.headers()}))
 assert.equal(res.status(),200);assert.equal(req.method(),'POST');assert.equal(reqHeaders.origin,origin);assert.equal(req.postDataBuffer()?.length,65);assert.equal(res.headers()['cross-origin-resource-policy'],'same-origin');assert.match(res.headers()['cache-control'],/no-store/)
 assert.equal((await page.request.get(origin+path)).status(),404);assert.equal((await page.request.post(origin+path,{data:req.postDataBuffer(),headers:{Origin:'null'}})).status(),404)
 await page.locator('#tartan-main-menu .primary[data-mm="new"]').waitFor({state:'visible',timeout:180000})
 console.log('MENU ready');await page.locator('#tartan-main-menu .primary[data-mm="new"]').click({timeout:30000});await page.waitForFunction(()=>!document.querySelector('#tartan-main-menu')?.checkVisibility(),null,{timeout:60000})
 const canvas=await page.locator('#scene').evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,lost:e.getContext('webgl2').isContextLost()}});console.log('GAME',JSON.stringify(canvas),'ERRORS',JSON.stringify(errors),'FAILED',JSON.stringify(failed));assert.deepEqual(canvas,{w:480,h:270,lost:false});assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
}finally{await browser.close();await new Promise(r=>server.close(r))}
