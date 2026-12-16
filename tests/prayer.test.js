import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraPose, Gestures } from '../web/gestures.js'
import { points, profile, raw } from './hands.js'

const close = raw([profile(0.44), profile(0.56)])
const hidden = raw([profile()])
const split = raw([points('open', 0.32), points('open', 0.68)])
const neutral = raw([points('fist', 0.32), points('fist', 0.68)])
function replay() {
  const g = new Gestures(),
    actions = []
  let time = -50
  function feed(data, n = 1, step = 50) {
    for (let i = 0; i < n; i++) {
      const result = g.step(cameraPose(data), (time += step))
      if (result) actions.push(result)
    }
  }
  return { g, actions, feed }
}
test('prayer uses close wrists and upward fingers even without two open palms or reliable labels', () => {
  const ambiguous = { ...close, labels: Array(2).fill({ categoryName: 'Left', score: 0.51 }) }
  const input = cameraPose(ambiguous)
  assert.equal(input.kind, 'together')
  assert.equal(input.handCount, 2)
  assert.ok(Math.abs(input.wristDistance - 1.2) < 0.001)
  assert.ok(input.detected.every((d) => d.upright && d.shape !== 'open' && !d.reliable))
  const r = replay()
  r.feed(ambiguous, 11)
  assert.equal(r.g.armedUntil, 3500)
  r.feed(split)
  assert.deepEqual(r.actions, [['next']])
})

test('2 → 1 → 2 hand tracking preserves dwell, waits for separation and locks until neutral', () => {
  const r = replay()
  for (let i = 0; i < 10; i++) {
    r.feed(close, 3)
    r.feed(raw([points('open', 0.51)]), 8)
    assert.match(r.g.status, /Armed/)
    r.feed(hidden, 30)
    assert.equal(r.actions.length, i)
    r.feed(split, 6)
    r.feed(raw([]), 3)
    r.feed(close, 16)
    r.feed(split)
    assert.equal(r.actions.length, i + 1)
    assert.equal(r.g.locked, true)
    r.feed(neutral, 5)
    assert.equal(r.g.locked, false)
  }
  assert.deepEqual(r.actions, Array(10).fill(['next']))
})

test('one edge-on profile alone can arm but needs two wrists separating across the hold', () => {
  const input = cameraPose(hidden)
  assert.equal(input.handCount, 1)
  assert.equal(input.wristDistance, null)
  assert.deepEqual(input.detected[0].fingerDegrees, [0, 0, 0, 0])
  const r = replay()
  r.feed(hidden, 11)
  assert.match(r.g.status, /Armed/)
  r.feed(raw([profile(0.5), points('open', 0.8)]))
  assert.deepEqual(r.actions, [])
  r.feed(split)
  assert.deepEqual(r.actions, [['next']])
})

test('ordinary raised palm, drift, horizontal or inverted fingers and wide wrists cannot arm', () => {
  const down = (p) => p.map((pt) => ({ ...pt, y: 1.2 - pt.y }))
  const sideways = (p) => p.map((pt) => ({ ...pt, x: p[0].x + 0.6 - pt.y, y: 0.6 + pt.x - p[0].x }))
  for (const data of [
    raw([points('open', 0.5)]),
    raw([down(profile())]),
    raw([sideways(profile(0.46)), sideways(profile(0.54))]),
    raw([profile(0.41), profile(0.59)]),
    split,
  ]) {
    const r = replay()
    r.feed(data, 18)
    assert.equal(r.g.armedUntil, undefined)
    r.feed(split)
    assert.deepEqual(r.actions, [])
  }
  const r = replay()
  r.feed(close, 4)
  r.feed(raw([profile(0.7)]), 8)
  r.feed(split)
  assert.deepEqual(r.actions, [])
})
test('occluded hold under 500 ms, complete loss, expired window and stale frames do not advance', () => {
  for (const interrupt of ['brief', 'zero', 'expired', 'stale']) {
    const r = replay()
    r.feed(close, 2)
    r.feed(hidden, 8)
    if (interrupt === 'brief') r.feed(hidden, 1, 49)
    if (interrupt === 'zero') {
      r.feed(hidden)
      r.feed(raw([]))
    }
    if (interrupt === 'expired') r.feed(hidden, 61)
    if (interrupt === 'stale') r.feed(hidden, 1, 300)
    r.feed(split)
    assert.deepEqual(r.actions, [], interrupt)
  }
})
