import { questions } from '../web/journey.js'

// Keys are confined to the Worker build. Never bundle this module with the phone or stage.
const keys = {
  'q-carrier': [1, 'Haemoglobin binds oxygen in red blood cells.'],
  'q-one-change': [2, 'A single change can alter how haemoglobin molecules interact.'],
  'q-pairing': [0, 'Across the two strands, A pairs with T and G pairs with C.'],
  'q-protein-yet': [2, 'Transcription makes RNA. Translation makes the protein.'],
  'q-first-codon': [1, 'The start codon AUG specifies methionine.'],
}
export const lesson = {
  id: 'haemoglobin-journey',
  title: 'From the body to DNA',
  stages: questions.map(({ id, name, question, options }) => {
    const [correctIndex, explanation] = keys[id]
    if (!options?.[correctIndex]) throw Error('Missing choices for ' + id)
    return {
      id,
      title: name,
      part: 1,
      kind: 'hero3d',
      skippable: true,
      presenterNotes: '',
      interaction: { type: 'mc', question, options, correctIndex, explanation },
    }
  }),
}
