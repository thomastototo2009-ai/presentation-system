import { STOPS } from '../visual/src/story.js'
import { record } from '../questions/records.js'

// Main has five question positions. The six B records have no automatic
// positions until the transcription journey is approved.
const codes = {
  'q-carrier': 'Q-A1',
  'q-one-change': 'Q-A2',
  'q-pairing': 'Q-A3',
  'q-protein-yet': 'Q-A4',
  'q-first-codon': 'Q-A5',
}
export const stops = STOPS.map(({ id, name, question }) => {
  if (!question) return { id, name }
  const q = record(codes[id])
  return { id, name: q.code + ' · Question', code: q.code }
})
export const current = (stage) => stops[stage - 1]
export const label = (option, i) => 'ABCD'[i] + '   ' + option
export function projection(state) {
  return { ...state, frozen: state.frozen || !!current(state.stage).code }
}

// Reveal only when leaving a question forwards. Keep its ID through the
// following stop so reloads and reconnects display the same answer.
export function pollAt(stage, previousStage, previousPoll) {
  const { code } = current(stage)
  if (code) return { id: record(code).id, reveal: false }
  if (previousPoll && !previousPoll.reveal && stage === previousStage + 1)
    return { id: previousPoll.id, reveal: true }
  return null
}
