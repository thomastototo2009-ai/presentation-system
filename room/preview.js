// Run only for an approved isolated preview. A dry run never contacts the account.
import './build.js'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const publish = process.argv.includes('--publish')
const config = '.room-build/wrangler.json'
const credentials = '.room-build/preview.json'
const wrangler = resolve(
  process.env.ITP_REPO ?? '../interactive-teaching-platform',
  'node_modules/.bin/wrangler',
)
const fresh = () => ({
  name: 'journey-answers-' + randomBytes(6).toString('hex'),
  secret: randomBytes(32).toString('hex'),
})
if (publish && !existsSync(credentials)) {
  if (existsSync('.env.room')) throw Error('An answering room is already configured.')
  writeFileSync(credentials, JSON.stringify(fresh()), { mode: 0o600, flag: 'wx' })
}
const { name, secret } = publish ? JSON.parse(readFileSync(credentials, 'utf8')) : fresh()
const envFile = '.room-build/.env.preview'
writeFileSync(envFile, 'ROOM_SECRET=' + secret + '\n', { mode: 0o600 })
const args = ['deploy', '--config', config, '--name', name, '--secrets-file', resolve(envFile)]
if (!publish) args.push('--dry-run')
const log = execFileSync(wrangler, args, {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
  env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', NO_COLOR: '1' },
})
console.log(log)
if (publish) {
  const url = log
    .match(/https:\/\/[a-z0-9.-]+\.workers\.dev\b/g)
    ?.find((u) => new URL(u).hostname.startsWith(name + '.'))
  if (!url) throw Error('Check the deployed workers.dev URL before configuring .env.room.')
  writeFileSync('.env.room', 'ROOM_URL=' + url + '\nROOM_SECRET=' + secret + '\n', { mode: 0o600 })
  console.log('Preview configured. Restart the local presenter to enable Open room.')
}
