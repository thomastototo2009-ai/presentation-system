import dataset from './questions.json' with { type: 'json' }

export const records = dataset.questions
const codes = new Set([
  'Q-A1',
  'Q-A2',
  'Q-A3',
  'Q-A4',
  'Q-A5',
  'Q-B1',
  'Q-B2',
  'Q-B3',
  'Q-B4',
  'Q-B5',
  'Q-B6',
])
const ids = new Set()
const text = (value) => typeof value === 'string' && !!value.trim()
for (const q of records) {
  if (
    !codes.delete(q.code) ||
    !text(q.id) ||
    ids.has(q.id) ||
    !text(q.stem_en) ||
    !Array.isArray(q.options_en) ||
    q.options_en.length !== 4 ||
    !q.options_en.every(text) ||
    new Set(q.options_en).size !== 4 ||
    !Number.isInteger(q.correct_index) ||
    q.correct_index < 0 ||
    q.correct_index > 3 ||
    !text(q.reveal_en) ||
    (q.context_en !== undefined && !text(q.context_en))
  ) {
    throw Error('Invalid question record: ' + q.code)
  }
  ids.add(q.id)
}
if (codes.size) throw Error('Missing questions: ' + [...codes].join(', '))

export function record(key) {
  const q = records.find((q) => q.code === key || q.id === key)
  if (!q) throw Error('Unknown question: ' + key)
  return q
}
