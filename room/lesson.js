import { records } from '../questions/records.js'

// Server build only. The phone receives a stageView projection for the active round.
export const lesson = {
  id: 'haemoglobin-journey',
  title: 'From the body to DNA',
  stages: records.map((q) => ({
    id: q.id,
    title: q.code,
    part: 1,
    kind: 'hero3d',
    skippable: true,
    presenterNotes: '',
    interaction: {
      type: 'mc',
      question: q.stem_en,
      options: q.options_en,
      correctIndex: q.correct_index,
      explanation: q.reveal_en,
    },
  })),
}
