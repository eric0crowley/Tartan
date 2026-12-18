// Serve a build from out/ through the same Worker handler as the deployment.
// node scripts/serve.mjs [--build build|test|capture|edge] [--port 4173] [--board]
// --board adds a leaderboard and play counts kept in memory until the server stops.
import {once} from 'node:events'
import {createServer} from 'node:http'
import {access,readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {parseArgs} from 'node:util'
import worker from '../worker/index.js'

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.woff':'font/woff','.mp3':'audio/mpeg','.adpcm':'application/octet-stream','.ico':'image/x-icon','.png':'image/png',
  '.jpg':'image/jpeg','.webmanifest':'application/manifest+json'}

export async function serve(build,port,host='127.0.0.1',bindings={}){
  const home=new URL('../out/'+build+'/',import.meta.url)
  await access(new URL('index.html',home))
  const ASSETS={
    async fetch(input){
      const {pathname}=new URL(input.url||input)
      // Like the asset host, serve page.html for /page.
      const name=pathname==='/'?'index.html':'.'+pathname+(/^\/[\w-]+$/.test(pathname)?'.html':'')
      const file=new URL(name,home)
      if(!file.href.startsWith(home.href))return new Response(null,{status:404})
      try{
        const data=await readFile(file)
        const type=types[extname(file.pathname)]||'application/octet-stream'
        return new Response(data,{headers:{'Content-Type':type}})
      }catch{return new Response(null,{status:404})}
    }
  }

  const server=createServer(async(req,res)=>{
    try{
      const host=req.headers.host
      const protocol=/^(localhost|127\.0\.0\.1)(:|$)/.test(host)?'http':'https'
      const origin=protocol+'://'+host
      const headers={}
      for(const key of ['origin','content-length','content-type','sec-fetch-site','referer'])if(req.headers[key])headers[key]=req.headers[key]
      // Some headless Chromium builds omit Origin on same-origin fetch POSTs.
      // The Worker requires it for encrypted scene delivery; only infer it
      // when Fetch Metadata and Referer independently confirm this host.
      if(!headers.origin&&headers['sec-fetch-site']==='same-origin'){
        try{if(new URL(headers.referer).origin===origin)headers.origin=origin}catch{}
      }
      const init={method:req.method,headers}
      if(req.method==='POST'){
        // Browser fetches with a typed-array body may arrive chunked, without
        // Content-Length. Drain the actual body and set its measured length so
        // the Worker can validate encrypted scene requests (exactly 65 bytes).
        const chunks=[]
        let size=0
        for await(const part of req){
          size+=part.length
          if(size>4096){
            res.writeHead(413,{'Content-Length':'0'})
            res.end()
            return
          }
          chunks.push(part)
        }
        const body=Buffer.concat(chunks)
        headers['content-length']=String(body.length)
        init.body=body
      }
      const request=new Request(protocol+'://'+host+req.url,init)
      const result=await worker.fetch(request,{ASSETS,...bindings})
      res.writeHead(result.status,Object.fromEntries(result.headers))
      res.end(req.method==='HEAD'?undefined:Buffer.from(await result.arrayBuffer()))
    }catch{
      if(!res.headersSent)res.writeHead(400)
      res.end()
    }
  })
  server.listen(port,host)
  await once(server,'listening')
  return server
}

if(import.meta.main){
  const {values:{build,port,board}}=parseArgs({options:{build:{type:'string',default:'build'},port:{type:'string'},
    board:{type:'boolean'}}})
  const host=process.env.HOST||'127.0.0.1'
  const bindings=board?{PLAY:(await import('../test/d1.mjs')).database().db}:{}
  const server=await serve(build,Number(port||process.env.PORT||4173),host,bindings)
  // The board's scheduled recount, as the Worker config runs it when deployed.
  if(board){
    const recount=()=>worker.scheduled({},bindings,{waitUntil:work=>work.catch(()=>{})})
    recount()
    setInterval(recount,600000).unref()
  }
  console.log('Serving out/'+build+' on http://'+host+':'+server.address().port+'/')
}
