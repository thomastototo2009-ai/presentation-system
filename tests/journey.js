import assert from 'node:assert/strict'
import { local } from './chrome.js'
import { points, point, roof, raw } from './hands.js'
import { stops } from '../web/journey.js'

await local(async (p) => {
  await p.click('#camera')
  await p.click('#voice')
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  await stage.setViewportSize({ width: 1920, height: 1080 })
  await stage.waitForFunction(() => window.__ready)
  await p.waitForFunction(
    () =>
      document.querySelector('#tracking').textContent.includes('fps') &&
      document.querySelector('#speech').textContent.startsWith('Listening'),
  )
  await stage.evaluate(() => {
    const api = window.presentation,
      apply = api.applyState.bind(api)
    api.applyState = (state) => {
      window.received = state
      apply(state)
    }
    window.samples = []
    function sample(t) {
      window.samples.push(t)
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  const arrive = async (n) => {
    const stop = stops[n - 1]
    await stage.waitForFunction(
      (n) => window.presentation.state().s === n - 1 && !window.presentation.state().transitioning,
      n,
    )
    await p.waitForFunction(() => document.querySelector('#flight').textContent !== 'In flight')
    const actual = await stage.evaluate(() => window.presentation.state())
    assert.equal(actual.id, stop.id)
    assert.equal(actual.stop, n - 1)
    assert.equal(actual.frozen, !!stop.qid)
    assert.equal(actual.reveal, !!stop.reveal)
    const card = stage.locator('.choice[style*="opacity: 1;"]')
    assert.equal(await card.locator('.opt').count(), stop.qid ? 4 : 0)
    assert.equal(await card.locator('.correct').count(), stop.reveal ? 1 : 0)
    assert.equal(await stage.locator('#choices').count(), 0)
    assert.equal(await stage.isVisible('#join'), false)
  }
  const run = process.env.QUICK ? 7 : stops.length
  for (let n = 2; n <= run; n++) {
    await p.keyboard.press('n')
    await p.keyboard.press('n')
    await arrive(n)
    console.log(
      n,
      await p.textContent('#tracking'),
      await stage.evaluate(() => window.presentation.renderInfo()),
    )
  }
  const fps = await stage.evaluate(() => {
    const times = window.samples
    const frameTimes = times
      .slice(1)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b)
    return {
      fps: (1000 * frameTimes.length) / (times.at(-1) - times[0]),
      p95: frameTimes[Math.floor(0.95 * frameTimes.length)],
      frames: times.length,
    }
  })
  console.log('Chrome RAF during journey with simulated devices', fps)
  if (run === stops.length) {
    await p.keyboard.press('n')
    assert.equal(await p.textContent('#number'), String(stops.length))
  }
  await p.click('#voice')
  await p.click('#camera')
  // Feed actual gesture classification and dwell logic from synthetic landmarks.
  // Intercept only the camera worker, keeping the renderer and transport unchanged.
  await p.evaluate(() => {
    window.Worker = class {
      postMessage() {
        let t = performance.now()
        window.feed = (data, n) => {
          // A real flight can take longer than the preceding synthetic clip.
          // Start each burst on the current camera clock, preserving gaps.
          t = Math.max(t, performance.now() - 100)
          for (let i = 0; i < n; i++) this.onmessage({ data: { ...data, time: (t += 100) } })
        }
      }
      terminate() {}
    }
  })
  await p.click('#camera')
  await p.waitForFunction(() => !!window.feed)
  const feed = async (hands, n = 5) => p.evaluate(([data, n]) => window.feed(data, n), [raw(hands), n])
  const rest = () => feed([points('open', 0.3), points('open', 0.7)])
  await rest()
  for (const [left, right, field] of [
    ['fist', 'pinch', 'yaw'],
    ['fist', 'open', 'x'],
    ['pinch', 'pinch', 'scale'],
  ]) {
    await feed([points(left, 0.3), points(right, 0.7)])
    await feed([points(left, 0.3), points(right, 0.74)], 1)
    await stage.waitForFunction((field) => window.received?.[field] > (field === 'scale' ? 1 : 0), field)
  }
  await feed([points('pinch', 0.3), points('pinch', 0.68)], 1)
  await stage.waitForFunction(() => window.received.scale < 1)
  await feed(roof(), 10)
  await stage.waitForFunction(
    () => window.received.scale === 1 && !window.received.x && !window.received.yaw,
  )
  await rest()
  await feed([point(0, 0.3), point(0, 0.7)], 18)
  await arrive(run - 1)
  await rest()
  await feed([point(180, 0.3), point(180, 0.7)], 18)
  await arrive(run)
  await p.click('#camera')
  console.log(
    'PASS · gesture replay through real r187 scene, including zoom both ways, reset, back and forward',
  )
})
