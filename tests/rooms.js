import { stops as baseline, buildStops, label } from '../web/journey.js'
import { byCode, studentView, revealView } from '../visual/content/questions.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { once } from 'node:events'
import { start } from '../server.js'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const stops = process.env.LESSON_VISUAL_SRC
  ? buildStops((await import(resolve(process.env.LESSON_VISUAL_SRC, 'story.js'))).STOPS)
  : baseline
console.log('Room test with', stops.length, 'stops')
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
  presenter.on('pageerror', (e) => errors.push(e.message))
  await presenter.goto(origin)
  assert.equal(Number(await presenter.textContent('#total')), stops.length)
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
  const wire = []
  phone.on('websocket', (ws) => ws.on('framereceived', ({ payload }) => wire.push(JSON.parse(payload))))
  for (const file of [
    '/visual/content/questions.mjs',
    '/visual/content/questions.json',
    '/rooms/lesson.json',
    '/room/lesson.js',
    '/api/music',
  ]) {
    const res = await fetch(url + file)
    assert.equal(res.status, 404, file)
  }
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
  assert.deepEqual(await api(null), [])
  await api(students[1], { type: 'sync', seq: 100, stageId: null, showAnswer: true, revealed: [] }, 403)
  for (const type of ['stage_advance', 'reveal', 'room_close']) {
    await api(students[0], { type }, 403)
    await api(null, { type }, 403)
  }
  const popup = presenter.waitForEvent('popup')
  // Step the same renderer deterministically between checkpoints.
  await presenter.evaluate(() => {
    const open = window.open.bind(window)
    window.open = (path, ...args) => {
      const url = new URL(path, location.href)
      url.searchParams.set('capture', '1')
      return open(url, ...args)
    }
  })
  await presenter.click('#launch')
  const stage = await popup
  await stage.waitForSelector('#qr')
  assert.equal(
    await stage
      .locator('#bars, button, video, audio, textarea, input, meter, #roomStatus, #choices')
      .count(),
    0,
  )
  assert.ok(await stage.evaluate(() => !!window.__capture))
  const card = stage.locator('.choice[style*="opacity: 1;"]')
  const plain = (text) => text.replace(/[“”]/g, '"').replace(/[’′]/g, "'")
  async function advance(n, key = 'n', beforeArrival) {
    await presenter.keyboard.press(key)
    assert.equal(Number(await presenter.textContent('#number')), n)
    if (beforeArrival) {
      await stage.waitForFunction(() => window.__capture.transitioning())
      await beforeArrival()
    }
    await stage.waitForFunction((scene) => {
      if (window.__capture.transitioning()) window.__capture.step(10)
      return window.presentation.state().s === scene - 1
    }, n)
    await presenter.waitForFunction(() => document.querySelector('#flight').textContent !== 'In flight')
  }
  function checkPrivate(events) {
    assert.doesNotMatch(
      JSON.stringify(events),
      /aggregate|counts|presenterNotes|hostToken|figure|correct_index|correctIndex|explanation|reveal_en/,
    )
  }
  function checkPrompt(events, q) {
    checkPrivate(events)
    const safe = studentView(q)
    const pad = events.find((e) => e.type === 'pad')
    assert.deepEqual(pad.question, safe)
    assert.equal(pad.closed, false)
    return pad
  }
  mkdirSync('test-results', { recursive: true })
  const timings = []
  let outage = false
  await presenter.route('**/api/rooms/**', (route) => (outage ? route.abort() : route.continue()))
  let attempted = 0
  async function exercise(q, n, start) {
    await phone.waitForFunction((stem) => document.querySelector('h1').textContent === stem, q.stem_en)
    await presenter.getByText('0 answered', { exact: true }).waitFor()
    assert.equal(await phone.textContent('#context'), q.context_en ?? '')
    assert.deepEqual(await phone.locator('section button').allTextContents(), q.options_en.map(label))
    assert.equal(await phone.textContent('#why'), '')
    assert.equal(await stage.evaluate(() => window.presentation.state().frozen), true)

    await stage.waitForSelector('#qr')
    assert.equal(await stage.textContent('#code'), 'Scan to join · ' + roomCode)
    assert.equal(await card.count(), 1)
    assert.equal(plain(await card.locator('.qt').textContent()), q.stem_en)
    assert.deepEqual(
      (await card.locator('.opt > span:last-child').allTextContents()).map(plain),
      q.options_en,
    )
    assert.equal(await card.locator('.correct').count(), 0)
    assert.equal(await card.locator('.why').textContent(), '')
    if (q.figure) assert.equal(await card.locator('.diagram,.cchart').count(), 1)
    const bounds = await card.boundingBox()
    assert.ok(
      bounds.x + bounds.width <= (await stage.locator('#join').boundingBox()).x,
      q.code + ' QR overlap',
    )
    assert.ok(
      bounds.y + bounds.height <= (await stage.evaluate(() => innerHeight)),
      q.code + ' card clipped',
    )
    const answer = { type: 'answer', stageId: q.id, choice: 0 }
    await api(students[0], { ...answer, choice: 4 }, 400)
    checkPrompt(await api(students[0]), q)
    await phone.locator('section button').last().click()
    await phone.getByText(/Answer saved · D/).waitFor()
    const sent = Date.now()
    await Promise.all(
      students.map(async (id, i) => {
        const pad = checkPrompt(await api(id, { ...answer, choice: i % 4 }), q)
        assert.equal(pad.choice, i % 4)
      }),
    )
    await presenter.getByText('12 answered', { exact: true }).waitFor()
    timings.push(Date.now() - sent)
    assert.equal(await stage.locator('#distribution').isVisible(), false)
    assert.equal(await stage.textContent('#distribution'), '')
    assert.deepEqual(
      await presenter.locator('meter').evaluateAll((ms) => ms.map((m) => m.value)),
      [3, 3, 3, 3],
    )
    await Promise.all(
      students.map(async (id, i) => {
        assert.equal((await api(id, join)).studentId, id)
        await api(id, { ...answer, choice: (i + 1) % 4 }, 409)
        assert.equal(checkPrompt(await api(id), q).choice, i % 4)
      }),
    )
    if (q.code === 'Q-B5') {
      // Block upgrades for the rest of the run to exercise the long poll fallback.
      await phone.addInitScript(() => {
        window.WebSocket = class {
          constructor() {
            setTimeout(() => this.onclose(), 10)
          }
          close() {}
        }
      })
    }
    await phone.reload()
    await phone.getByText(/Answer saved · D/).waitFor()
    assert.equal(await phone.locator('section button:disabled').count(), 4)
    assert.equal(await presenter.textContent('#roomStatus'), 'Room ' + roomCode + ' · 12 joined')
    checkPrivate(wire.slice(start))
    if (!attempted) assert.ok(wire.slice(start).some((e) => e.type === 'pad' && e.question?.id === q.id))
    assert.equal(await phone.isVisible('#retry'), false)
    if (['Q-A2', 'Q-A3', 'Q-A5', 'Q-B5'].includes(q.code)) {
      await stage.screenshot({ path: 'test-results/' + q.code + '.png' })
      await phone.screenshot({ path: 'test-results/phone-' + q.code + '.png' })
    }
    outage = q.code === 'Q-B4'
    await advance(++n, 'n', async () => {
      // Capture mode holds the real transition until explicitly stepped.
      checkPrivate(await api(students[0]))
      assert.equal(await phone.textContent('#why'), '')
    })
    if (outage) {
      assert.equal(plain(await card.locator('.why').textContent()), q.reveal_en)
      await presenter.getByText(/Reconnecting/).waitFor()
      assert.equal(await stage.isVisible('#join'), false)
      assert.equal(await stage.isVisible('#distribution'), false)
      assert.equal(await presenter.locator('#bars div').count(), 4)
      assert.equal(await phone.textContent('#why'), '')
      outage = false
    }
    await phone.waitForFunction(
      (line) => document.querySelector('#why').textContent === line,
      q.reveal_en,
    )
    const correct = label(q.options_en[q.correct_index], q.correct_index)
    assert.equal(await phone.locator('button.correct').textContent(), correct)
    const response = await api(students[0])
    assert.doesNotMatch(JSON.stringify(response), /aggregate|counts|presenterNotes|hostToken/)
    assert.deepEqual(response.find((e) => e.type === 'pad').question, {
      ...studentView(q),
      ...revealView(q),
    })

    assert.equal(plain(await card.locator('.why').textContent()), q.reveal_en)
    assert.equal(await card.locator('.correct .k').textContent(), 'ABCD'[q.correct_index])
    assert.equal(await stage.isVisible('#join'), false)
    await stage.waitForSelector('#distribution')
    assert.deepEqual(
      await stage.locator('#distribution progress').evaluateAll((bars) => bars.map((b) => b.value)),
      [3, 3, 3, 3],
    )
    const after = await card.boundingBox()
    const panel = await stage.locator('#distribution').boundingBox()
    assert.ok(after.x + after.width <= panel.x, q.code + ' distribution overlap')
    assert.ok(
      panel.x + panel.width <= (await stage.evaluate(() => innerWidth)),
      q.code + ' distribution clipped',
    )
    if (q.code === 'Q-A1') await stage.screenshot({ path: 'test-results/distribution.png' })
    assert.equal(after.x, bounds.x)
    assert.equal(after.width, bounds.width)
    assert.ok(
      after.y + after.height <= (await stage.evaluate(() => innerHeight)),
      q.code + ' reveal clipped',
    )
    await api(students[0], answer, 409)
    attempted++
    console.log(q.code, '12 votes, 11 rejected duplicates, reveal verified')
  }
  for (let n = 2; n <= stops.length; n++) {
    const start = wire.length
    await advance(n)
    const stop = stops[n - 1]
    if (!stop.question) continue
    await exercise(byCode(stop.qid), n, start)
    n++
  }
  assert.equal(attempted, 11)
  assert.doesNotMatch(JSON.stringify(wire), /aggregate|counts|presenterNotes|hostToken/)
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
  assert.equal(await phone.evaluate((code) => localStorage.getItem('journey-' + code), roomCode), null)
  await api(students[0], undefined, 404)
  // Use a fresh room just before the last question. No votes while disconnected.
  const lastQuestion = stops.findLastIndex((s) => s.question) + 1
  const q = byCode(stops[lastQuestion - 1].qid)
  for (let n = stops.length - 1; n >= lastQuestion - 1; n--) await advance(n, 'p')
  async function freshRoom() {
    await presenter.click('#room')
    await presenter.getByText(/0 joined/).waitFor()
    const code = (await presenter.textContent('#roomStatus')).match(/\d{6}/)[0]
    await phone.goto(url + '/#' + code)
  }
  await freshRoom()
  await phone.getByText(/Joined/).waitFor()
  outage = true
  await advance(lastQuestion)
  await presenter.getByText(/Reconnecting/).waitFor()
  assert.equal(await stage.isVisible('#join'), false)
  assert.deepEqual(
    (await card.locator('.opt > span:last-child').allTextContents()).map(plain),
    q.options_en,
  )
  await advance(lastQuestion + 1)
  assert.equal(plain(await card.locator('.why').textContent()), q.reveal_en)
  outage = false
  await phone.waitForFunction((line) => document.querySelector('#why').textContent === line, q.reveal_en)
  await presenter.getByText(/0 answered · voting closed/).waitFor()
  assert.equal(await stage.isVisible('#distribution'), false)
  await advance(lastQuestion, 'p')
  await phone.getByText('Voting closed').waitFor()
  assert.equal(await phone.textContent('#why'), '')
  assert.equal(await phone.locator('section button:disabled').count(), 4)
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
  await advance(lastQuestion + 1)
  await freshRoom()
  await phone.waitForFunction((line) => document.querySelector('#why').textContent === line, q.reveal_en)
  assert.equal(await phone.locator('section button:disabled').count(), 4)
  outage = true
  await presenter.click('#room')
  await presenter.getByText(/Close pending/).waitFor()
  await advance(lastQuestion, 'p')
  assert.equal(await stage.isVisible('#join'), false)
  outage = false
  await phone.getByText(/Room closed/).waitFor()
  await presenter.getByText(/Room closed · hands up/).waitFor()
  assert.deepEqual(errors, [])
  console.log('Concurrent submissions to presenter (ms)', timings)
  console.log(
    'PASS 132 votes, 121 duplicate rejections, rejoins, reveal privacy, HTTP fallback, outage and closure',
  )
} finally {
  await browser?.close()
  server?.close()
  await worker.stop()
}
