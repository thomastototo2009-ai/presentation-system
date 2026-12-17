import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { once } from 'node:events'
import { start } from '../server.js'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const repo = resolve(process.env.ITP_REPO ?? '../interactive-teaching-platform')
const require = createRequire(repo + '/package.json')
process.env.WRANGLER_SEND_METRICS = 'false'
const { unstable_dev } = require('wrangler')
const secret = randomUUID()
const worker = await unstable_dev('.room-build/apps/worker/src/gateway.js', {
  config: '.room-build/wrangler.json',
  ip: '127.0.0.1',
  port: 0,
  local: true,
  inspect: false,
  logLevel: 'error',
  vars: { ROOM_SECRET: secret },
  persist: false,
  experimental: { disableExperimentalWarning: true, watch: false },
})
let server, browser
try {
  const url = 'http://127.0.0.1:' + worker.port
  server = start(0, { url, secret })
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  assert.equal((await fetch(url + '/rooms', { method: 'POST' })).status, 403)
  browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-angle=metal',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
    ],
  })
  const presenter = await browser.newPage()
  const errors = []
  for (const context of browser.contexts())
    context.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)))
  presenter.on('pageerror', (e) => console.error(e))
  await presenter.goto(origin)
  await presenter.click('#room')
  await presenter.waitForFunction(() =>
    document.querySelector('#roomStatus').textContent.includes('0 joined'),
  )
  const roomCode = (await presenter.textContent('#roomStatus')).match(/\d{6}/)[0]
  const path = url + '/rooms/' + roomCode
  const api = async (id, msg, expected = 200) => {
    const r = await fetch(path, {
      method: msg ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (id ?? '') },
      body: JSON.stringify(msg),
    })
    const payload = await r.json()
    assert.equal(r.status, expected, JSON.stringify(payload))
    return payload
  }
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  phone.on('pageerror', (e) => errors.push(e.message))
  const first = Date.now()
  const ws = phone.waitForEvent('websocket')
  await phone.goto(url + '/#' + roomCode)
  await phone.getByText('Joined', { exact: false }).waitFor()
  await ws
  console.log('Local mobile page joined in', Date.now() - first, 'ms')
  const join = { type: 'join', roomCode }
  const students = await Promise.all(
    Array.from({ length: 11 }, async () => (await api(null, join)).studentId),
  )
  assert.equal(new Set(students).size, 11)
  await presenter.getByText(/12 joined/).waitFor()
  const next = async (n = 1) => {
    for (let i = 0; i < n; i++) await presenter.keyboard.press('n')
  }
  await next(4)
  await phone.waitForSelector('section button')
  const prompt = await api(students[0])
  assert.doesNotMatch(
    JSON.stringify(prompt),
    /aggregate|counts|correctIndex|explanation|presenterNotes|hostToken/,
  )
  assert.deepEqual(await api(null), [])
  await api(students[1], { type: 'sync', seq: 100, stageId: null, revealed: [] }, 403)
  const popup = presenter.waitForEvent('popup')
  await presenter.click('#launch')
  const stage = await popup
  await stage.waitForSelector('#qr')
  assert.equal(await stage.locator('#choices div').count(), 4)
  assert.equal(
    await stage.locator('#bars, button, video, textarea, input, meter, #roomStatus').count(),
    0,
  )
  assert.equal(await stage.evaluate(() => window.presentation.state().frozen), true)
  const answer = { type: 'answer', stageId: 'q-carrier', choice: 0 }
  await api(students[0], { ...answer, choice: 4 }, 400)
  await phone.locator('section button').last().click()
  await phone.getByText(/Answer saved/).waitFor()
  const started = Date.now()
  await Promise.all(students.map((id, i) => api(id, { ...answer, choice: i % 4 })))
  await presenter.getByText('12 answered').waitFor()
  console.log('11 concurrent submissions to live presenter count in', Date.now() - started, 'ms')
  assert.deepEqual(
    await presenter.locator('meter').evaluateAll((ms) => ms.map((m) => m.value)),
    [3, 3, 3, 3],
  )
  for (const id of students) {
    assert.equal((await api(id, join)).studentId, id)
    await api(id, answer, 409)
  }
  // Exercise the same phone without a WebSocket upgrade.
  await phone.addInitScript(() => {
    window.WebSocket = class {
      constructor() {
        setTimeout(() => this.onclose(), 10)
      }
      close() {}
    }
  })
  await phone.reload()
  await phone.getByText(/Answer saved · D/).waitFor()
  assert.equal(await phone.locator('section button:disabled').count(), 4)
  assert.doesNotMatch(await phone.content(), /aggregate|counts|correctIndex|explanation|presenterNotes/)
  assert.equal(await presenter.locator('#roomStatus').textContent(), 'Room ' + roomCode + ' · 12 joined')
  mkdirSync('test-results', { recursive: true })
  await stage.screenshot({ path: 'test-results/checkpoint.png' })
  assert.equal(await phone.isVisible('#retry'), false)
  await phone.screenshot({ path: 'test-results/phone.png' })
  await next()
  await phone.getByText(/Answer · B/).waitFor()
  await api(students[0], answer, 409)
  await stage.close()
  await presenter.waitForFunction(() =>
    document.querySelector('#link').textContent.includes('disconnected'),
  )
  await next(3)
  await phone.getByText(/What if one amino/).waitFor()
  let outage = true
  await presenter.route('**/api/rooms/**', (route) => (outage ? route.abort() : route.continue()))
  await next(4)
  await presenter.getByText(/Reconnecting/).waitFor()
  assert.equal(await presenter.textContent('#number'), '13')
  assert.equal(await presenter.locator('#bars div').count(), 4)
  outage = false
  await phone.getByText(/One strand reads/).waitFor()
  await presenter.getByText(/12 joined/).waitFor()
  await next()
  await phone.getByText(/Answer · A/).waitFor()
  await next(2)
  await phone.getByText('Has a protein been made yet?').waitFor()
  await next()
  await phone.getByText(/Answer · C/).waitFor()
  await next(2)
  await phone.getByText(/The first codon/).waitFor()
  await next()
  await phone.getByText(/Answer · B/).waitFor()
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
  await api(students[0], undefined, 404)
  assert.deepEqual(errors, [])
  console.log(
    'PASS 12 students, reconnects, duplicates, host privacy, five checkpoints, reveal, outage, close',
  )
} finally {
  await browser?.close()
  server?.close()
  await worker.stop()
}
