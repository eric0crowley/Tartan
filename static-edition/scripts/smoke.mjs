import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import { join } from 'node:path'

const root = new URL('../', import.meta.url).pathname
const html = await readFile(join(root, 'dist/index.html'), 'utf8')
const launcher = await readFile(join(root, 'src/App.tsx'), 'utf8')
const gameHtml = await readFile(join(root, 'public/game/index.html'), 'utf8')
const gameScript = gameHtml.match(/assets\/(index-[\w-]+\.js)/)?.[1]
assert.ok(gameScript, 'game HTML references its main script')
const game = await readFile(join(root, 'public/game/assets', gameScript), 'utf8')
const sceneFiles = [...new Set([...game.matchAll(/scene\/([a-f0-9]{16}-\d+)/g)].map(match => match[1]))]
assert.ok(sceneFiles.length, 'game bundle references at least one scene block')
for (const scene of sceneFiles) {
  const block = await readFile(join(root, 'public/game/scene', scene))
  assert.ok(block.length > 0, `scene block ${scene} is present`)
}

assert.match(html, /lang="fa"\s+dir="rtl"/, 'built launcher declares Persian RTL')
assert.match(html, /طلوعی تازه/, 'built launcher contains the Persian title')
assert.match(launcher, /e\.origin!==location\.origin/, 'launcher only accepts same-origin iframe messages')
assert.match(launcher, /'webgl'\|'load'\|'timeout'/, 'launcher distinguishes graphics, load and timeout failures')
assert.match(launcher, /setLaunchId\(id=>id\+1\)/, 'retry creates a fresh game iframe')
assert.match(launcher, /key=\{launchId\}/, 'game iframe remounts after retry')
assert.match(launcher, /Capacitor\.isNativePlatform\(\)/, 'native app opens the actual game instead of the static web launcher')
assert.match(launcher, /mode==='trial'\?`\?launch=trial/, 'normal start opens the in-game home menu without skipping to gameplay')
assert.match(launcher, /onLoad=\{\(\)=>\{if\(mode!=='trial'\)setPhase\('playing'\)\}\}/, 'launcher hands over to the game when its home page loads')
for (const message of ['progress', 'ready', 'failed', 'home']) {
  assert.ok(game.includes(`tartan:"${message}"`), `game sends the ${message} bridge event`)
}
assert.ok(game.includes('get("launch")'), 'game responds to the launch query parameter')
assert.ok(game.includes('startRace()'), 'time trial can start from the launcher')
await access(join(root, 'public/game/LICENSE'))
await access(join(root, 'dist/game/index.html'))
console.log('Static edition smoke checks passed.')
