import test from 'node:test'
import assert from 'node:assert/strict'
import { Gestures, hand, pose } from '../web/gestures.js'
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
  frames('opening', 26)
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
function fixture(shape, x) {
  const p = Array.from({ length: 21 }, () => ({ x, y: 0.6, z: 0 }))
  for (let i = 0; i < 4; i++) {
    const curled = shape === 'fist'
    const ys = curled ? [0.5, 0.46, 0.48, 0.54] : [0.5, 0.46, 0.43, 0.4]
    ys.forEach((y, j) => {
      p[5 + i * 4 + j] = { x: x + 0.02 * (i - 1), y, z: 0 }
    })
  }
  p[4] = shape === 'pinch' ? p[8] : { x: x - 0.06, y: 0.5, z: 0 }
  return hand(p, 1)
}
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
  assert.equal(
    pose({
      Left: { ...fixture('open', 0.36), index: { x: 0.49, y: 0.39 }, thumb: { x: 0.49, y: 0.5 } },
      Right: { ...fixture('open', 0.64), index: { x: 0.51, y: 0.39 }, thumb: { x: 0.51, y: 0.5 } },
    }).kind,
    'triangle',
  )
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
