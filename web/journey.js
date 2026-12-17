import { STOPS, holdsStill } from '../visual/src/story.js'
import { byCode, studentView } from '../visual/content/questions.mjs'
import { readout, modes } from './pipette.js'

// Use the scene's order. No answer or screen-only figure in presenter state.
export const buildStops = (source) =>
  source.map(
    ({
      id,
      name,
      qid,
      question,
      reveal,
      part = 1,
      control = part === 2 ? 'pipette' : undefined,
      musicDuck,
      pipetteMode,
    }) => ({
      part,
      control,
      pipetteMode: pipetteMode ?? modes.find((m) => id?.startsWith(m + '-')),
      musicDuck: musicDuck ?? (!!qid || control === 'pipette'),
      id,
      name,
      qid,
      question,
      reveal,
      poll: qid ? { ...studentView(byCode(qid)), reveal: !!reveal } : null,
    }),
  )
export const stops = buildStops(STOPS)
export const current = (stage) => stops[stage - 1]
export const label = (option, i) => 'ABCD'[i] + '   ' + option
export function usesPipette(stop) {
  return stop.part === 2 && stop.control === 'pipette' && !stop.poll
}
export function projection(state, lesson = stops) {
  const stop = lesson[state.stage - 1]
  const { pipette, rehearsal, ...view } = state
  if (usesPipette(stop)) view.pipette = { ...pipette, ...readout(pipette.volumeUL) }
  return { ...view, frozen: state.frozen || holdsStill(stop) }
}
