import { roomProxy } from './room/proxy.js'
import { createHash } from 'node:crypto'
import http from 'node:http'
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { extname, resolve, join } from 'node:path'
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
  // Optional read-only scene preview. Questions, vendor modules and assets stay
  // on this branch, exactly as they do in the room build.
  const preview = process.env.LESSON_VISUAL_SRC && resolve(process.env.LESSON_VISUAL_SRC)
  if (preview && !['main.js', 'story.js', 'stage.css'].every((f) => existsSync(join(preview, f))))
    throw Error('Invalid LESSON_VISUAL_SRC')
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
      // The presenter can request only the configured local track. No filename in the URL.
      if (req.url === '/api/music') {
        const file = process.env.BGM_FILE
        if (
          req.method !== 'GET' ||
          req.headers['x-presenter'] !== 'music' ||
          req.headers['sec-fetch-site'] !== 'same-origin' ||
          !file ||
          !/\.mp3$/i.test(file)
        )
          return reject()
        let stat
        try {
          stat = statSync(file)
        } catch {
          // Missing tracks or denied access to Downloads must not stop the lesson.
          return reject()
        }
        if (!stat.isFile()) return reject()
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': stat.size,
          'Cache-Control': 'no-store',
          'Cross-Origin-Resource-Policy': 'same-origin',
        })
        return createReadStream(file)
          .on('error', () => res.destroy())
          .pipe(res)
      }
      if (req.url.startsWith('/api/')) return proxy(req, res)
      if (req.method !== 'GET') return reject()
      const url = req.url.split('?')[0]
      const prefix = Object.keys(mounts).find((p) => url.startsWith(p))
      if (!prefix || !/^\/[a-zA-Z0-9_./-]*$/.test(url) || url.includes('..')) return reject()
      const external = preview && /^\/visual\/src\/[a-zA-Z0-9_-]+\.(js|css|mjs)$/.test(url)
      const file = external
        ? join(preview, url.slice('/visual/src/'.length))
        : root + mounts[prefix] + (url.slice(prefix.length) || 'index.html')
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
