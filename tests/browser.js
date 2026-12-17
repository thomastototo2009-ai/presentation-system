import assert from 'node:assert/strict'
import { json } from 'node:stream/consumers'
import { points, raw, roof, point } from './hands.js'
import { local } from './chrome.js'

await local(async (p) => {
  const text = (id) => p.textContent('#' + id)
  // No configured track must be harmless, including for a music-on request.
  await p.click('#musicToggle')
  await p.getByText('Music off · choose a local audio file', { exact: true }).waitFor()
  assert.equal(await p.getAttribute('#musicToggle', 'aria-pressed'), 'false')
  await p.keyboard.press('n')
  assert.equal(await text('number'), '02')
  await p.keyboard.press('p')
  assert.equal(await text('number'), '01')
  // Exercise presenter audio with an in-memory silent WAV. No media fixture on disk.
  const wav = Buffer.alloc(8044)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(8000, 40)
  wav.fill(128, 44)
  await p.setInputFiles('#musicFile', { name: 'silent.wav', mimeType: 'audio/wav', buffer: wav })
  await p.click('#musicToggle')
  await p.getByText('Playing', { exact: true }).waitFor()
  await p.keyboard.press('.')
  assert.equal(await text('musicPercent'), '25%')
  await p.keyboard.press('o')
  assert.equal(await text('musicStatus'), 'Off')
  await p.click('#camera')
  await p.click('#voice')
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  await stage.waitForFunction(() => window.__ready)
  await p.waitForFunction(() => document.querySelector('#link').textContent === 'Stage connected')
  assert.equal(await stage.locator('video,audio,button,textarea,select,input').count(), 0)
  await p.keyboard.press('n')
  await stage.waitForFunction(() => window.presentation?.state().s > 0)
  await p.keyboard.press('n')
  assert.equal(await text('number'), '02')
  await stage.reload()
  await stage.waitForFunction(() => window.presentation?.state().s > 0)
  await stage.waitForFunction(
    () => window.presentation.state().stop === 1 && !window.presentation.state().transitioning,
  )
  await stage.keyboard.press('p')
  await p.waitForFunction(() => document.querySelector('#number').textContent === '01')
  await p.click('[data-key="f"]')
  await p.keyboard.press('n')
  assert.equal(await text('number'), '01')
  await p.keyboard.press('u')
  await p.click('[data-key="n"]')
  assert.equal(await text('number'), '02')
  await p.waitForFunction(() => !document.querySelector('#flight').textContent)
  await p.mouse.move(260, 210)
  await p.mouse.down()
  await p.mouse.move(320, 210)
  await p.mouse.up()
  assert.match(await text('action'), /rotate/)
  await p.mouse.down({ button: 'right' })
  await p.mouse.move(330, 225)
  await p.mouse.up({ button: 'right' })
  assert.match(await text('action'), /pan/)
  await p.keyboard.press('d')
  assert.match(await text('action'), /pan/)
  await p.keyboard.press('=')
  assert.match(await text('action'), /zoom in/)
  await p.keyboard.press('r')
  assert.match(await text('action'), /reset/)
  await p.fill('textarea', 'Private notes Friday next stage')
  await p.locator('textarea').press('n')
  assert.equal(await text('number'), '02')
  for (let i = 0; i < 20; i++) {
    await p.waitForTimeout(1000)
    const hands = await text('tracking'),
      voice = await text('speech')
    console.log(hands, voice)
    if (hands.includes('fps') && voice.startsWith('Listening')) break
    if (hands.startsWith('Camera ·') || voice.startsWith('Voice ·')) break
  }
  if (process.env.SNAP) {
    await p.screenshot({ path: 'test-results/presenter.png' })
    await stage.screenshot({ path: 'test-results/stage.png' })
  }
  await p.waitForFunction(() => document.querySelector('#tracking').textContent.includes('fps'))
  assert.match(await text('speech'), /Listening/)
  assert.ok((await p.locator('#picker option').count()) > 1)
  const saving = p.waitForEvent('download')
  await p.click('#export')
  const log = await json(await (await saving).createReadStream())
  assert.ok(log.frames.length)
  assert.ok(log.rendering.some((entry) => entry.fps > 0 && entry.width > 0))
  assert.equal(await stage.locator('#cadence').count(), 0)
  assert.ok(!JSON.stringify(log).includes('Private notes'))
  assert.deepEqual(log.voiceDetections, [])
  await p.click('#camera')
  await p.click('#voice')
  assert.equal(await text('tracking'), 'Camera off')
  assert.equal(await text('speech'), 'Voice off')
  assert.equal(await stage.locator('#diagnostics').count(), 0)
  await checkFeedback(p)
})

// After the real WASM smoke test, supply controlled worker outputs through
// the same camera callback. No fixture or debugging API ships to the viewer.
async function checkFeedback(p) {
  await p.reload()
  await p.evaluate(() => {
    const WorkerBase = window.Worker
    window.Worker = class {
      constructor(url, ...args) {
        if (url !== 'tracker.js') return new WorkerBase(url, ...args)
      }
      postMessage() {
        let t = performance.now()
        window.feed = (input, n = 1) => {
          for (let i = 0; i < n; i++) {
            t += 100
            this.onmessage({ data: { ...input, time: t } })
          }
        }
      }
      terminate() {}
    }
  })
  await p.click('#camera')
  await p.waitForFunction(() => typeof window.feed === 'function')
  const wrong = roof()
  wrong[0][4].x -= 0.17
  const evidence = await p.evaluate(
    ({ rotate, pan, zoom, wrong, reset, neutral, down, up, single }) => {
      const text = (id) => document.getElementById(id).textContent
      const evidence = {}
      for (const [id, input] of Object.entries({ rotate, pan, zoom })) {
        window.feed(input, 4)
        evidence[id] = text(id)
      }
      window.feed(wrong, 8)
      evidence.reason = text('triangleDetail')
      window.feed(reset, 4)
      evidence.hold = text('triangle')
      window.feed(reset, 10)
      evidence.action = text('action')
      window.feed(neutral, 5)
      window.feed(single, 10)
      evidence.single = text('down')
      window.feed(down, 5)
      evidence.progress = text('down')
      evidence.highlight = document.getElementById('diagnostics').classList.contains('pointing')
      window.feed(down, 10)
      evidence.stage = text('number')
      window.feed(up, 12)
      evidence.lock = text('gesture')
      evidence.lockedStage = text('number')
      window.feed(neutral, 4)
      window.feed(up, 5)
      evidence.reverseProgress = text('up')
      window.feed(up, 9)
      evidence.back = text('number')
      return evidence
    },
    {
      rotate: raw([points('fist', 0.3), points('pinch', 0.7)]),
      pan: raw([points('fist', 0.3), points('open', 0.7)]),
      zoom: raw([points('pinch', 0.3), points('pinch', 0.7)]),
      wrong: raw(wrong),
      reset: raw(roof()),
      neutral: raw([points('fist', 0.3), points('fist', 0.7)]),
      down: raw([point(180, 0.3), point(170, 0.7)]),
      up: raw([point(0, 0.3), point(-10, 0.7)]),
      single: raw([point(180, 0.3)]),
    },
  )
  for (const kind of ['rotate', 'pan', 'zoom']) assert.equal(evidence[kind], 'Active')
  assert.match(evidence.reason, /thumb/i)
  assert.match(evidence.hold, /300 \/ 650/)
  assert.equal(evidence.action, 'Gesture · reset')
  assert.match(evidence.progress, /400 \/ 500/)
  assert.equal(evidence.highlight, true)
  assert.equal(evidence.single, '1 / 2 pointing down')
  assert.match(evidence.reverseProgress, /400 \/ 500/)
  assert.equal(evidence.lockedStage, '02')
  assert.equal(evidence.back, '01')
  assert.equal(evidence.stage, '02')
  assert.equal(evidence.lock, 'Return to neutral')
  const saving = p.waitForEvent('download')
  await p.click('#export')
  const log = await json(await (await saving).createReadStream())
  assert.ok(
    log.distances.some(
      (d) => d.triangle?.thumbGap > 0.44 && d.triangle.missing.includes('Touch thumb tips'),
    ),
  )
  assert.ok(log.distances.some((d) => d.pose === 'triangle' && !d.triangle.missing.length))
  assert.deepEqual(
    log.events.map((e) => e.name),
    ['reset', 'next', 'previous'],
  )
  for (const direction of ['up', 'down']) {
    assert.ok(
      log.distances.some(
        (d) =>
          d.pose === direction &&
          d.pointHoldMs === 400 &&
          d.hands.every((h) => h.direction === direction),
      ),
    )
  }
  assert.ok(!JSON.stringify(log).includes('"points"'))
  await p.click('#camera')
  console.log(
    'PASS · live gesture rows, roof feedback and distances, live pointing, next, previous and neutral lock',
  )
}
