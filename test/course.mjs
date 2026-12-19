// Fly the race with two simple pilots on the deterministic capture build
// and check the course is still a race: both finish, a newcomer's line takes
// about a minute or more and a practised one is clearly faster.
//
//   novice  holds swing and forward the whole way and steers, lazily, for
//           the next checkpoint. It never lets go and turns wide.
//   expert  steers tighter, looks through a ring to the next, zips on along
//           straights, and flies each ring at its height: it lets go to
//           drop onto one below and holds the swing to climb to one above.
//           On the finish roof both let go over it and walk to the middle.
//
// Run after npm run capture. Prints the time and the split at every ring.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright-core'
import { rings, facing, legs, version, windows } from '../src/game/routes/course.js'

const {values:{pilot,json,help,frames,trace,size='960x540',build='out/capture',query='',every:spacing='1',until,at,miss,maxTime='200'}}=parseArgs({options:{pilot:{type:'string'},miss:{type:'string'},
  query:{type:'string'},every:{type:'string'},until:{type:'string'},at:{type:'string'},maxTime:{type:'string'},
  json:{type:'string'},frames:{type:'string'},trace:{type:'string'},size:{type:'string'},build:{type:'string'},
  help:{type:'boolean'}}})
const [width,height,scale=1]=size.split(/[x@]/).map(Number)
if(help){
  console.log(`Usage: node test/course.mjs [--pilot novice,expert] [--json out.json] [--frames dir]
Flies the race with scripted pilots and checks both finish within the expected times.
--frames saves a picture every second of the run to the directory, --size WxH or WxH@2 for a phone's pixels (960x540).
--build DIR flies another capture build (out/capture). --query adds to the page's query string.
--every S takes the pictures S seconds apart (1), or --at S,S,... at those moments;
--until S stops the run S seconds in.
--trace N prints position, speed and mode every step from ring N on; --trace jumps logs per-tick state on jump attempts.
--miss N has the pilot pass ring N wide the first time and come back for it, to
  measure what a miss costs. --maxTime S extends the 200 s diagnostic cap without changing acceptance windows.
Set CHROME to override Chromium.`)
  process.exit(0)
}
const root=resolve(fileURLToPath(new URL('..',import.meta.url)),build)
assert(existsSync(join(root,'index.html')),'Run npm run capture first')
const cache=join(homedir(),'.cache/ms-playwright')
const executablePath=process.env.CHROME||(existsSync(cache)&&readdirSync(cache)
  .filter(n=>n.startsWith('chromium_headless_shell-')).sort().reverse()
  .map(n=>join(cache,n,'chrome-headless-shell-linux64/chrome-headless-shell')).find(existsSync))||undefined
const browser=await chromium.launch({executablePath,
  args:['--use-angle=swiftshader','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--enable-webgl']})
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css',
  '.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg'}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const every=6

async function fly(name){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale})
  page.setDefaultTimeout(300000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const path=resolve(root,url.pathname==='/'?'index.html':'.'+url.pathname)
    if(!path.startsWith(root+'/')||!existsSync(path))return route.abort()
    return route.fulfill({path,contentType:types[extname(path)]||'application/octet-stream'})
  })
  await page.goto('http://localhost/?proof'+(query?'&'+query:''))
  await page.waitForFunction(()=>window.study)
  const draw=frame=>page.evaluate(f=>study.draw(f),frame)
  // The summit, as the game starts it.
  let rec=await draw({reset:true,position:[94,460,294],heading:.3267,view:{yaw:-2.8149,pitch:.62,zoom:6.1},
    steps:1,width:320,height:180})
  const expert=name==='expert'
  const marks=[]
  const moments=at?at.split(',').map(Number):null
  let started=null,last=0,shot=moments?moments[0]:0,move=null
  // How often each move was used, to see the fast line uses the toolbox.
  const moves={},movesByRing=Array.from({length:rings.length},()=>({}))
  const controlsByRing=Array.from({length:rings.length},()=>({gripFrames:0,releases:0,runFrames:0,jumpPresses:0,diveFrames:0,whipPresses:0}))
  const jumpOutcomesByRing=Array.from({length:rings.length},()=>({attempts:0,anchorBefore:0,airBefore:0,zipTransitions:0,pointTransitions:0,unchanged:0}))
  let flown=0,low=0,above=0,lastZipStart=-Infinity,aim=0,seen=0,wide=miss===undefined?Infinity:+miss
  let stalledSince=null,lastRelease=-Infinity,releaseUntil=0
  const crossed=[]
  if(frames)mkdirSync(frames,{recursive:true})
  while(rec.t<+maxTime){
    // The pilot steers toward the game's current checkpoint. The reported mark
    // advances only when the race awards the checkpoint, so misses keep the
    // pilot focused on the actual outstanding target.
    const real=rec.race==='run'?rec.mark:0
    // The live race marker is authoritative: spherical checkpoints count from
    // any direction, so an estimated gate-plane crossing can abandon a target
    // before gameplay has actually awarded it.
    aim=real
    const mark=aim
    const [px,py,pz]=rec.position,vy=rec.v[1]
    const i=Math.min(rings.length-1,mark),ring=rings[i],[nx,nz]=facing(i)
    // Aim a little past the ring along its facing, so the line carries through.
    const d=Math.hypot(ring[0]-px,ring[2]-pz),lead=Math.min(18,d*.25)
    const speed=Math.hypot(rec.v[0],rec.v[2]),next=rings[i+1]
    if(rec.race==='run'&&speed<2&&d>ring[3]*2){
      stalledSince??=rec.t
      if(rec.t-stalledSince>2&&rec.t-lastRelease>1.5){
        releaseUntil=rec.t+.55
        lastRelease=rec.t
      }
    }else stalledSince=null
    const recover=rec.t<releaseUntil
    const noviceDrop=!expert&&ring[4]==='sphere'&&ring[1]<py-ring[3]&&
      d<speed*Math.sqrt(2*(py-ring[1])/9.8)+25
    // The expert looks through a ring to the one after once it is close.
    // It cuts the corner only while that line still goes through this ring.
    // A checkpoint is a sphere in the real game, not a hoop in the XZ
    // projection. Keep the current target until the 3D line to the next one
    // actually passes through this sphere; a horizontal-only test can abandon
    // a low ring while the pilot is still far above or below it.
    const gap=next&&(()=>{
      const ax=next[0]-px,ay=next[1]-py,az=next[2]-pz,l=ax*ax+ay*ay+az*az||1
      const t=Math.max(0,Math.min(1,((ring[0]-px)*ax+(ring[1]-py)*ay+(ring[2]-pz)*az)/l))
      return Math.hypot(px+ax*t-ring[0],py+ay*t-ring[1],pz+az*t-ring[2])
    })()
    const early=expert&&next&&mark>0&&d<Math.max(12,speed*.35)&&gap<ring[3]*.45
    // To measure what a miss costs, the pilot can be told to pass one ring
    // wide of its rim the first time, then come back for it.
    if(aim>wide)wide=Infinity
    const off=i===wide?ring[3]+8:0
    const want=early&&!off?Math.atan2(next[0]-px,next[2]-pz):Math.atan2(ring[0]+nx*lead+nz*off-px,ring[2]+nz*lead-nx*off-pz)
    const error=wrap(want-rec.yaw-Math.PI)
    const turn=expert?.07:.04
    const ticks=[]
    for(let k=0;k<every;k++){
      const tick={y:1,grip:true,run:expert,dx:Math.max(-turn,Math.min(turn,error/every*(expert?1:.65)))}
      if(expert&&rec.mode!=='wall'&&rec.race==='run'){
        // Past the first ring, on a straight and at about the next ring's
        // height, zip on for pace while there is pace to gain.
        if(aim>0&&Math.abs(ring[1]-py)<ring[3]*2&&k===0&&rec.mode==='air'&&!rec.anchor&&Math.abs(error)<2.8&&speed<66&&rec.t-lastZipStart>.85)tick.jump=true
      }
      // The expert flies each ring at its height: it lets go to drop onto
      // one below when a fall from here would arrive about there, and holds
      // the swing, which climbs, for one above. The novice only holds on.
      if(expert&&ring[4]==='sphere'&&rec.mode!=='wall'){
        const dy=ring[1]-py,fall=Math.sqrt(2*Math.max(0,-dy)/9.8)
        const drop=dy<-ring[3]*.5&&d<speed*fall*1.1+10
        const level=Math.abs(dy)<=ring[3]*.5&&d<Math.max(ring[3]*4,speed*1.5+10)
        if(drop||level){tick.grip=false;tick.dive=false;tick.jump=false}
        else if(dy>ring[3]*.5){
          tick.jump=false
          // For the two bridge spheres above the current swing arc, try the
          // game's zip without dropping the rope; measure this separately.
          if(i>=15&&rec.mode==='air'&&!rec.anchor&&d<Math.max(ring[3]*6,speed*1.5)&&rec.t-lastZipStart>.85){
            if(k===0)tick.jump=true
          }
        }
      }
      // A first-time pilot must release to descend when the checkpoint is
      // well below its swing arc; holding forever cannot reach the sphere.
      if(noviceDrop){tick.grip=false;tick.dive=false;tick.jump=false}
      // Recover from a true swing stall without changing course pass/fail.
      if(recover){tick.grip=false;tick.dive=false;if(k===0)tick.jump=rec.mode==='wall'}
      // The finish is a roof: let go when a fall from here lands about on
      // it, then walk to the middle. Off the edge, climb back up the wall.
      if(ring[4]==='finish'){
        const dy=ring[1]-py,fall=Math.sqrt(2*Math.max(0,-dy)/9.8)
        if(rec.mode==='ground'||rec.mode==='land'){tick.grip=false;tick.y=1}
        else if(rec.mode!=='wall'&&dy<-2&&d<speed*fall+4){tick.grip=false;tick.y=d>ring[3]?1:0;tick.jump=false}
      }
      ticks.push(tick)
      const ctl=controlsByRing[i]
      if(tick.grip)ctl.gripFrames++
      else ctl.releases++
      if(tick.run)ctl.runFrames++
      if(tick.jump)ctl.jumpPresses++
      if(tick.dive)ctl.diveFrames++
      if(tick.whip)ctl.whipPresses++
    }
    const picture=frames&&started!==null&&rec.t-started>=shot&&(!trace||rec.mark>=+trace)
    const requestedJump=ticks.some(t=>t.jump),anchorBefore=!!rec.anchor,modeBefore=rec.mode,moveBefore=rec.move,moveAgeBefore=rec.moveAge??Infinity
    rec=await draw({ticks,states:requestedJump,blind:!picture,hide:false,...(picture?{width:width*scale,height:height*scale}:{})})
    if(requestedJump){
      if(trace==='jumps')console.log('  jump-attempt',i,rec.t.toFixed(2),'before',modeBefore,moveBefore,moveAgeBefore,anchorBefore,'states',JSON.stringify(rec.states?.map(s=>[s.before.mode,s.before.move,s.before.moveAge,s.before.anchor,s.after.mode,s.after.move,s.after.moveAge,s.after.anchor])))
      const outcome=jumpOutcomesByRing[Math.min(rings.length-1,i)]
      outcome.attempts++
      if(anchorBefore)outcome.anchorBefore++
      if(modeBefore==='air')outcome.airBefore++
      let currentMove=moveBefore,ageBefore=moveAgeBefore,zipTransition=false,pointTransition=false
      const states=rec.states||[]
      for(const state of states){
        const s=state.after
        const restarted=s.move!==currentMove||s.moveAge+.05<ageBefore
        if(restarted&&s.move==='zip')zipTransition=true
        if(restarted&&s.move==='point')pointTransition=true
        currentMove=s.move
        ageBefore=s.moveAge
      }
      if(zipTransition){outcome.zipTransitions++;lastZipStart=rec.t}
      else if(pointTransition){outcome.pointTransitions++;lastZipStart=rec.t}
      else outcome.unchanged++
    }
    if(picture){
      await page.screenshot({path:join(frames,name+'-'+String(Math.round(shot*100)).padStart(5,'0')+'.png')})
      shot=at?(moments.find(m=>m>rec.t-started)??Infinity):(Math.floor((rec.t-started)/+spacing)+1)*+spacing
    }
    if(trace&&rec.race!=='idle'&&rec.mark>=+trace)console.log('  ',rec.t.toFixed(1),rec.mark,rec.position.map(v=>+v.toFixed(1)).join(','),
      'v '+rec.v.map(v=>+v.toFixed(1)).join(','),Math.round(Math.hypot(...rec.v)),rec.mode,
      'yaw '+rec.heading.toFixed(2),'view '+rec.yaw?.toFixed(2),'wall '+JSON.stringify(rec.wall?.map(v=>+v.toFixed(2))),'aim '+want.toFixed(2),'err '+error.toFixed(2),
      'recover '+recover,'input '+JSON.stringify(ticks[0]),rec.move||'')
    if(rec.move!==move&&rec.race==='run'&&rec.move){
      moves[rec.move]=(moves[rec.move]||0)+1
      const tally=movesByRing[Math.min(rings.length-1,rec.mark)]
      tally[rec.move]=(tally[rec.move]||0)+1
    }
    move=rec.move
    // How high the line runs above the street, once the run is under way.
    if(rec.race==='run'&&rec.mark>1){flown++;if(py-ring[1]<70)low++;above+=py-ring[1]}
    if(rec.race==='run'&&started===null)started=rec.t
    if(aim!==seen){if(aim>seen&&started!==null)crossed.push([seen,...rec.position.map(Math.round),+(rec.t-started).toFixed(2)]);seen=aim}
    if((rec.race==='run'||rec.race==='done')&&rec.mark!==last){marks.push(+(rec.t-started).toFixed(2));last=rec.mark}
    if(rec.race==='done'||rec.race==='left'||until&&started!==null&&rec.t-started>+until)break
  }
  await page.close()
  assert.deepEqual(errors,[])
  return {name,crossed,state:rec.race,reached:rec.mark,time:marks.at(-1),splits:marks,moves,movesByRing,controlsByRing,jumpOutcomesByRing,low:Math.round(100*low/(flown||1)),height:Math.round(above/(flown||1)),position:rec.position.map(Math.round)}
}

const results=[]
try{
  for(const name of (pilot||'novice,expert').split(',')){
    const r=await fly(name)
    results.push(r)
    const at=legs.map(l=>l.name+' '+(r.splits[l.end-1]??'-')).join(', ')
    console.log(name+': '+r.state+' at ring '+r.reached+'/'+rings.length+', '+(r.state==='done'?r.time+' s':'stopped at '+r.position)+
      ' ('+at+')')
    console.log('  splits '+r.splits.join(' '))
    console.log('  after the drop: '+r.low+'% of the time under 70 m, '+r.height+' m above the ground on average')
    if(trace)console.log('  crossed '+JSON.stringify(r.crossed))
    console.log('  moves '+(Object.entries(r.moves).map(([k,n])=>k+' '+n).join(', ')||'none'))
    console.log('  moves by checkpoint '+JSON.stringify(r.movesByRing))
    console.log('  controls by checkpoint '+JSON.stringify(r.controlsByRing))
    console.log('  jump outcomes by checkpoint '+JSON.stringify(r.jumpOutcomesByRing))
  }
}finally{
  await browser.close()
}
if(json)writeFileSync(json,JSON.stringify({version,results},null,1))
for(const r of results){
  assert.equal(r.state,'done',r.name+' did not finish: it stopped at ring '+r.reached)
  const [low,high]=windows[r.name]
  assert(r.time>=low&&r.time<=high,r.name+' took '+r.time+' s, outside '+low+'-'+high+' s')
}
const [novice,expert]=['novice','expert'].map(n=>results.find(r=>r.name===n))
if(novice&&expert)assert(expert.time<novice.time*.85,'The practised line should be clearly faster')
console.log('Course checks passed')
