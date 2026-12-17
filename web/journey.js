import { STOPS } from '../visual/src/story.js'

// The scene owns stop order and prompts. These choices also serve the hands-up fallback.
const options = {
  'q-carrier': ['DNA', 'Haemoglobin', 'Glucose', 'Water'],
  'q-one-change': ['No effect is possible', 'The protein always disappears', 'Its behaviour can change'],
  'q-pairing': ['T A C C A C', 'A T G G T G', 'U A C C A C', 'C A C C A T'],
  'q-protein-yet': ['Yes, inside the nucleus', 'Yes, on a ribosome', 'No, only RNA so far'],
  'q-first-codon': ['Glycine', 'Methionine', 'Valine', 'Alanine'],
}
export const stops = STOPS.map(({ id, name, question }) => ({
  id,
  name,
  question: question?.replaceAll('<br>', ' ').replaceAll(/ +/g, ' '),
  options: options[id],
}))
export const questions = stops.filter((stop) => stop.question)
export const current = (stage) => stops[stage - 1]
export const label = (option, i) => 'ABCD'[i] + '   ' + option
export function projection(state) {
  return { ...state, frozen: state.frozen || !!current(state.stage).question }
}
