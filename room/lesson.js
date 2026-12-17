import { questions, studentView, revealView } from '../visual/content/questions.mjs'

// Private platform contract. The room protocol projects the shared record for phones.
/** @satisfies {import('../.room-build/packages/contracts/src/types.ts').Lesson} */
export const lesson = {
  id: 'haemoglobin-journey',
  title: 'From the body to DNA',
  stages: questions.map((record) => {
    const q = studentView(record)
    // The platform requires the key in its private contract. The phone projection
    // independently gates revealView on the host-confirmed reveal checkpoint.
    const answer = revealView(record)
    return {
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
        correctIndex: answer.correct_index,
        explanation: answer.reveal_en,
      },
    }
  }),
}
