import { STOPS, holdsStill } from '../visual/src/story.js'
import { byCode, studentView } from '../visual/content/questions.mjs'

// Use the scene's order. No answer or screen-only figure in presenter state.
export const stops = STOPS.map(({ id, name, qid, question, reveal }) => ({
  id,
  name,
  qid,
  question,
  reveal,
  poll: qid ? { ...studentView(byCode(qid)), reveal: !!reveal } : null,
}))
export const current = (stage) => stops[stage - 1]
export const label = (option, i) => 'ABCD'[i] + '   ' + option
export function projection(state) {
  return { ...state, frozen: state.frozen || holdsStill(current(state.stage)) }
}
