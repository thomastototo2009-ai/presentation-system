import assert from 'node:assert/strict'
import test from 'node:test'
import { stops, pollAt, projection } from '../web/journey.js'
import { lesson } from '../room/lesson.js'
import { records, record } from '../questions/records.js'
import { apply, commands, initial, last } from '../web/controls.js'

test('Friday traverses the 21 stops with five question holds', () => {
  assert.equal(stops.length, 21)
  assert.equal(last, stops.length)
  let state = initial
  const checkpoints = []
  for (let stage = 1; stage <= last; stage++) {
    assert.equal(state.stage, stage)
    const stop = stops[stage - 1]
    assert.equal(projection(state).frozen, !!stop.code)
    if (stop.code) {
      checkpoints.push([stage, stop.code])
      const id = record(stop.code).id
      const poll = pollAt(stage, stage - 1, null)
      assert.deepEqual(poll, { id, reveal: false })
      const reveal = pollAt(stage + 1, stage, poll)
      assert.deepEqual(reveal, { id, reveal: true })
      assert.equal(pollAt(stage + 2, stage + 1, reveal), null)
      assert.equal(pollAt(stage - 1, stage, poll), null)
      assert.deepEqual(pollAt(stage, stage + 1, reveal), poll)
    }
    state = apply(state, commands['next stage'])
  }
  assert.deepEqual(checkpoints, [
    [5, 'Q-A1'],
    [9, 'Q-A2'],
    [13, 'Q-A3'],
    [16, 'Q-A4'],
    [19, 'Q-A5'],
  ])
  assert.ok(projection({ ...initial, frozen: true }).frozen)
  assert.equal(state.stage, last)
  for (let stage = last - 1; stage > 0; stage--) {
    state = apply(state, commands['previous stage'])
    assert.equal(state.stage, stage)
  }
  assert.deepEqual(state, initial)
})
test('visual prompts and Worker stages match the approved records by ID, independent of array order', () => {
  assert.equal(records.length, 11)
  assert.equal(lesson.stages.length, records.length)
  for (const q of records) {
    assert.equal(record(q.id), record(q.code))
    const poll = { id: q.id, reveal: false }
    assert.deepEqual(pollAt(20, 19, poll), { id: q.id, reveal: true })
    const stage = lesson.stages.find((s) => s.id === q.id)
    assert.equal(stage.title, q.code)
    assert.deepEqual(stage.interaction, {
      type: 'mc',
      question: q.stem_en,
      options: q.options_en,
      correctIndex: q.correct_index,
      explanation: q.reveal_en,
    })
    assert.doesNotMatch(
      JSON.stringify(stops),
      /correct_index|correctIndex|reveal_en|explanation|presenterNotes/,
    )
  }
  assert.deepEqual(
    records.filter((q) => q.context_en).map((q) => q.code),
    ['Q-A3', 'Q-A5', 'Q-B5'],
  )
})
