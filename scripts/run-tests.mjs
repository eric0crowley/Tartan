// Cross-version test runner: runs every unit test in `test/*.test.mjs`.
// On Node < 22.5 where built-in `node:sqlite` is unavailable, SQLite-backed
// worker tests are reported clearly as skipped instead of failing hard.
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

let hasSqlite = false
try {
  await import('node:sqlite')
  hasSqlite = true
} catch {}

const testDir = resolve('test')
const all = readdirSync(testDir).filter(f => f.endsWith('.test.mjs')).sort()
const run = []
const skipped = []

for (const file of all) {
  const full = resolve(testDir, file)
  const src = readFileSync(full, 'utf8')
  const needsSqlite = /node:sqlite|from\s+['"]\.\/d1\.mjs['"]/.test(src)
  if (needsSqlite && !hasSqlite) {
    skipped.push(file)
  } else {
    run.push(full)
  }
}

if (skipped.length) {
  console.log(`[tests] Node ${process.version} lacks node:sqlite — skipping ${skipped.length} worker DB test(s): ${skipped.join(', ')}`)
}
const r = spawnSync(process.execPath, ['--test', ...run], { stdio: 'inherit' })
process.exit(r.status ?? 1)
