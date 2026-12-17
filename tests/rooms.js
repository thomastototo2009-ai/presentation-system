import { stops, label } from '../web/journey.js'
import { record, records } from '../questions/records.js'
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
  presenter.on('pageerror', (e) => errors.push(e.message))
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
  const wire = []
  phone.on('websocket', (ws) => ws.on('framereceived', ({ payload }) => wire.push(JSON.parse(payload))))
  for (const file of [
    '/questions/questions.json',
    '/visual/content/questions.json',
    '/rooms/lesson.json',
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
    await stage.locator('#bars, button, video, textarea, input, meter, #roomStatus').count(),
    0,
  )
  assert.ok(await stage.evaluate(() => !!window.__capture))
  async function advance(n, key = 'n') {
    await presenter.keyboard.press(key)
    assert.equal(Number(await presenter.textContent('#number')), n)
    await stage.waitForFunction((scene) => {
      if (window.__capture.transitioning()) window.__capture.step(10)
      return window.presentation.state().s === scene - 1
    }, n)
    await presenter.waitForFunction(() => document.querySelector('#flight').textContent !== 'In flight')
  }
  function checkPrivate(events) {
    assert.doesNotMatch(
      JSON.stringify(events),
      /aggregate|counts|presenterNotes|hostToken|correct_index|correctIndex|explanation|reveal_en/,
    )
  }
  function checkPrompt(events, q) {
    checkPrivate(events)
    const { correct_index, reveal_en, ...safe } = q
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
    assert.equal(await stage.textContent('#stem'), q.stem_en)
    assert.equal(await stage.textContent('#context'), q.context_en ?? '')
    assert.deepEqual(await stage.locator('#choices div').allTextContents(), q.options_en.map(label))
    assert.equal(await stage.locator('.correct').count(), 0)
    assert.equal(await stage.textContent('#explanation'), '')
    assert.ok(
      await stage.evaluate(
        () => document.querySelector('#card').getBoundingClientRect().bottom <= innerHeight,
      ),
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
    await advance(++n)
    if (outage) {
      assert.equal(await stage.textContent('#explanation'), q.reveal_en)
      await presenter.getByText(/Reconnecting/).waitFor()
      assert.equal(await stage.isVisible('#join'), false)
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
    assert.deepEqual(response.find((e) => e.type === 'pad').question, q)

    assert.equal(await stage.textContent('#explanation'), q.reveal_en)
    assert.equal(await stage.locator('#choices .correct').textContent(), correct)
    assert.ok(
      await stage.evaluate(
        () => document.querySelector('#card').getBoundingClientRect().bottom <= innerHeight,
      ),
    )
    await api(students[0], answer, 409)
    attempted++
    console.log(q.code, '12 votes, 11 rejected duplicates, reveal verified')
  }
  for (let n = 2; n <= stops.length; n++) {
    const start = wire.length
    await advance(n)
    if (!stops[n - 1].code) continue
    const q = record(stops[n - 1].code)
    assert.equal(await presenter.inputValue('#questionSelect'), q.id)
    await exercise(q, n, start)
    n++
    if (q.code === 'Q-A5')
      for (const extra of records.filter((r) => r.code.startsWith('Q-B'))) {
        await advance(n - 1, 'p')
        await phone.waitForFunction(
          (stem) =>
            document.querySelector('h1').textContent === stem &&
            !document.querySelector('#why').textContent,
          q.stem_en,
        )
        const revisit = await api(students[0])
        checkPrivate(revisit)
        assert.equal(revisit.find((e) => e.type === 'pad').closed, true)
        const from = wire.length
        await presenter.selectOption('#questionSelect', extra.id)
        assert.equal(Number(await presenter.textContent('#number')), 19)
        await exercise(extra, n - 1, from)
      }
  }
  assert.equal(attempted, 11)
  assert.doesNotMatch(JSON.stringify(wire), /aggregate|counts|presenterNotes|hostToken/)
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
  await api(students[0], undefined, 404)
  // Lose the network before opening a fresh question and continue with hands up.
  await presenter.click('#room')
  await presenter.getByText(/0 joined/).waitFor()
  const fresh = (await presenter.textContent('#roomStatus')).match(/\d{6}/)[0]
  await phone.goto(url + '/#' + fresh)
  await phone.getByText(/Joined/).waitFor()
  await advance(20, 'p')
  outage = true
  await advance(19, 'p')
  await presenter.getByText(/Reconnecting/).waitFor()
  assert.equal(await stage.isVisible('#join'), false)
  assert.deepEqual(
    await stage.locator('#choices div').allTextContents(),
    record('Q-A5').options_en.map(label),
  )
  await advance(20)
  assert.equal(await stage.textContent('#explanation'), record('Q-A5').reveal_en)
  outage = false
  await phone.waitForFunction(
    (line) => document.querySelector('#why').textContent === line,
    record('Q-A5').reveal_en,
  )
  await presenter.getByText(/0 answered · voting closed/).waitFor()
  // Passing the entire reveal offline must not let a late vote in on revisit.
  await advance(19, 'p')
  const skipped = record('Q-B1')
  await presenter.selectOption('#questionSelect', skipped.id)
  await phone.getByText('Choose one answer').waitFor()
  outage = true
  await advance(20)
  await presenter.getByText(/Reconnecting/).waitFor()
  await advance(21)
  outage = false
  await phone.getByText(/Joined/).waitFor()
  await advance(20, 'p')
  await advance(19, 'p')
  await presenter.selectOption('#questionSelect', skipped.id)
  await phone.waitForFunction(
    (stem) => document.querySelector('h1').textContent === stem,
    skipped.stem_en,
  )
  assert.equal(await phone.textContent('#status'), 'Voting closed')
  assert.equal(await phone.textContent('#why'), '')
  assert.equal(await phone.locator('section button:disabled').count(), 4)
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
  // A room opened while an answer is already on screen starts closed for that question.
  await advance(20)
  await presenter.click('#room')
  await presenter.getByText(/0 joined/).waitFor()
  const late = (await presenter.textContent('#roomStatus')).match(/\d{6}/)[0]
  await phone.goto(url + '/#' + late)
  await phone.waitForFunction(
    (line) => document.querySelector('#why').textContent === line,
    skipped.reveal_en,
  )
  assert.equal(await phone.locator('section button:disabled').count(), 4)
  await presenter.click('#room')
  await phone.getByText(/Room closed/).waitFor()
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
