import { roomProxy } from './room/proxy.js'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const modules = 'node_modules/'
const mounts = {
  '/visual/': 'visual/',
  '/assets/': 'visual/assets/',
  '/qr/': modules + 'qrcode-generator/',
  '/vision/': modules + '@mediapipe/tasks-vision/',
  '/vosk/': modules + 'vosk-browser/dist/',
  '/models/': 'models/',
  '/': 'web/',
}
const mime = {
  '.json': 'application/json',
  '.bin': 'application/octet-stream',
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.gz': 'application/gzip',
}
export function start(
  port = 4173,
  room = { url: process.env.ROOM_URL, secret: process.env.ROOM_SECRET },
) {
  const proxy = roomProxy(room)
  const map = readFileSync(root + 'web/stage.html', 'utf8').match(
    /<script type="importmap">([^<]+)<\/script>/,
  )[1]
  const hash = createHash('sha256').update(map).digest('base64')
  for (const path of [
    'models/hand_landmarker.task',
    'models/en-us-0.15.tar.gz',
    'visual/content/questions.json',
    'visual/content/questions.mjs',
    'visual/vendor/three/build/three.module.js',
    mounts['/qr/'] + 'qrcode.js',
    mounts['/vosk/'] + 'vosk.js',
    mounts['/vision/'] + 'vision_bundle.mjs',
  ]) {
    if (!existsSync(root + path)) throw Error('Missing ' + path + '. See README for offline setup.')
  }
  return http
    .createServer((req, res) => {
      const reject = () => res.writeHead(404).end()
      if (req.headers.host !== '127.0.0.1:' + req.socket.localPort) return reject()
      if (req.url.startsWith('/api/')) return proxy(req, res)
      if (req.method !== 'GET') return reject()
      const url = req.url.split('?')[0]
      const prefix = Object.keys(mounts).find((p) => url.startsWith(p))
      if (!prefix || !/^\/[a-zA-Z0-9_./-]*$/.test(url) || url.includes('..')) return reject()
      const file = root + mounts[prefix] + (url.slice(prefix.length) || 'index.html')
      const type = mime[extname(file)]
      const stat = statSync(file, { throwIfNoEntry: false })
      if (!type || !stat?.isFile()) return reject()
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stat.size,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': `default-src 'self'; script-src 'self' 'sha256-${hash}' 'unsafe-eval' blob:; ${url === '/stage.html' ? "style-src 'self' 'unsafe-inline';" : ''} img-src 'self' data:; worker-src 'self' blob:; connect-src 'self' blob: data:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'`,
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res)
    })
    .listen(port, '127.0.0.1')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  start().on('listening', () => console.log('Presenter at http://127.0.0.1:4173/'))
}
