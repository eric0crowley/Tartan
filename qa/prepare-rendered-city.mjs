// Diagnostic build only. Run from the extracted, prepared Tartan source root.
import {readFileSync, writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const build=readFileSync('scripts/build-offline.mjs','utf8')
const needle='  setup(build) {\n'
if (!build.includes(needle)) throw Error('Missing builder injection point')
const injection=String.raw`    build.onLoad({filter:/[/\\]src[/\\]main\.js$/},({path})=>{
      let source=readFileSync(path,'utf8');
      const marker='const game = play(ctx, asset)';
      if (!source.includes(marker)) throw Error('Missing game injection point');
      source=source.replace(marker,marker+'; globalThis.__qaRendered={game,ctx}');
      return {contents:source,loader:'js'};
    });
`
writeFileSync('out/qa-rendered-build.mjs',build.replace(needle,needle+injection))
execFileSync(process.execPath,['out/qa-rendered-build.mjs'],{stdio:'inherit',env:{...process.env,TARTAN_OFFLINE_OUT:resolve('out/qa-rendered-city.html')}})
