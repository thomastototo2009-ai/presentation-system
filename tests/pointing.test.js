import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, initial, last } from '../web/controls.js'
import { cameraPose, Gestures } from '../web/gestures.js'
import { point, points, raw } from './hands.js'

const up = [point(0, 0.3), point(-15, 0.7)]
const down = [point(180, 0.3), point(165, 0.7)]
const rest = [points('open', 0.3), points('open', 0.7)]
const mixed = [up[0], down[1]]

function replay(stage = 1) {
  const g = new Gestures()
  const moves = []
  let state = { ...initial, stage },
    time = -50
  function feed(hands, frames = 1, dt = 50) {
    for (let i = 0; i < frames; i++) {
      const action = g.step(cameraPose(raw(hands)), (time += dt))
      if (action) {
        moves.push(action[0])
        state = apply(state, action)
      }
    }
  }
  return {
    g,
    feed,
    moves,
    get stage() {
      return state.stage
    },
  }
}

for (const [hands, action, start, delta] of [
  [down, 'next', 1, 1],
  [up, 'previous', last, -1],
]) {
  test('ten ' + action + ' holds give exactly ten single moves, including sustained holds', () => {
    const r = replay(start)
    for (let i = 1; i <= 10; i++) {
      r.feed(hands, 10)
      assert.equal(r.moves.length, i - 1)
      r.feed(hands)
      assert.equal(r.stage, start + i * delta)
      r.feed(hands, 24)
      assert.equal(r.moves.length, i)
      r.feed(rest, 5)
      assert.equal(r.g.locked, false)
    }
    assert.deepEqual(r.moves, Array(10).fill(action))
  })
  test(action + ' ignores 499 ms and restarts the hold after a gap or missing hand', () => {
    const r = replay(6)
    for (const interrupt of [rest, [], [hands[0]], mixed]) {
      r.feed(hands, 10)
      r.feed(hands, 1, 49)
      r.feed(interrupt)
    }
    r.feed(hands, 10)
    r.feed(hands, 1, 221)
    r.feed(hands, 9)
    assert.deepEqual(r.moves, [])
  })
}

test('changing direction, a single pointing hand, tracking loss and brief rest never bypass the lock', () => {
  const r = replay()
  r.feed(down, 11)
  for (const input of [up, [], [up[0]], [up[0], rest[1]], mixed, down]) {
    r.feed(input, 16)
    r.feed(rest, 4) // 150 ms
  }
  r.feed(up, 15)
  assert.deepEqual(r.moves, ['next'])
  r.feed(rest, 5)
  r.feed(up, 11)
  assert.deepEqual(r.moves, ['next', 'previous'])
})
test('index angle is aspect corrected and a duplicated track is rejected', () => {
  for (const angle of [25, 155]) {
    const data = raw([point(angle, 0.35, 0.28, 0.65), point(-angle, 0.65, 0.28, 0.65)])
    data.aspect = 16 / 9
    for (const hand of data.landmarks) for (const p of hand) p.y *= data.aspect
    assert.equal(cameraPose(data).kind, angle === 25 ? 'up' : 'down')
  }
  const r = replay(6)
  r.feed([up[0], up[0]], 20)
  r.feed([point(50, 0.3), point(50, 0.7)], 20)
  assert.deepEqual(r.moves, [])
})

test('120 seconds of simulated teaching at 20 Hz including single-hand pointing gives zero changes', () => {
  const r = replay(6)
  const raised = new Set()
  for (let frame = 0; frame < 2400; frame++) {
    const t = frame / 20,
      wave = Math.sin(t * 3)
    const x = 0.27 + 0.06 * wave,
      y = 0.7 + 0.08 * Math.cos(t * 2)
    const left = points('open', x),
      right = points('open', y)
    // Each two-second segment is long enough to expose accidental dwell.
    const hands = [
      [point(12 * wave, x)],
      [left, point(180 + 10 * wave, y)],
      [point(-80 + wave * 15, x), right],
      [left, right],
      [point(175, x), point(5, y)],
      [point(0, x), right],
      [point(180, y)],
      [point(-80, x), point(85, y)],
      [points('open', 0.48), points('open', 0.52)],
      [left, right],
      [points('pinch', x), point(5, y)],
      [],
    ][Math.floor(t / 2) % 12]
    if (hands.length === 1) raised.add(cameraPose(raw(hands)).detected[0].direction)
    r.feed(hands)
  }
  assert.deepEqual(raised, new Set(['up', 'down']))
  assert.deepEqual(r.moves, [])
  assert.equal(r.stage, 6)
})
