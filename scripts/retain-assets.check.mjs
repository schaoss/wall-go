import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { prepare } from './retain-assets.mjs'

test('retain two previous releases, exclude old HTML and reject collisions', t => {
  const base = mkdtempSync(join(tmpdir(), 'wallgo-check-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const history = join(base, 'repo')
  const git = (...args) => execFileSync('git', ['-C', history, ...args])
  mkdirSync(join(history, 'public/assets'), { recursive: true })
  git('init', '-q')
  function commit(name, files) {
    writeFileSync(join(history, 'public/assets', name), name)
    if (files) writeFileSync(join(history, 'current-assets.json'), JSON.stringify(files))
    git('add', '.')
    git('-c', 'user.email=test@example.invalid', '-c', 'user.name=CI', 'commit', '-q', '-m', 'fixture')
  }
  const out = join(base, 'site')
  const dir = join(out, 'public/assets')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index-12345678.js'), 'current')
  writeFileSync(join(history, 'public/index.html'), 'obsolete')
  writeFileSync(join(history, 'public/assets/photo.svg'), 'not hashed')
  commit('old-AAAAAAAA.js')
  commit('old-BBBBBBBB.css', ['old-BBBBBBBB.css'])
  prepare(out, history)
  assert.ok(!existsSync(join(dir, 'photo.svg')) && !existsSync(join(out, 'public/index.html')))
  assert.ok(existsSync(join(dir, 'old-AAAAAAAA.js')))
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'current-assets.json'))), ['index-12345678.js'])
  commit('old-CCCCCCCC.js', ['old-CCCCCCCC.js'])
  rmSync(join(dir, 'old-AAAAAAAA.js'))
  prepare(out, history)
  assert.ok(!existsSync(join(dir, 'old-AAAAAAAA.js')))
  assert.match(readFileSync(join(out, 'public/_headers'), 'utf8'), /old-BBBBBBBB.css\n  Cache-Control: .*immutable/)
  writeFileSync(join(dir, 'old-CCCCCCCC.js'), 'different')
  assert.throws(() => prepare(out, history), /collision/)
  commit('example', ['../../outside-AAAAAAAA.js'])
  assert.throws(() => prepare(out, history), /Invalid asset/)
})
