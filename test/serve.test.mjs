import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {webcrypto} from 'node:crypto'
import {serve} from '../scripts/serve.mjs'

const build='serve-test'
const dir=join('out',build)

test('local preview forwards chunked same-origin scene POSTs without trusting oversized bodies',async()=>{
  await rm(dir,{recursive:true,force:true})
  await mkdir(join(dir,'scene'),{recursive:true})
  await writeFile(join(dir,'index.html'),'test')
  await writeFile(join(dir,'scene','0123456789abcdef-0'),new Uint8Array([1,2,3,4]))
  const server=await serve(build,0)
  const origin=`http://127.0.0.1:${server.address().port}`
  try{
    const pair=await webcrypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
    const publicKey=new Uint8Array(await webcrypto.subtle.exportKey('raw',pair.publicKey))
    assert.equal(publicKey.byteLength,65)
    // Chromium can send this as chunked transfer encoding without Origin or
    // Content-Length. Fetch metadata plus a matching Referer let the preview
    // infer the origin, then its measured 65-byte body passes Worker checks.
    const stream=new ReadableStream({start(controller){controller.enqueue(publicKey.subarray(0,20));controller.enqueue(publicKey.subarray(20));controller.close()}})
    const response=await fetch(origin+'/scene/0123456789abcdef-0',{
      method:'POST',body:stream,duplex:'half',
      headers:{'sec-fetch-site':'same-origin',referer:origin+'/'},
    })
    assert.equal(response.status,200)
    assert.equal((await response.arrayBuffer()).byteLength,97)

    const oversized=await fetch(origin+'/scene/0123456789abcdef-0',{
      method:'POST',body:new Uint8Array(4097),headers:{origin},
    })
    assert.equal(oversized.status,413)
  }finally{
    await new Promise(resolve=>server.close(resolve))
    await rm(dir,{recursive:true,force:true})
  }
})
