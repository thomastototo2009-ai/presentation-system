import assert from 'node:assert/strict'
import { json } from 'node:stream/consumers'
import { points, raw, roof, profile } from './hands.js'
import { local } from './chrome.js'

await local(async (p) => {
  const text = (id) => p.textContent('#' + id)
  await p.click('#camera')
  await p.click('#voice')
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  await stage.waitForSelector('#number:not(:empty)')
  assert.equal(await stage.locator('video,button,textarea,select,input').count(), 0)
  await p.keyboard.press('n')
  await stage.waitForFunction(() => document.querySelector('#number').textContent === '02')
  await stage.reload()
  await stage.waitForFunction(() => document.querySelector('#number').textContent === '02')
  await stage.keyboard.press('p')
  await p.waitForFunction(() => document.querySelector('#number').textContent === '01')
  await p.click('[data-key="f"]')
  await p.keyboard.press('n')
  assert.equal(await text('number'), '01')
  await p.keyboard.press('u')
  await p.click('[data-key="n"]')
  assert.equal(await text('number'), '02')
  await p.mouse.move(260, 250)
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
    ({ rotate, pan, zoom, wrong, reset, neutral, together, hidden, apart }) => {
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
      window.feed(together, 2)
      window.feed(hidden, 3)
      evidence.progress = text('together')
      window.feed(hidden)
      evidence.prompt = text('gesture')
      evidence.highlight = document.getElementById('diagnostics').classList.contains('armed')
      evidence.gap = text('prayerDetail')
      window.feed(hidden, 20)
      evidence.armed = text('together')
      window.feed(apart, 10)
      evidence.stage = text('number')
      evidence.lock = text('gesture')
      return evidence
    },
    {
      rotate: raw([points('fist', 0.3), points('pinch', 0.7)]),
      pan: raw([points('fist', 0.3), points('open', 0.7)]),
      zoom: raw([points('pinch', 0.3), points('pinch', 0.7)]),
      wrong: raw(wrong),
      reset: raw(roof()),
      neutral: raw([points('fist', 0.3), points('fist', 0.7)]),
      together: raw([profile(0.44), profile(0.56)]),
      hidden: raw([profile()]),
      apart: raw([points('open', 0.3), points('open', 0.7)]),
    },
  )
  for (const kind of ['rotate', 'pan', 'zoom']) assert.equal(evidence[kind], 'Active')
  assert.match(evidence.reason, /thumb/i)
  assert.match(evidence.hold, /300 \/ 650/)
  assert.equal(evidence.action, 'Gesture · reset')
  assert.match(evidence.progress, /400 \/ 500/)
  assert.equal(evidence.highlight, true)
  assert.equal(evidence.prompt, 'Armed · open within 3 s')
  assert.match(evidence.gap, /1 hand · 1 upright · Wrist gap —/)
  assert.equal(evidence.armed, 'Armed · 1.0 s')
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
    ['reset', 'next'],
  )
  assert.ok(
    log.distances.some(
      (d) => d.handCount === 2 && d.wristDistance > 1 && d.wristDistance < 1.35 && d.pose === 'together',
    ),
  )
  assert.ok(
    log.distances.some(
      (d) =>
        d.handCount === 1 &&
        d.wristDistance === null &&
        d.armedRemainingMs === 3000 &&
        d.hands[0].fingerDegrees.length === 4,
    ),
  )
  assert.ok(!JSON.stringify(log).includes('"points"'))
  await p.click('#camera')
  console.log(
    'PASS · live gesture rows, roof feedback and distances, occluded prayer countdown, opening and lock',
  )
}
