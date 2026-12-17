// Real presenter, room-independent stage and the merged renderer, with a deterministic clock.
import assert from 'node:assert/strict'
import { local } from './chrome.js'
import { STOPS as source } from '../visual/src/story.js'
import { points, raw, point } from './hands.js'
const first = source.findIndex((s) => s.part === 2)
assert.ok(first > 0)
await local(async (p) => {
  assert.equal(Number(await p.textContent('#total')), source.length)
  for (let i = 0; i < first; i++) await p.keyboard.press('n')
  assert.equal(await p.isVisible('#pipette'), true)
  assert.equal(await p.textContent('#part'), 'Part 2')
  await p.evaluate(() => {
    const open = window.open.bind(window)
    window.open = (path, ...rest) => {
      const url = new URL(path, location.href)
      url.searchParams.set('capture', '1')
      return open(url, ...rest)
    }
  })
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  {
    await stage.waitForFunction(() => window.__ready)
    await p.waitForFunction(() => document.querySelector('#link').textContent === 'Stage connected')
    await stage.evaluate(() => {
      const apply = window.presentation.applyState.bind(window.presentation)
      window.presentation.applyState = (s) => {
        window.received = s
        apply(s)
      }
    })
    await p.keyboard.press('7')
  }
  const camera = async () =>
    stage.evaluate(() => {
      window.__capture.step(0.5)
      return window.__capture.worlds.pipette.camera.matrixWorld.toArray()
    })
  const seen = (key, value) =>
    stage.waitForFunction(([k, v]) => window.presentation.state().pipette?.[k] === v, [key, value])
  await seen('volumeUL', 20)
  assert.equal(await stage.locator('#pipette, button, audio').count(), 0)
  const model = () => stage.evaluate(() => window.presentation.state().pipette)
  // The model caps each physics tick at 100 ms. Let the rendered mechanism settle.
  const step = (seconds = 1) =>
    stage.evaluate((duration) => {
      if (duration > 1) window.__capture.step(duration - 1)
      for (let i = 0; i < 10; i++) window.__capture.step(0.1)
    }, seconds)
  const click = (key) => p.click('[data-key="' + key + '"]')
  await click('5')
  await seen('mode', 'reverse')
  await p.keyboard.press('6')
  await seen('mode', 'repeat')
  await click('4')
  await seen('mode', 'forward')
  await p.keyboard.press(']')
  await seen('tenths', '.2')
  assert.equal((await model()).indicator, '020')
  for (let i = 0; i < 4; i++) await p.keyboard.press(']')
  await seen('volumeUL', 21)
  assert.equal((await model()).indicator, '021')
  assert.equal((await model()).tenths, '.0')
  await p.fill('#volumeUL', '250')
  await p.click('#dial button[type=submit]')
  assert.match(await p.textContent('#volumeError'), /Refused/)
  await step()
  assert.equal((await model()).volumeUL, 21)
  await p.keyboard.press('8')
  await seen('indicator', '100')
  await p.keyboard.press(']')
  await seen('tenths', '.2')
  await click('7')
  await seen('volumeUL', 20)
  await step()
  const plungerHeight = () => stage.evaluate(() => window.__capture.worlds.pipette.anchor('plunger').y)
  const restY = await plungerHeight()
  await p.evaluate(() => {
    window.Worker = class {
      postMessage() {
        let t = performance.now()
        window.feed = (data, n) => {
          t = Math.max(t, performance.now() - 100)
          for (let i = 0; i < n; i++) this.onmessage({ data: { ...data, time: (t += 100) } })
        }
      }
      terminate() {}
    }
  })
  await p.click('#camera')
  await p.waitForFunction(() => !!window.feed)
  const feed = (l, x, y = 0, n = 1) =>
    p.evaluate(
      ([data, n]) => window.feed(data, n),
      [raw([points(l, 0.3), points('pinch', x).map((pt) => ({ ...pt, y: pt.y + y }))]), n],
    )
  const initial = await camera()
  await feed('fist', 0.65, 0, 5)
  await feed('fist', 0.7)
  await stage.waitForFunction(() => window.received.yaw > 0)
  const rotated = await camera()
  assert.notDeepEqual(rotated, initial)
  await feed('pinch', 0.65, 0, 5)
  await feed('pinch', 0.7)
  await stage.waitForFunction(() => window.received.scale > 1)
  assert.notDeepEqual(await camera(), rotated)
  await feed('open', 0.7)
  await feed('open', 0.7, 0.06)
  await seen('plunger', 1)
  await step()
  const firstY = await plungerHeight()
  assert.ok(firstY < restY)
  await feed('open', 0.7, 0.12)
  await seen('plunger', 2)

  await step()
  assert.ok((await plungerHeight()) < firstY)
  const gesture = (hands, n = 15) => p.evaluate(([data, n]) => window.feed(data, n), [raw(hands), n])
  const neutral = () => gesture([points('open', 0.3), points('open', 0.7)], 5)
  await neutral()
  await seen('plunger', 0)
  await step()
  assert.ok(Math.abs((await plungerHeight()) - restY) < 0.01)

  async function arrive(n) {
    await stage.waitForFunction((n) => window.received.stage === n, n)
    await step(12)
    await p.waitForFunction(() => document.querySelector('#flight').textContent !== 'In flight')
    assert.equal(await stage.evaluate(() => window.presentation.state().s), n - 1)
    assert.equal(Number(await p.textContent('#number')), n)
  }
  await gesture([point(0, 0.3), point(0, 0.7)])
  await arrive(first)
  assert.match(await p.textContent('#nextStop'), /Break/)
  await step(3600)
  assert.equal(await stage.evaluate(() => window.presentation.state().s), first - 1)
  await neutral()
  await gesture([point(180, 0.3), point(180, 0.7)])
  await arrive(first + 1)
  await gesture([point(180, 0.3), point(180, 0.7)])
  assert.equal(Number(await p.textContent('#number')), first + 1)
  await p.click('#camera')
  console.log('PASS live camera, volume and plunger geometry, break holds and neutral lockout')
  const press = async (level) => {
    await click(level)
    await seen('plunger', level)
    await step()
  }
  for (let n = first + 2; n <= source.length; n++) {
    await p.keyboard.press('n')
    await arrive(n)
    const id = source[n - 1].id
    const mode = id.split('-')[0]
    if (!['forward', 'reverse', 'repeat'].includes(mode)) continue
    await seen('mode', mode)
    await step()
    if (id.endsWith('-aspirate')) {
      await press(mode === 'forward' ? 1 : 2)
      await press(0)
      assert.ok((await model()).content > 0)
    } else if (id.endsWith('-dispense')) {
      if (mode === 'repeat') {
        for (let i = 0; i < 4; i++) {
          await press(1)
          await press(0)
        }
        assert.equal((await model()).wellsFilled, 4)
      } else {
        await press(1)
        const state = await model()
        assert.ok(Math.abs(state.content - (mode === 'reverse' ? 0.3 * state.volumeUL : 0)) < 0.01)
        await press(0)
      }
      console.log('PASS live model response', mode)
    }
  }
  await p.keyboard.press('n')
  assert.equal(Number(await p.textContent('#number')), source.length)

  // Check the real public API independently of the presenter, including re-sends.
  const steps = await stage.evaluate((count) => {
    const api = window.presentation,
      capture = window.__capture
    let arrivals = 0
    addEventListener('presentation:stop', () => arrivals++)
    for (const dir of [-1, 1]) {
      for (let i = 1; i < count; i++) {
        const stage = dir === 1 ? i + 1 : count - i
        const prev = arrivals
        api.applyState({ stage })
        capture.step(0.05)
        api.applyState({ stage })
        capture.step(12)
        api.applyState({ stage })
        capture.step(10)
        if (arrivals !== prev + 1 || api.state().s !== stage - 1 || capture.transitioning())
          throw Error('Unexpected move at stage ' + stage)
      }
    }
    return arrivals
  }, source.length)
  assert.equal(steps, 2 * (source.length - 1))
  console.log(
    'PASS applyState forward and back with repeated states and simulated ten-second holds',
    steps,
  )
})
