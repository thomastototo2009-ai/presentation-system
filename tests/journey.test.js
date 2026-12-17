import assert from 'node:assert/strict'
import test from 'node:test'
import { stops, projection } from '../web/journey.js'
import { lesson } from '../room/lesson.js'
import { questions, byCode, studentView } from '../visual/content/questions.mjs'
import { apply, initial, last, keys, speech } from '../web/controls.js'

import { STOPS } from '../visual/src/story.js'
import { Gestures, cameraPose } from '../web/gestures.js'
import { points, point, raw } from './hands.js'

function friday(phrase) {
  const text = 'friday ' + phrase
  return speech({ text, result: text.split(' ').map((word) => ({ word, conf: 1 })) })
}

test('Friday traverses the complete scene, including 11 frozen question/reveal pairs', () => {
  assert.equal(last, STOPS.length)
  assert.deepEqual(
    stops.map((s) => s.id),
    STOPS.map((s) => s.id),
  )
  assert.equal(stops.length, last)
  let state = initial
  for (const [index, stop] of stops.entries()) {
    assert.equal(state.stage, index + 1)
    assert.equal(projection(state).frozen, !!stop.qid)
    if (stop.question) {
      const q = byCode(stop.qid)
      assert.deepEqual(stop.poll, { ...studentView(q), reveal: false })
      assert.equal(stop.poll.options_en.length, 4)
      assert.deepEqual(stops[index + 1].poll, { ...studentView(q), reveal: true })
    } else if (!stop.reveal) assert.equal(stop.poll, null)
    state = apply(state, friday('next stage'))
  }
  assert.equal(state.stage, last)
  for (let stage = last - 1; stage > 0; stage--) {
    state = apply(state, friday('previous stage'))
    assert.equal(state.stage, stage)
  }
  assert.deepEqual(state, initial)
  assert.ok(projection({ ...initial, frozen: true }).frozen)
  assert.doesNotMatch(JSON.stringify(stops), /correct_index|correctIndex|figure|reveal_en|explanation/)
})
test('Worker lesson covers exactly the shared records, including context', () => {
  assert.equal(lesson.stages.length, questions.length)
  assert.deepEqual(
    stops
      .filter((s) => s.question)
      .map((s) => s.qid)
      .sort(),
    questions.map((q) => q.code).sort(),
  )
  for (const q of questions) {
    const stage = lesson.stages.find((s) => s.id === q.id)
    assert.equal(stage.title, q.code)
    assert.deepEqual(stage.interaction, {
      type: 'mc',
      question: [q.context_en, q.stem_en].filter(Boolean).join('\n'),
      options: q.options_en,
      correctIndex: q.correct_index,
      explanation: q.reveal_en,
    })
  }
})

test('keys and sustained points traverse the entire lesson in both directions, one stop per input', () => {
  const first = STOPS.findIndex((s) => s.part === 2)
  assert.ok(first > 0)
  assert.equal(STOPS[first].id, 'part-2')
  assert.ok(STOPS.slice(0, first).every((s) => s.part === 1))
  assert.ok(STOPS.slice(first).every((s) => s.part === 2 && !s.qid))
  let keyboard = initial,
    gesture = initial,
    t = 0
  const g = new Gestures()
  function feed(hands, frames) {
    const pose = cameraPose(raw(hands))
    for (let i = 0; i < frames; i++) {
      const action = g.step(pose, (t += 100))
      if (action) gesture = apply(gesture, action)
    }
  }
  for (const [direction, key, angle] of [
    [1, 'n', 180],
    [-1, 'p', 0],
  ]) {
    for (let i = 1; i < STOPS.length; i++) {
      const target = keyboard.stage + direction
      keyboard = apply(keyboard, keys[key])
      feed([point(angle, 0.3), point(angle, 0.7)], 25)
      assert.equal(keyboard.stage, target)
      assert.deepEqual(gesture, keyboard)
      assert.equal(!!projection(gesture).pipette, STOPS[target - 1].part === 2)
      feed([points('open', 0.3), points('open', 0.7)], 4)
    }
  }
})
