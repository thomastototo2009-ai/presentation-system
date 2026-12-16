import test from 'node:test'
import assert from 'node:assert/strict'
import { Gestures, hand, pose, cameraPose } from '../web/gestures.js'
import { points, roof, raw } from './hands.js'
import { apply, initial, commands, speech, keys } from '../web/controls.js'

function rig() {
  const g = new Gestures(),
    actions = []
  let time = 0,
    state = initial
  function frames(kind, n = 1, props = {}, dt = 50) {
    for (let i = 0; i < n; i++) {
      const action = g.step({ kind, ...props }, (time += dt))
      if (action) {
        actions.push(action)
        state = apply(state, action)
      }
    }
  }
  return {
    frames,
    actions,
    get state() {
      return state
    },
  }
}
test('brief contact, unarmed opening, interrupted and expired holds', () => {
  const { frames, actions } = rig()
  frames('apart', 25)
  frames('together', 10) // 450 ms
  frames('apart')
  frames('together', 12)
  frames('lost')
  frames('apart')
  frames('together', 12)
  frames('opening', 61)
  frames('apart')
  frames('together', 12)
  frames('apart', 1, {}, 300)
  assert.deepEqual(actions, [])
})
test('ten 500 ms holds make ten single advances, no repeat through loss', () => {
  const r = rig()
  for (let i = 0; i < 10; i++) {
    r.frames('together', 11)
    r.frames('opening', 4)
    r.frames('apart', 15)
    r.frames('lost', 10)
    r.frames('together', 16)
    r.frames('apart', 10)
    r.frames('neutral', 6)
    assert.equal(r.state.stage, i + 2)
  }
  assert.deepEqual(r.actions, Array(10).fill(['next']))
})
test('two minutes of simulated idle, one-hand and open poses', () => {
  const r = rig()
  for (let i = 0; i < 2400; i++) r.frames(['idle', 'neutral', 'lost', 'apart'][i % 4])
  assert.equal(r.state, initial)
})
for (const kind of ['rotate', 'pan'])
  test(kind + ' clutch, dropout and rebase', () => {
    const r = rig()
    const point = (x) => ({ point: { x, y: 0.2 } })
    r.frames(kind, 5, point(0.2))
    r.frames(kind, 1, point(0.23))
    r.frames('idle', 1, point(0.3))
    r.frames(kind, 1, point(0.35))
    r.frames('lost')
    r.frames(kind, 5, point(0.5))
    r.frames(kind, 1, point(0.55), 300)
    assert.equal(r.actions.length, 1)
    assert.equal(r.actions[0][0], kind)
    assert.ok(r.actions[0][1] > 0)
  })
test('two pinches dwell, spread, close, release', () => {
  const r = rig()
  r.frames('zoom', 3, { span: 0.2 })
  r.frames('zoom', 2, { span: 0.25 })
  r.frames('zoom', 1, { span: 0.3 })
  assert.ok(r.state.scale > 1)
  r.frames('zoom', 1, { span: 0.25 })
  r.frames('idle')
  r.frames('zoom', 2, { span: 0.35 })
  assert.equal(r.actions.length, 2)
  assert.equal(r.state.scale, 1)
})
test('triangle requires a sustained hold and resets once', () => {
  const r = rig()
  r.frames('triangle', 12)
  r.frames('idle')
  assert.equal(r.actions.length, 0)
  r.frames('triangle', 50)
  assert.deepEqual(r.actions, [['reset']])
})
// Stylised 21-point fixtures. These exercise geometry, not camera accuracy.
const fixture = (shape, x) => hand(points(shape, x), 1)
test('hand geometry selects fist drags only with correct handedness', () => {
  const pair = (left, right) => pose({ Left: fixture(left, 0.3), Right: fixture(right, 0.7) }).kind
  assert.equal(pair('fist', 'pinch'), 'rotate')
  assert.equal(pair('fist', 'open'), 'pan')
  assert.equal(pair('pinch', 'pinch'), 'zoom')
  assert.equal(pair('open', 'open'), 'apart')
  assert.equal(pair('pinch', 'fist'), 'idle')
  assert.equal(pair('open', 'fist'), 'idle')
  assert.equal(pose({ Left: fixture('fist', 0.2) }).kind, 'lost')
  assert.equal(pose({ Left: fixture('open', 0.47), Right: fixture('open', 0.53) }).kind, 'together')
  const [left, right] = roof()
  assert.equal(pose({ Left: hand(left, 1), Right: hand(right, 1) }).kind, 'triangle')
})
test('only confident, exact Friday utterances can execute', () => {
  const decode = (text, conf = 1) =>
    speech({ text, result: text.split(' ').map((word) => ({ word, conf })) })
  for (const [phrase, action] of Object.entries(commands)) {
    assert.deepEqual(decode('friday ' + phrase), action)
    for (const text of [
      phrase,
      '同學睇下 DNA ' + phrase,
      'friday ' + phrase + ' please',
      '[unk] friday ' + phrase,
    ])
      assert.equal(decode(text), undefined)
    assert.equal(decode('friday ' + phrase, 0.4), undefined)
  }
  assert.equal(decode('friday'), undefined)
  assert.equal(decode('friday next'), undefined)
  assert.equal(decode('friday swipe'), undefined)
})
test('backup coverage, freeze, stage boundaries, reset and zoom limits', () => {
  for (const action of Object.values(commands))
    assert.ok(
      Object.values(keys).includes(action) ||
        Object.values(keys).some((k) => JSON.stringify(k) === JSON.stringify(action)),
    )
  const frozen = apply(initial, keys.f)
  for (const a of Object.values(keys)) if (a[0] !== 'resume') assert.equal(apply(frozen, a), frozen)
  assert.deepEqual(apply(frozen, keys.u), initial)
  assert.equal(apply(initial, keys.p), initial)
  const end = { ...initial, stage: 11 }
  assert.equal(apply(end, keys.n), end)
  assert.equal(apply(end, ['zoom', 100]).scale, 3)
  assert.equal(apply(end, ['zoom', 0.001]).scale, 0.35)
  assert.deepEqual(apply(apply(end, keys.w), keys.r), end)
})

test('mirrored worker labels map to anatomical hands for rotation and pan', () => {
  for (const [shape, kind] of [
    ['pinch', 'rotate'],
    ['open', 'pan'],
  ]) {
    const data = raw([points('fist', 0.3), points(shape, 0.7)])
    const input = cameraPose(data)
    assert.equal(input.kind, kind)
    assert.deepEqual(
      input.detected.map((h) => h.side),
      ['Left', 'Right'],
    )
    assert.ok(input.point.x > 0.6)
    assert.equal(cameraPose(data, true).kind, 'idle')
    data.landmarks.reverse()
    data.labels.reverse()
    assert.equal(cameraPose(data).kind, kind)
    assert.equal(cameraPose(raw([points(shape, 0.3), points('fist', 0.7)])).kind, 'idle')
    const crossed = raw([points('fist', 0.7), points(shape, 0.3)])
    assert.equal(cameraPose(crossed).kind, kind)
    crossed.labels[0].score = 0.4
    assert.equal(cameraPose(crossed).kind, 'lost')
  }
})

test('reference roof tolerates small gaps, aspect ratio, scale, and ambiguous hand labels', () => {
  const [left, right] = roof()
  for (const aspect of [1, 16 / 9]) {
    for (const scale of [0.25, 0.75, 1]) {
      const data = raw(
        [left, right].map((p, i) =>
          p.map(({ x, y }) => ({
            x: 0.5 + (x - 0.5 + (i ? 0.034 : -0.034)) * scale,
            y: (y - 0.25) * aspect * scale + 0.1,
            z: 0,
          })),
        ),
      )
      data.aspect = aspect
      data.labels[0].categoryName = 'Left'
      const input = cameraPose(data)
      assert.equal(input.kind, 'triangle')
      assert.ok(input.triangle.roofGap > 0)
      assert.ok(input.triangle.thumbGap > 0)
      assert.deepEqual(input.triangle.missing, [])
      const r = rig()
      r.frames(input.kind, 40)
      assert.deepEqual(r.actions, [['reset']])
    }
  }
})

test('incomplete roofs reject separated tips, sloping thumbs, splayed fingers and a closed window', () => {
  for (const [move, reason, both] of [
    [
      (p) => {
        p[4].x -= 0.17
      },
      /thumb/i,
    ],
    [
      (p) => {
        p[4].y -= 0.13
      },
      /horizontal/,
    ],
    [
      (p) => {
        p[20].x -= 0.18
      },
      /fingers together/,
    ],
    [
      (p) => {
        for (const i of [8, 12]) p[i].x -= 0.17
      },
      /fingertips/,
    ],
    [
      (p) => {
        p[2].y = p[4].y = 0.3
      },
      /window/,
      true,
    ],
  ]) {
    const hands = roof()
    move(hands[0])
    if (both) move(hands[1])
    const input = cameraPose(raw(hands))
    assert.notEqual(input.kind, 'triangle')
    assert.match(input.triangle.missing.join(' '), reason)
  }
  for (const shape of ['fist', 'pinch', 'open'])
    assert.notEqual(cameraPose(raw([points(shape, 0.46), points(shape, 0.54)])).kind, 'triangle')
})

test('arming includes 500 ms and exactly 3 seconds after arming, never renews while held', () => {
  for (const [hold, delay, expected] of [
    [499, 50, 0],
    [500, 50, 1],
    [500, 3000, 1],
    [500, 3001, 0],
    [3400, 100, 1],
    [3550, 50, 0],
    [5000, 50, 0],
  ]) {
    const r = rig()
    r.frames('together', 1 + Math.floor(hold / 50))
    if (hold % 50) r.frames('together', 1, {}, hold % 50)
    const steps = Math.ceil(delay / 50) - 1
    r.frames('opening', steps)
    r.frames('apart', 1, {}, delay - steps * 50)
    r.frames('apart', 10)
    assert.equal(r.actions.length, expected, JSON.stringify({ hold, delay }))
  }
})
test('slow opening tolerates transitional frames and a brief return to contact', () => {
  const r = rig()
  r.frames('together', 11)
  r.frames('idle', 4)
  r.frames('opening', 28)
  r.frames('together', 3)
  r.frames('neutral', 10)
  r.frames('apart')
  r.frames('together', 15)
  r.frames('apart')
  assert.deepEqual(r.actions, [['next']])
})
