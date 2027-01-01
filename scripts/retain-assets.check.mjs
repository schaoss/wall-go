import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { prepare, verifyPublic } from './retain-assets.mjs'

test('only publish site files, including after asset retention', t => {
  const dir = mkdtempSync(join(tmpdir(), 'wallgo-public-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'assets'))
  mkdirSync(join(dir, 'node_modules/.tmp'), { recursive: true })
  writeFileSync(join(dir, 'index.html'), 'home')
  writeFileSync(join(dir, 'assets/index-AAAAAAAA.js'), 'bundle')
  verifyPublic(dir)
  for (const name of ['.env', 'notes.tmp', 'assets/index-AAAAAAAA.js.map', 'node_modules/.tmp/app.tsbuildinfo']) {
    const file = join(dir, name)
    writeFileSync(file, 'private')
    assert.throws(() => verifyPublic(dir), /Unexpected public file/)
    rmSync(file)
  }
  symlinkSync('index.html', join(dir, 'cover.png'))
  assert.throws(() => verifyPublic(dir), /Unexpected public file/)
})

test('Workers build checks every retained AI Worker and requires at least one', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'wallgo-workers-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const { build } = JSON.parse(readFileSync(new URL('../cloudflare-build.json', import.meta.url), 'utf8'))
  const check = (branch = 'workers-dist') => spawnSync('sh', ['-c', build], {
    cwd, env: { WORKERS_CI_BRANCH: branch },
  }).status
  const assets = join(cwd, 'public/assets')
  mkdirSync(assets, { recursive: true })
  mkdirSync(join(cwd, 'public/zh-Hant/rules'), { recursive: true })
  writeFileSync(join(cwd, 'public/index.html'), 'home')
  writeFileSync(join(cwd, 'public/zh-Hant/rules/index.html'), 'rules')
  assert.equal(check(), 1)
  writeFileSync(join(assets, 'AIWorker-AAAAAAAA.js'), 'current')
  assert.equal(check(), 0)
  const previous = join(assets, 'AIWorker-BBBBBBBB.js')
  writeFileSync(previous, 'previous')
  assert.equal(check(), 0)
  assert.equal(check('main'), 1)
  writeFileSync(previous, '')
  assert.equal(check(), 1)
  writeFileSync(previous, 'previous')
  writeFileSync(join(cwd, 'public/CNAME'), 'old domain')
  assert.equal(check(), 1)
})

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
