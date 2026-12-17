// Exercise the presenter -> stage channel with an optional read-only draft stop
// list and an API spy. No scene geometry is required or modified.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { local } from './chrome.js'
import { STOPS } from '../visual/src/story.js'
import { points, raw } from './hands.js'
const real = process.env.LESSON_VISUAL_SRC
const draft = real ? resolve(real, 'story.js') : undefined
const source = draft
  ? (await import(resolve(draft))).STOPS
  : [
      ...STOPS,
      { id: 'added', part: 1, name: 'Extra stop' },
      { id: 'p200', part: 2, name: 'P200' },
      { id: 'reverse-demo', part: 2, name: 'Reverse' },
    ]
const first = source.findIndex((s) => s.part === 2)
assert.ok(first > 0)
await local(async (p) => {
  const ctx = p.context()
  if (!real) {
    await ctx.route('**/visual/src/story.js', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body:
          'export const STOPS=' +
          JSON.stringify(source) +
          ';export const holdsStill=s=>s.question||s.reveal',
      }),
    )
    await ctx.route('**/visual/src/main.js', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `window.presentation={
      applyState(s){window.received=s},
      state(){return {transitioning:false,question:false}},
      renderInfo(){return {width:1,height:1}}
    }`,
      }),
    )
  }
  await p.reload()
  assert.equal(Number(await p.textContent('#total')), source.length)
  for (let i = 0; i < first; i++) await p.keyboard.press('n')
  assert.equal(await p.isVisible('#pipette'), true)
  assert.equal(await p.textContent('#part'), 'Part 2')
  if (real)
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
  if (real) {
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
    stage.waitForFunction(([k, v]) => window.received?.pipette?.[k] === v, [key, value])
  await seen('volumeUL', 20)
  assert.equal(await stage.locator('#pipette, button, audio').count(), 0)
  await p.keyboard.press('5')
  await seen('mode', 'reverse')
  await p.keyboard.press('6')
  await seen('mode', 'repeat')
  await p.keyboard.press('8')
  await seen('indicator', '100')
  await p.keyboard.press(']')
  await seen('tenths', '.2')
  await p.evaluate(() => {
    window.Worker = class {
      postMessage() {
        let t = performance.now()
        window.feed = (data, n) => {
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
  const initial = real && (await camera())
  await feed('fist', 0.65, 0, 5)
  await feed('fist', 0.7)
  await stage.waitForFunction(() => window.received.yaw > 0)
  const rotated = real && (await camera())
  if (real) assert.notDeepEqual(rotated, initial)
  await feed('pinch', 0.65, 0, 5)
  await feed('pinch', 0.7)
  await stage.waitForFunction(() => window.received.scale > 1)
  if (real) assert.notDeepEqual(await camera(), rotated)
  await feed('open', 0.7)
  await feed('open', 0.7, 0.06)
  await seen('plunger', 1)
  await feed('open', 0.7, 0.12)
  await seen('plunger', 2)
  await p.click('#camera')
  await seen('plunger', 0)
  for (let n = first + 2; n <= source.length; n++) {
    await p.keyboard.press('n')
    await stage.waitForFunction((n) => window.received.stage === n, n)
    if (real)
      await stage.waitForFunction((n) => {
        if (window.__capture.transitioning()) window.__capture.step(10)
        return window.presentation.state().s === n - 1
      }, n)
    await p.waitForFunction(() => document.querySelector('#flight').textContent !== 'In flight')
    const id = source[n - 1].id
    for (const mode of ['forward', 'reverse', 'repeat'])
      if (id.startsWith(mode + '-')) await seen('mode', mode)
  }
  await p.keyboard.press('n')
  assert.equal(Number(await p.textContent('#number')), source.length)
  console.log(
    real ? 'PASS live draft camera and applyState delivery, stops' : 'PASS display API spy, stops',
    source.length,
    'Part 2 starts at',
    first + 1,
    'rotate, zoom, modes, volume and plunger',
  )
})
