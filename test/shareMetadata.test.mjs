import test from 'node:test'
import assert from 'node:assert/strict'
import {originForBuild,shareMetadata} from '../scripts/share-metadata.mjs'
test('share origin is explicit, HTTPS and has no extra components',()=>{
  for(const value of ['', 'http://example.test','https://example.test/a','https://u:p@example.test','https://example.test/?x=1','invalid']) assert.throws(()=>originForBuild(value))
  assert.equal(originForBuild('https://example.test/'),'https://example.test')
})
test('share card escapes text and uses player only with a configured handle',()=>{
 const cfg={origin:'https://example.test',title:'A & "B"',description:'<game>',imageAlt:'city',version:'12',handle:''}
 const h=shareMetadata(cfg)
 assert.match(h,/A &amp; &quot;B&quot;/);assert.match(h,/&lt;game>/);assert.match(h,/summary_large_image/);assert.doesNotMatch(h,/twitter:player|twitter:site/)
 assert.match(shareMetadata({...cfg,handle:'@test'}),/content="player"/)
 assert.throws(()=>shareMetadata({...cfg,handle:'@not valid'}))
})
