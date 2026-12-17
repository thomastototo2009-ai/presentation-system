// The whole lesson as a list of stops, in two parts:
//   Part 1  theory: from the body down to the gene, transcription, RNA, processing, translation
//   Part 2  practical rehearsal: the micropipette
// Each stop sits at a global scene position L. The lesson is cut into chapters; each chapter is
// drawn by one world, and a world renders as a pure function of its OWN local position
// (local = L - off, see CHAPTERS). That way a new chapter can be slotted between two existing
// ones without changing the worlds on either side.
// Question stops hold the picture still while the question is on screen. Every question comes
// from the shared file content/questions.json (one source of truth for the stage and for phone
// polling) and takes two stops at the same L:
//   q-<n>  the question with options A-D; the picture freezes while students answer
//   a-<n>  the reveal: the correct option lights up with its one-line reveal
// Public stop data (publicStop) never carries correct_index before the reveal stop.
//
//   world (local L)                      chapter
//   body      0-1    human body, blood vessels
//   blood     2-3    blood flow, red blood cell
//   mol       4-7    haemoglobin, oxygen, sequence, sickle
//   griffith  1-3    opening hook: Griffith 1928, the transforming principle
//   cell      8      erythroblast nucleus
//   nano      9-11.3 DNA, base pairs, promoter, initiation, elongation, termination
//   rna       1-9    DNA vs RNA, three RNAs, pre-mRNA processing, splicing, prokaryotes
//   nano      12-14  export, translation initiation, A/P sites, peptide bond, elongation
//   term      1-3    stop codon + release factor, recycling, polysome
//   mol       15     folding into haemoglobin
//   pipette   1-11   Part 2: the micropipette, units, volume, forward / reverse / repeat modes
import { range, smooth } from './ease.js';
import { byCode, studentView, revealView } from '../content/questions.mjs';

/** Which world draws which stretch of global L; neighbours overlap where they cross-fade.
 *  local L for the world = L - off. */
export const CHAPTERS = [
  { world: 'body', a: -1, b: 1.5, off: 0 },
  { world: 'blood', a: 1.36, b: 3.5, off: 0 },
  { world: 'mol', a: 3.36, b: 7.3, off: 0 },
  { world: 'griffith', a: 7.12, b: 10.35, off: 7 },
  { world: 'cell', a: 10.12, b: 11.7, off: 3 },
  { world: 'nano', a: 11.55, b: 14.55, off: 3 },
  { world: 'rna', a: 14.38, b: 23.75, off: 14.3 },
  { world: 'nano', a: 23.6, b: 26.75, off: 12.3 },
  { world: 'term', a: 26.6, b: 29.75, off: 26.3 },
  { world: 'mol', a: 29.6, b: 30.75, off: 15.3 },
  { world: 'pipette', a: 30.6, b: 99, off: 30.3 },
];

/** Global L of local position `local` in `world` (the chapter whose local range holds it). */
export function G(world, local) {
  const ch = CHAPTERS.filter((c) => c.world === world);
  const hit = ch.find((c) => local >= c.a - c.off - 1e-9 && local <= c.b - c.off + 1e-9) ?? ch[0];
  if (!hit) throw new Error('No chapter for world ' + world);
  return local + hit.off;
}

/** A question and its reveal, both at scene position L. dur = fly-to into the question. */
const ask = (qid, L, dur, name) => {
  if (!byCode(qid)) throw new Error('No such question in content/questions.json: ' + qid);
  const n = qid.slice(2);
  return [
    { id: 'q-' + n, name: `Question ${n}: ${name}`, L, dur, part: 1, qid, question: byCode(qid).stem_en },
    { id: 'a-' + n, name: `Answer ${n}: ${name}`, L, dur: 0.8, part: 1, qid, reveal: true },
  ];
};
const st = (id, name, world, local, dur, extra = {}) => ({ id, name, L: G(world, local), dur, part: world === 'pipette' ? 2 : 1, ...extra });

/** dur = seconds of the fly-to that ARRIVES at the stop. */
export const STOPS = [
  // ---- Part 1: from gene to protein
  st('human', 'The human body', 'body', 0, 0),
  st('vessels', 'Blood vessels', 'body', 1, 4.6),
  st('blood-flow', 'Blood flow', 'blood', 2, 5.6),
  st('red-blood-cell', 'Red blood cell', 'blood', 3, 4.4),
  ...ask('Q-A1', 3, 1.1, 'what grabs oxygen?'),
  st('haemoglobin', 'Haemoglobin', 'mol', 4, 6.2),
  st('haem-o2', 'Oxygen binding', 'mol', 5, 3.8),
  st('sequence', 'Amino-acid sequence', 'mol', 6, 5.8),
  ...ask('Q-A2', 6, 1.1, 'one wrong amino acid?'),
  st('sickle', 'One wrong amino acid', 'mol', 7, 3.4),
  // opening hook before the DNA: what carries the instructions?
  st('griffith', 'Griffith, 1928', 'griffith', 1, 5.2),
  st('griffith-mix', 'Dead S + live R', 'griffith', 2, 6.4),
  st('griffith-question', 'What passed across?', 'griffith', 3, 3.6),
  st('erythroblast', 'Where the instructions live', 'cell', 8, 6.2),
  st('dna', 'DNA', 'nano', 9, 6.4),
  ...ask('Q-B1', G('nano', 9), 1.1, 'what is a gene?'),
  ...ask('Q-A3', G('nano', 9), 1.1, 'the opposite strand'),
  st('base-pairs', 'Base pairs', 'nano', 10, 3.8),
  ...ask('Q-B2', G('nano', 10.25), 4.6, 'transcription factors'),
  st('promoter', 'Promoter and TATA box', 'nano', 10.29, 2.4),
  st('initiation', 'Initiation', 'nano', 10.45, 4.2),
  ...ask('Q-B3', G('nano', 10.7), 3.4, 'which molecule copies?'),
  ...ask('Q-B4', G('nano', 10.7), 1.1, 'what is being made?'),
  st('elongation', 'Elongation', 'nano', 10.85, 2.8),
  st('transcription', 'Transcription', 'nano', 11, 2.4),
  ...ask('Q-B5', G('nano', 11), 1.1, 'template to mRNA'),
  ...ask('Q-B6', G('nano', 11), 1.1, 'where does it happen?'),
  ...ask('Q-A4', G('nano', 11), 1.1, 'a protein yet?'),
  st('many-polymerases', 'Many polymerases at once', 'nano', 11.12, 3.6),
  st('termination', 'Termination', 'nano', 11.3, 3.6),
  st('dna-vs-rna', 'DNA and RNA', 'rna', 1, 5.4),
  st('sugars', 'Deoxyribose and ribose', 'rna', 2, 3.8),
  st('rna-types', 'Three kinds of RNA', 'rna', 3, 4.6),
  st('pre-mrna', 'Pre-mRNA', 'rna', 4, 4.6),
  st('cap-tail', '5′ cap and poly(A) tail', 'rna', 5, 4.2),
  st('splicing', 'Splicing', 'rna', 6, 6.2),
  st('mature-mrna', 'Mature mRNA', 'rna', 7, 3.6),
  st('alt-splicing', 'Alternative splicing', 'rna', 8, 4.6),
  st('prokaryotes', 'Prokaryotes do not process', 'rna', 9, 5.2),
  st('mrna-export', 'mRNA leaves the nucleus', 'nano', 12, 6.4),
  st('translation-start', 'Translation begins', 'nano', 12.62, 5.2),
  st('ribosome', 'Ribosome', 'nano', 13, 3.6),
  ...ask('Q-A5', G('nano', 13), 1.1, 'read the codons'),
  st('a-site', 'P site and A site', 'nano', 13.104, 2.2),
  st('peptide-bond', 'Peptide bond', 'nano', 13.118, 1.8),
  st('translation', 'Elongation', 'nano', 14, 6.2),
  st('stop-codon', 'Stop codon', 'term', 1, 5.0),
  st('release', 'Release and recycling', 'term', 2, 4.6),
  st('polysome', 'Polysome', 'term', 3, 5.0),
  st('folding', 'DNA → RNA → protein', 'mol', 15, 8.0),
  // ---- Part 2: practical rehearsal
  st('part-2', 'The micropipette', 'pipette', 1, 5.0),
  st('pipette-parts', 'Parts of a micropipette', 'pipette', 2, 3.6),
  st('units', 'Millilitres and microlitres', 'pipette', 3, 3.8),
  st('set-volume', 'Setting the volume', 'pipette', 4, 3.6),
  st('volume-range', 'Stay inside the range', 'pipette', 5, 3.0),
  st('forward-aspirate', 'Forward mode: aspirate', 'pipette', 6, 6.4),
  st('forward-dispense', 'Forward mode: dispense', 'pipette', 7, 6.4),
  st('reverse-aspirate', 'Reverse mode: aspirate', 'pipette', 8, 6.4),
  st('reverse-dispense', 'Reverse mode: dispense', 'pipette', 9, 6.0),
  st('repeat-aspirate', 'Repeat mode: aspirate', 'pipette', 10, 5.6),
  st('repeat-dispense', 'Repeat mode: dispense', 'pipette', 11, 8.0),
];

/**
 * What may leave the scene (window.presentation.stops, the presentation:stop event):
 * question stops carry the student view (id, code, stem_en, context_en, options_en); a reveal stop carries the key and
 * the reveal line only when revealed is true, i.e. once the presenter has reached it.
 */
export function publicStop(st, { revealed = false } = {}) {
  const out = { id: st.id, name: st.name, L: st.L, dur: st.dur, part: st.part ?? 1 };
  if (st.question) Object.assign(out, { question: st.question, poll: studentView(byCode(st.qid)) });
  if (st.reveal) Object.assign(out, { reveal: true, qid: st.qid }, revealed ? { answer: revealView(byCode(st.qid)) } : {});
  return out;
}

export const LAST = STOPS.length - 1;

/** Scene position for story position S (float stop index). */
export function sceneL(S) {
  const i = Math.max(0, Math.min(LAST, Math.floor(S)));
  const j = Math.min(LAST, i + 1);
  const f = Math.max(0, Math.min(1, S - i));
  return STOPS[i].L + (STOPS[j].L - STOPS[i].L) * f;
}

/** Opacity of whatever question card is up (from a question stop through its reveal). */
export function cardOpacity(S) {
  let k = 0;
  STOPS.forEach((st, i) => {
    if (!holdsStill(st)) return;
    const d = S - i;
    if (d <= 0) k = Math.max(k, smooth(range(d, -0.5, 0)));
    else if (holdsStill(STOPS[i + 1]) && d <= 1) k = 1; // consecutive still stops: stay dimmed
    else k = Math.max(k, 1 - smooth(range(d, 0, 0.18)));
  });
  return k;
}

/** A stop that holds the picture still: a question or its reveal. */
export const holdsStill = (st) => !!(st && (st.question || st.reveal));

/** 1 while a question is on screen, easing back to 0 as the reveal starts: ambient motion
 *  (flowing cells, drifting camera, working machines) holds still for the question. Between two
 *  consecutive still stops (a question and its reveal) it stays at 1 throughout. */
export function stillness(S) {
  let k = 0;
  STOPS.forEach((st, i) => {
    if (!holdsStill(st)) return;
    const d = S - i;
    if (d <= 0) k = Math.max(k, smooth(range(d, -0.85, -0.05)));
    else if (holdsStill(STOPS[i + 1]) && d <= 1) k = 1;
    else k = Math.max(k, 1 - smooth(range(d, 0.0, 0.25)));
  });
  return k;
}
