import { questions } from '../visual/content/questions.mjs'

// Private platform contract. The room protocol projects the shared record for phones.
/** @satisfies {import('../.room-build/packages/contracts/src/types.ts').Lesson} */
export const lesson = {
  id: 'haemoglobin-journey',
  title: 'From the body to DNA',
  stages: questions.map((q) => ({
    id: q.id,
    title: q.code,
    part: 1,
    kind: 'hero3d',
    skippable: true,
    presenterNotes: '',
    interaction: {
      type: 'mc',
      question: [q.context_en, q.stem_en].filter(Boolean).join('\n'),
      options: q.options_en,
      correctIndex: q.correct_index,
      explanation: q.reveal_en,
    },
  })),
}
