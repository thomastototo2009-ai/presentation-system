import assert from 'node:assert/strict'
import test from 'node:test'
import { stops, questions, projection } from '../web/journey.js'
import { lesson } from '../room/lesson.js'
import { apply, commands, initial, last } from '../web/controls.js'

test('Friday traverses the full journey and question freeze leaves navigation available', () => {
  assert.equal(stops.length, 21)
  assert.equal(last, stops.length)
  let state = initial
  const checkpoints = []
  for (let stage = 1; stage <= last; stage++) {
    assert.equal(state.stage, stage)
    if (projection(state).frozen) checkpoints.push(stage)
    state = apply(state, commands['next stage'])
  }
  assert.deepEqual(checkpoints, [5, 9, 13, 16, 19])
  assert.equal(state.stage, 21)
  for (let stage = 20; stage > 0; stage--) {
    state = apply(state, commands['previous stage'])
    assert.equal(state.stage, stage)
  }
  assert.deepEqual(state, initial)
})
test('every checkpoint shares one prompt and option order without exposing keys', () => {
  assert.equal(lesson.stages.length, 5)
  for (const [i, q] of questions.entries()) {
    const { interaction, id } = lesson.stages[i]
    assert.equal(q.id, id)
    assert.equal(interaction.question, q.question)
    assert.deepEqual(interaction.options, q.options)
    assert.ok(q.options[interaction.correctIndex])
    assert.doesNotMatch(JSON.stringify(q), /correctIndex|explanation|presenterNotes/)
  }
})
