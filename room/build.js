// Materialise only the pinned Worker and contracts in an ignored build directory.
// The platform checkout is read-only. No private source goes in this repository.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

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
// Redirect only the pinned platform's lesson import. No second JSON dataset.
const core = src(worker + 'protocol.js')
const lessonImport =
  "import lesson from '../../../packages/contracts/src/lesson-body-to-dna.json' with {type:'json'};"
if (!core.startsWith(lessonImport)) throw Error('Platform lesson import changed')
write(
  worker + 'core.js',
  core.replace(lessonImport, "import { lesson } from '../../../../room/lesson.js'"),
)
for (const file of ['machine.ts', 'types.ts']) write(contracts + file, src(contracts + file))
execFileSync(
  resolve(repo, 'node_modules/.bin/tsc'),
  [
    '--noEmit',
    '--skipLibCheck',
    '--target',
    'es2022',
    '--module',
    'nodenext',
    '--resolveJsonModule',
    '--checkJs',
    'room/lesson.js',
  ],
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
