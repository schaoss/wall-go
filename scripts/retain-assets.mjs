import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Only hashed Vite output is safe to reuse across versions.
const hashed = /^[a-zA-Z0-9_.-]+-[a-zA-Z0-9_-]{8}\.(js|css|woff2?|png|svg|webp)$/
const manifest = 'current-assets.json'

// Check the complete public tree, including files copied from earlier builds.
const staticFiles = new Set([
  '_headers', 'apple-touch-icon.png', 'board.svg', 'cover.png', 'favicon.ico',
  'mark.svg', 'robots.txt', 'sitemap.xml',
])
const page = /^(?:(?:es|ja|ko|zh-Hans|zh-Hant)\/)?(?:rules\/)?index\.html$/
const card = /^share(?:-rules)?(?:-es|-ja|-ko|-zh-Hans|-zh-Hant)?\.png$/
const preview = /^assets\/preview-(chamber|classic|ink|night)\.svg$/

export function verifyPublic(dir, prefix = '') {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = prefix + entry.name
    if (entry.isDirectory()) {
      verifyPublic(join(dir, entry.name), file + '/')
      continue
    }
    const asset = prefix === 'assets/' && !entry.name.startsWith('.') && hashed.test(entry.name)
    if (!entry.isFile() || !(staticFiles.has(file) || page.test(file) || card.test(file) || preview.test(file) || asset)) {
      throw Error('Unexpected public file: ' + file)
    }
  }
}

export function prepare(release, repo, ref = 'HEAD') {
  const dir = join(release, 'public/assets')
  const current = readdirSync(dir).filter(name => hashed.test(name)).sort()
  if (!current.some(name => name.startsWith('index-'))) throw Error('Missing Vite entry')
  const git = (...args) => execFileSync('git', ['-C', repo, ...args])
  const history = git('rev-list', '--first-parent', '--max-count=2', ref).toString().trim().split('\n')
  for (const commit of history) {
    const tree = git('ls-tree', '--name-only', commit).toString().split('\n')
    // Both pre-migration releases had no manifest and contained only their own assets.
    const previous = tree.includes(manifest)
      ? JSON.parse(git('show', commit + ':' + manifest))
      : git('ls-tree', '--name-only', commit + ':public/assets').toString().split('\n').filter(x => hashed.test(x))
    if (!Array.isArray(previous) || !previous.length) throw Error('Missing release assets')
    for (const name of previous) {
      if (typeof name !== 'string' || !hashed.test(name)) throw Error('Invalid asset name')
      const bytes = git('show', commit + ':public/assets/' + name)
      const path = join(dir, name)
      if (!existsSync(path)) writeFileSync(path, bytes, { flag: 'wx' })
      else if (!readFileSync(path).equals(bytes)) throw Error('Asset name collision: ' + name)
    }
  }
  // Exclude inherited files so that the next build can retire them.
  writeFileSync(join(release, manifest), JSON.stringify(current) + '\n')
  const assets = readdirSync(dir).filter(name => hashed.test(name)).sort()
  const rules = assets.map(name => '/assets/' + name + '\n  Cache-Control: public, max-age=31536000, immutable\n')
  if (rules.length > 99) throw Error('Review the Workers static header rule limit')
  writeFileSync(join(release, 'public/_headers'), '/*\n  X-Wall-Go-Host: workers\n' + rules.join(''))
  console.log('Current assets: %d. Retained: %d.', current.length, assets.length - current.length)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  prepare(...process.argv.slice(2))
  verifyPublic(join(process.argv[2], 'public'))
}
