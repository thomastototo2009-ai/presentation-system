// Materialise only the pinned Worker and contracts in an ignored build directory.
// The platform checkout is read-only. No private source goes in this repository.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { records } from '../questions/records.js'
import { lesson } from './lesson.js'

const repo = resolve(process.env.ITP_REPO ?? '../interactive-teaching-platform')
const ref = 'd72b58cc0e4e69f0128f3d8ab46de437d42077c5'
const src = (path) => execFileSync('git', ['-C', repo, 'show', ref + ':' + path], { encoding: 'utf8' })
const out = '.room-build/'
const worker = 'apps/worker/src/'
const contracts = 'packages/contracts/src/'
function write(path, content) {
  mkdirSync(dirname(out + path), { recursive: true })
  writeFileSync(out + path, content)
}
write(worker + 'index.js', src(worker + 'index.js'))
write(worker + 'core.js', src(worker + 'protocol.js'))
for (const file of ['machine.ts', 'types.ts']) write(contracts + file, src(contracts + file))
// Keep optional display context outside the platform's frozen Lesson type.
const contexts = Object.fromEntries(records.filter((q) => q.context_en).map((q) => [q.id, q.context_en]))
write(contracts + 'lesson-body-to-dna.json', JSON.stringify({ ...lesson, contexts }))
write(
  'check.ts',
  `import type { Lesson } from './packages/contracts/src/types.ts'
const lesson: Lesson = ${JSON.stringify(lesson)}`,
)
execFileSync(
  resolve(repo, 'node_modules/.bin/tsc'),
  ['--noEmit', '--skipLibCheck', '--target', 'es2022', out + 'check.ts'],
  { stdio: 'inherit' },
)
for (const file of ['protocol.js', 'gateway.js']) copyFileSync('room/' + file, out + worker + file)
const config = JSON.parse(src('apps/worker/wrangler.jsonc'))
write(
  'wrangler.json',
  JSON.stringify(
    {
      ...config,
      name: 'journey-answer-preview',
      main: worker + 'gateway.js',
      assets: { directory: '../room/phone', binding: 'ASSETS' },
      workers_dev: true,
      preview_urls: false,
    },
    null,
    2,
  ),
)
