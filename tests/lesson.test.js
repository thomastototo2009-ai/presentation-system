import assert from 'node:assert/strict'
import test from 'node:test'
import { buildStops, projection, stops } from '../web/journey.js'
import { apply, initial, commands, keys, last } from '../web/controls.js'
import { Plunger, volumeError, p200, changePipette, readout } from '../web/pipette.js'
import { Gestures, cameraPose } from '../web/gestures.js'
import { points, raw } from './hands.js'
import { prepareLoop } from '../web/music.js'

const extended = buildStops([
  ...stops,
  { id: 'extra-1' },
  { part: 2, id: 'demo', control: 'pipette' },
  { id: 'extra-2', part: 2, control: 'other' },
])
const demo = { ...initial, stage: last + 2 }
test('new stops in either part extend the cap and only a Part 2 pipette gets instrument state', () => {
  let s = { ...initial, stage: last }
  assert.equal(apply(s, keys.n), s)
  for (const stage of [last + 1, last + 2, last + 3]) {
    s = apply(s, keys.n, extended)
    assert.equal(s.stage, stage)
    assert.equal(!!projection(s, extended).pipette, stage === last + 2)
  }
  assert.equal(apply(s, keys.n, extended), s)
  for (const action of [keys[1], keys[5], keys[8], keys[']']])
    assert.equal(apply(initial, action), initial)
  assert.ok(stops.filter((s) => s.qid).every((s) => s.musicDuck))
  assert.ok(extended[last + 1].musicDuck)
})
test('mode commands, decimal volume and plunger reach the stage and reset safely', () => {
  let s = demo
  for (const mode of ['reverse', 'repeat', 'forward']) {
    s = apply(s, commands[mode + ' mode'], extended)
    assert.equal(projection(s, extended).pipette.mode, mode)
    s = apply(s, keys[2], extended)
    assert.equal(projection(s, extended).pipette.plunger, 2)
    s = apply(s, keys[']'], extended)
  }
  assert.deepEqual(projection(s, extended).pipette, {
    mode: 'forward',
    volumeUL: 20.6,
    indicator: '020',
    tenths: '.6',
    plunger: 2,
  })
  const frozen = apply(s, keys.f, extended)
  assert.equal(frozen.pipette.plunger, 0)
  assert.equal(apply(frozen, keys[2], extended), frozen)
  assert.equal(apply(s, keys.n, extended).pipette.plunger, 0)
})
test('all 901 settings in 0.2 µL steps are exact and out-of-range or partial steps are refused', () => {
  let p = p200
  for (let i = 0; i <= 900; i++) {
    const ul = (200 + i * 2) / 10
    assert.equal(p.volumeUL, ul)
    assert.equal(volumeError(ul), '')
    const { indicator, tenths } = readout(ul)
    assert.equal(indicator.length, 3)
    assert.equal(Number(indicator + tenths), ul)
    p = changePipette(p, ['adjust', 1])
  }
  assert.equal(p.volumeUL, 200)
  for (const v of [19.8, 200.2, 20.1, -1, NaN, Infinity, '100'])
    assert.equal(changePipette(p, ['volume', v]), p)
  assert.deepEqual(readout(21), { indicator: '021', tenths: '.0' })
  assert.deepEqual(readout(20.2), { indicator: '020', tenths: '.2' })
})
test('open left and descending right pinch traverses both stops with hysteresis, release and tracking loss', () => {
  const plunger = new Plunger()
  let t = 0
  function at(depth) {
    const hand = points('pinch', 0.7).map((p) => ({ ...p, y: p.y + 0.06 * depth }))
    const pose = cameraPose(raw([points('open', 0.3), hand]))
    assert.equal(pose.kind, 'plunger')
    return plunger.step(pose, (t += 80))
  }
  assert.equal(at(0), undefined)
  assert.equal(at(0.9), undefined)
  assert.deepEqual(at(1), keys[1])
  assert.equal(at(0.95), undefined)
  assert.deepEqual(at(2), keys[2])
  assert.equal(at(1.9), undefined)
  assert.deepEqual(at(1.3), keys[1])
  assert.deepEqual(plunger.step({ kind: 'neutral' }, (t += 10)), keys[0])
  at(0)
  at(1.2)
  assert.deepEqual(plunger.step({ kind: 'lost' }, (t += 20)), keys[0])
  at(0)
  at(2.1)
  t += 500
  assert.deepEqual(at(2.1), keys[0])
})
test('rotate and zoom still transform the pipette without pressing its plunger', () => {
  const g = new Gestures()
  let s = demo,
    t = 0
  function feed(left, x) {
    const input = cameraPose(raw([points(left, 0.3), points('pinch', x)]))
    const act = g.step(input, (t += 100))
    if (act) s = apply(s, act, extended)
  }
  for (const left of ['fist', 'pinch']) {
    for (let i = 0; i < 5; i++) feed(left, 0.65)
    feed(left, 0.7)
  }
  const view = projection(s, extended)
  assert.ok(view.yaw > 0 && view.scale > 1)
  assert.equal(view.pipette.plunger, 0)
})
test('audio loop joins adjacent samples with silence trimmed', () => {
  const data = Float32Array.from([0, 0, ...Array.from({ length: 24 }, (_, i) => (i + 1) / 30), 0, 0])
  const loop = prepareLoop({
    numberOfChannels: 1,
    getChannelData: () => data,
    length: data.length,
    sampleRate: 4,
  })
  assert.equal(loop.start, 6 / 4)
  assert.equal(loop.end, 26 / 4)
  assert.equal(data[25], data[5])
})
