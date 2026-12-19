// Inspect generated HTML + manifest without guessing a deployment origin or changing acceptance tests.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(process.env.TARTAN_QA_SOURCE||'.cache/assessment/tartan')
const dir=resolve(root,process.argv[2]||'out/test')
const html=readFileSync(resolve(dir,'index.html'),'utf8')
const tags=Object.fromEntries([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)">/g)].map(([,k,v])=>[k,v]))
const required=['og:url','og:title','og:description','og:type','og:image','og:image:alt','twitter:title','twitter:description','twitter:image','twitter:image:alt','twitter:card']
const manifest=JSON.parse(readFileSync(resolve(dir,'manifest.webmanifest'),'utf8'))
const result={title:html.match(/<title>(.*?)<\/title>/)?.[1],manifestName:manifest.name,missing:required.filter(k=>!tags[k]),canonical:html.match(/<link rel="canonical" href="([^"]+)">/)?.[1]||null,legacyOriginInHtml:html.includes('https://swing.earthtojake.com/')}
console.log(JSON.stringify(result,null,2));if(result.missing.length||!result.canonical)process.exitCode=1
