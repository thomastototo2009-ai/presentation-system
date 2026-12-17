import assert from 'node:assert/strict'
import test from 'node:test'
import { stops, projection } from '../web/journey.js'
import { lesson } from '../room/lesson.js'
import { questions, byCode, studentView } from '../visual/content/questions.mjs'
import { apply, commands, initial, last } from '../web/controls.js'

test('Friday traverses the 38 scene stops, including 11 frozen question/reveal pairs', () => {
  assert.equal(last, 38)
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
    state = apply(state, commands['next stage'])
  }
  assert.equal(state.stage, last)
  for (let stage = last - 1; stage > 0; stage--) {
    state = apply(state, commands['previous stage'])
    assert.equal(state.stage, stage)
  }
  assert.deepEqual(state, initial)
  assert.ok(projection({ ...initial, frozen: true }).frozen)
  assert.doesNotMatch(JSON.stringify(stops), /correct_index|correctIndex|figure|reveal_en|explanation/)
})
test('Worker lesson covers exactly the shared records, including context', () => {
  assert.equal(lesson.stages.length, 11)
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
