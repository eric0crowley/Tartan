import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('out/eng013', { recursive: true })
const bundle = await build({stdin:{contents:`import {createActionHud} from './src/game/actionHud.js';import {createHudEditor} from './src/game/input/hudEditor.js'; let saved; let actions=0;const hud=createActionHud({onStrike:()=>actions++}); const edit=createHudEditor({getLayout:()=>saved,onSave:x=>saved=x}); window.testHud={hud,edit,get actions(){return actions},get saved(){return saved}};`,resolveDir:process.cwd(),sourcefile:'harness.js'},bundle:true,write:false,format:'iife',platform:'browser'})
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl']})
for (const [name,width,height] of [['portrait',390,844],['landscape',844,390],['small',320,568]]) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  await page.setContent('<html><head></head><body><div class="ink-controls" hidden><div class="pad"><button data-hold="grip"></button><button data-hold="jump"></button><button data-hold="dive"></button><div class="stick"></div></div><div class="play"><button class="pause"></button></div></div></body></html>')
  await page.addStyleTag({content:readFileSync('src/game/input/controls.css','utf8')})
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  assert.equal(await page.locator('#tartan-touch-combat button').count(),5)
  await page.evaluate(()=>window.testHud.edit.open())
  for(const action of ['strike','heavy','guard','emote','moves']) {
    const item=page.locator(`#tartan-touch-combat [data-combat="${action}"]`)
    const box=await item.boundingBox(); assert(box && box.width>0,`missing ${action}`)
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2); await page.mouse.down(); await page.mouse.move(box.x+box.width/2+15,box.y+box.height/2+10); await page.mouse.up()
    assert.equal(await item.getAttribute('data-hud-id'),`combat-${action}`)
    assert(await item.evaluate(el=>el.classList.contains('selected')),`not selected ${action}`)
    assert.notEqual(await item.evaluate(el=>el.style.translate), '', `not moved ${action}`)
  }
  assert.equal(await page.evaluate(()=>window.testHud.actions), 0, 'editing must not trigger combat')
  await page.screenshot({path:`out/eng013/${name}-editor.png`})
  await page.evaluate(()=>window.testHud.edit.save())
  assert.equal(await page.locator('.ink-controls').getAttribute('hidden'),'')
  assert.equal(await page.locator('#tartan-touch-combat').getAttribute('hidden'),'')
  await page.evaluate(()=>window.testHud.hud.update(0,false))
  await page.locator('#tartan-touch-combat [data-combat=strike]').dispatchEvent('pointerdown')
  assert.equal(await page.evaluate(()=>window.testHud.actions),1,'combat must work after editor closes')
  console.log(name,'five selectable/drag handlers, hidden restoration and combat dispatch PASS')
  await page.close()
}
await browser.close()
