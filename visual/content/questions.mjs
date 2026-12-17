// The one way to read content/questions.json (Thomas's approved set). Pure ES module: works in
// the browser (stage) and in Node or a Worker bundle (phone polling).
//
//   questions          every record, validated (presenter machine only: holds correct_index)
//   byCode('Q-A1')     one record
//   studentView(q)     { id, code, stem_en, context_en?, options_en }   safe for phones at any time
//   revealView(q)      { id, code, correct_index, reveal_en }           only once the reveal stop is reached
//
// Never serve questions.json or a full record to a phone. `figure` is screen-only drawing data
// (the strands and codon-chart diagrams); it is not part of the student or reveal views.
import data from './questions.json' with { type: 'json' };

const STAGE_NOTE = /\blabel(?:led)? (?:it |this )?as\b|\bpresenter\b|\bstage direction\b|\bon (?:the )?slide\b/i;

export function validate(list) {
  const ids = new Set(), codes = new Set();
  for (const q of list) {
    const where = q?.code ?? q?.id ?? JSON.stringify(q);
    if (typeof q?.id !== 'string' || !q.id) throw new Error(`Missing id: ${where}`);
    if (typeof q.code !== 'string' || !/^Q-[A-Z]\d+$/.test(q.code)) throw new Error(`Bad code: ${where}`);
    if (ids.has(q.id) || codes.has(q.code)) throw new Error(`Duplicate question: ${where}`);
    ids.add(q.id); codes.add(q.code);
    if (typeof q.stem_en !== 'string' || !q.stem_en.trim()) throw new Error(`${where}: missing stem_en`);
    if (q.context_en !== undefined && (typeof q.context_en !== 'string' || !q.context_en.trim())) throw new Error(`${where}: empty context_en`);
    if (!Array.isArray(q.options_en) || q.options_en.length !== 4 || !q.options_en.every((o) => typeof o === 'string' && o.trim()))
      throw new Error(`${where}: needs exactly 4 non-empty options_en`);
    if (new Set(q.options_en).size !== 4) throw new Error(`${where}: options must differ`);
    if (!Number.isInteger(q.correct_index) || q.correct_index < 0 || q.correct_index > 3)
      throw new Error(`${where}: correct_index must be 0-3`);
    if (typeof q.reveal_en !== 'string' || !q.reveal_en.trim()) throw new Error(`${where}: missing reveal_en`);
    if (q.figure && !['strands', 'codons'].includes(q.figure.type)) throw new Error(`${where}: unknown figure type`);
    // phones show stem, context and options as written: no notes meant for the presenter or the screen
    for (const t of [q.stem_en, q.context_en ?? '', ...q.options_en])
      if (STAGE_NOTE.test(t)) throw new Error(`${where}: phone text holds a presenter note: "${t}"`);
  }
  return list;
}

export const questions = Object.freeze(validate(data.questions).map((q) => Object.freeze({ ...q })));
export const byCode = (code) => questions.find((q) => q.code === code);

/** What a phone may see while the question is open: no key, no reveal line, no figure. */
export const studentView = (q) => ({ id: q.id, code: q.code, stem_en: q.stem_en,
  ...(q.context_en ? { context_en: q.context_en } : {}), options_en: [...q.options_en] });

/** What may be released once the presenter reaches the reveal stop. */
export const revealView = (q) => ({ id: q.id, code: q.code, correct_index: q.correct_index, reveal_en: q.reveal_en });
