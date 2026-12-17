import { chromium } from 'playwright-core'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { start } from '../server.js'

export async function local(test, args = [], { builtInCamera = false } = {}) {
  const server = start(0)
  await once(server, 'listening')
  let browser
  try {
    const origin = 'http://127.0.0.1:' + server.address().port
    browser = await chromium.launch({
      channel: 'chrome',
      headless: !builtInCamera,
      args: [
        ...(builtInCamera
          ? []
          : ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']),
        '--disable-background-timer-throttling',
        '--use-angle=metal',
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        ...args,
      ],
    })
    const context = await browser.newContext({ viewport: { width: 1366, height: 820 } })
    const external = [],
      errors = []
    await context.route('**/*', (route) => {
      const url = route.request().url()
      if (!/^https?:/.test(url) || new URL(url).origin === origin) return route.continue()
      external.push(url)
      return route.abort()
    })
    context.on('page', (p) => {
      p.on('pageerror', (err) => {
        errors.push(err.message)
        console.error(err.message.slice(0, 250))
      })
      p.on('console', (msg) => {
        // MediaPipe routes TensorFlow Lite's startup INFO through console.error.
        if (msg.type() === 'error' && !msg.text().startsWith('INFO: Created TensorFlow Lite'))
          errors.push(msg.text().slice(0, 250))
        if (['warning', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 250))
      })
    })
    if (builtInCamera) await context.grantPermissions(['camera'], { origin })
    const page = await context.newPage()
    await page.goto(origin)
    await test(page)
    assert.deepEqual(external, [])
    assert.deepEqual(errors, [])
    console.log('PASS · no external requests or page errors observed')
  } finally {
    server.close()
    server.closeAllConnections()
    await browser?.close()
  }
}
