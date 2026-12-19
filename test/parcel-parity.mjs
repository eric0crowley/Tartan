// Compare packed worker and main-thread district results one district at a
// time, without building or rendering the full city. Run after npm run build.
// This complements rather than replaces test/offload.mjs: it does not test
// applying parcels to the stage, city-wide ordering, or GPU uploads.
import * as es from 'esbuild'
import {chromium} from 'playwright-core'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {resolve} from 'node:path'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
const root=resolve('out/build/assets')
assert.ok(existsSync(root),'Run npm run build first')
const worker=readdirSync(root).find(x=>/^workshop-worker-.+\.js$/.test(x))
assert.ok(worker)
const source=`
import {makeStage} from './src/render/index.js';
import {brief,make} from './src/world/workshop.js';
import {builders} from './src/world/offloaded.js';
import {offscreen} from './src/world/offload.js';
import {workerPersianFont} from './src/world/worker-font.js';
import {Texture} from 'three';
async function digest(parcel){
 let h=2166136261,h2=0x9e3779b9,arrays=0,bytes=0,images=0,objects=0;
 const mix=n=>{h=Math.imul(h^n,16777619);h2=Math.imul(h2^n,2246822519)};
 const str=s=>{s=String(s);mix(s.length);for(let i=0;i<s.length;i++)mix(s.charCodeAt(i))};
 const data=a=>{mix(a.length);for(let i=0;i<a.length;i++)mix(a[i]);bytes+=a.length};
 function visit(v){
  if(v===null||typeof v!=='object'){str(typeof v);str(v);return}
  if(ArrayBuffer.isView(v)){str(v.constructor.name);arrays++;data(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));return}
  if(v instanceof ArrayBuffer){str('buffer');arrays++;data(new Uint8Array(v));return}
  if(v instanceof ImageBitmap||v instanceof OffscreenCanvas){
   str('image');str(v.width);str(v.height);images++;
   const c=new OffscreenCanvas(v.width,v.height),p=c.getContext('2d',{willReadFrequently:true});p.drawImage(v,0,0);data(p.getImageData(0,0,v.width,v.height).data);v.close?.();return
  }
  objects++;str(Array.isArray(v)?'array':'object');
  for(const key of Object.keys(v).sort())if(key!=='$order'){str(key);visit(v[key])}
 }
 visit(parcel);
 return {hash:(h>>>0).toString(16).padStart(8,'0')+(h2>>>0).toString(16).padStart(8,'0'),arrays,bytes,images,objects};
}
async function run(name){
 if(!await workerPersianFont({fonts:document.fonts}))throw Error('Font load failed');
 const ctx=makeStage(document.querySelector('canvas'),{sky:new Texture(),art:{east:new Texture(),flight:new Texture()},low:true});
 ctx.expanded=ctx.borough=ctx.crossing=true;
 const plan=brief(ctx), w=new Worker('/worker.js',{type:'module'});
 try{
  await new Promise((resolve,reject)=>{w.onmessage=e=>{if(e.data.ready)resolve()};w.onerror=reject});
  const response=new Promise((resolve,reject)=>{w.onmessage=e=>resolve(e.data);w.onerror=reject});
  w.postMessage({id:0,name,plan});
  const away=await response;if(away.error)throw Error(away.error);
  const a=await digest(away.parcel);away.parcel=null;window.gc?.();
  const {parcel}=await offscreen(()=>make(builders[name],plan));
  const b=await digest(parcel);ctx.renderer.dispose();
  return {name,worker:a,main:b};
 }finally{w.terminate()}
}
window.qa=run(new URL(location.href).searchParams.get('name'));
`;
const result=await es.build({stdin:{contents:source,resolveDir:resolve('.'),sourcefile:'ParityProbe.js'},bundle:true,write:false,format:'esm',loader:{'.woff2':'dataurl','.woff':'dataurl'},define:{__CAPTURE__:'false',__OFFLINE__:'false',__EDGE__:'false'},plugins:[{name:'raw',setup(b){b.onResolve({filter:/\?raw$/},a=>({namespace:'raw',path:resolve(a.resolveDir,a.path.slice(0,-4))}));b.onLoad({filter:/.*/,namespace:'raw'},a=>({contents:readFileSync(a.path,'utf8'),loader:'text'}))}}]});
await es.stop();const main=result.outputFiles[0].contents,wrk=readFileSync(resolve(root,worker));
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const item=path==='/main.js'?main:path==='/worker.js'?wrk:null;
 if(item)res.writeHead(200,{'content-type':'application/javascript'}).end(item);
 else if(path==='/')res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><canvas width="40" height="30"></canvas><script type="module" src="/main.js"></script>');
 else res.writeHead(404).end();
}).listen(0,'127.0.0.1');await new Promise(r=>server.on('listening',r));
const cache=join(homedir(),'.cache/ms-playwright')
const executablePath=process.env.CHROME||(existsSync(cache)&&readdirSync(cache)
 .filter(n=>n.startsWith('chromium_headless_shell-')).sort().reverse()
 .map(n=>join(cache,n,'chrome-headless-shell-linux64/chrome-headless-shell')).find(existsSync))||undefined
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--js-flags=--expose-gc'],headless:true});
try{
 for(const name of process.argv.slice(2).length?process.argv.slice(2):['foundry','blocks','uptown','links','tank','hoists']){
  const page=await browser.newPage({viewport:{width:112,height:64}});page.on('pageerror',e=>console.log('ERROR',e.stack));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?name='+name)
  const x=await page.evaluate(()=>window.qa);console.log(JSON.stringify(x));await page.close();
  assert.deepEqual(x.worker,x.main,name+' parcel differs');
 }
 console.log('PER-PARCEL PARITY PASS')
}finally{await browser.close();server.close()}
