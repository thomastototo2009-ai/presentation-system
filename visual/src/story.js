// The whole journey as a list of stops. Each stop sits at a "scene position" L; every world
// renders as a pure function of L. Question stops hold the picture still while the question is
// on screen. Every question comes from the shared file content/questions.json (one source of
// truth for the stage and for phone polling) and takes two stops at the same L:
//   q-<n>  the question with options A-D; the picture freezes while students answer
//   a-<n>  the reveal: the correct option lights up with its one-line reveal
// Public stop data (publicStop) never carries correct_index before the reveal stop.
//
//   L  0 human body          bodyWorld (mm)
//   L  1 blood vessels       bodyWorld
//   L  2 blood flow          bloodWorld (µm)      local s = L - 2
//   L  3 red blood cell      bloodWorld
//   L  4 haemoglobin         moleculeWorld (Å)    local s = L - 2
//   L  5 oxygen binding      moleculeWorld
//   L  6 amino-acid sequence moleculeWorld
//   L  7 one wrong amino acid (sickle)            moleculeWorld
//   L  8 erythroblast in bone marrow              cellWorld (µm)
//   L  9 DNA, the beta-globin gene                nanoWorld (Å)
//   L 10 base pairs
//   L 10.25 transcription factors bound at the promoter
//   L 10.7  RNA polymerase copying (mid-transcription)
//   L 11 transcription
//   L 12 mRNA leaves the nucleus
//   L 13 ribosome at the start codon
//   L 14 translation
//   L 15 folding -> haemoglobin; DNA -> RNA -> protein      moleculeWorld
import { range, smooth } from './ease.js';
import { byCode, studentView, revealView } from '../content/questions.mjs';

/** A question and its reveal, both at scene position L. dur = fly-to into the question. */
const ask = (qid, L, dur, name) => {
  if (!byCode(qid)) throw new Error('No such question in content/questions.json: ' + qid);
  const n = qid.slice(2);
  return [
    { id: 'q-' + n, name: `Question ${n}: ${name}`, L, dur, qid, question: byCode(qid).stem_en },
    { id: 'a-' + n, name: `Answer ${n}: ${name}`, L, dur: 0.8, qid, reveal: true },
  ];
};

/** dur = seconds of the fly-to that ARRIVES at the stop. */
export const STOPS = [
  { id: 'human', name: 'The human body', L: 0, dur: 0 },
  { id: 'vessels', name: 'Blood vessels', L: 1, dur: 4.6 },
  { id: 'blood-flow', name: 'Blood flow', L: 2, dur: 5.6 },
  { id: 'red-blood-cell', name: 'Red blood cell', L: 3, dur: 4.4 },
  ...ask('Q-A1', 3, 1.1, 'what grabs oxygen?'),
  { id: 'haemoglobin', name: 'Haemoglobin', L: 4, dur: 6.2 },
  { id: 'haem-o2', name: 'Oxygen binding', L: 5, dur: 3.8 },
  { id: 'sequence', name: 'Amino-acid sequence', L: 6, dur: 5.8 },
  ...ask('Q-A2', 6, 1.1, 'one wrong amino acid?'),
  { id: 'sickle', name: 'One wrong amino acid', L: 7, dur: 3.4 },
  { id: 'erythroblast', name: 'Where the instructions live', L: 8, dur: 7.4 },
  { id: 'dna', name: 'DNA', L: 9, dur: 6.4 },
  ...ask('Q-B1', 9, 1.1, 'what is a gene?'),
  ...ask('Q-A3', 9, 1.1, 'the opposite strand'),
  { id: 'base-pairs', name: 'Base pairs', L: 10, dur: 3.8 },
  ...ask('Q-B2', 10.25, 4.6, 'transcription factors'),
  ...ask('Q-B3', 10.7, 5.2, 'which molecule copies?'),
  ...ask('Q-B4', 10.7, 1.1, 'what is being made?'),
  { id: 'transcription', name: 'Transcription', L: 11, dur: 3.2 },
  ...ask('Q-B5', 11, 1.1, 'template to mRNA'),
  ...ask('Q-B6', 11, 1.1, 'where does it happen?'),
  ...ask('Q-A4', 11, 1.1, 'a protein yet?'),
  { id: 'mrna-export', name: 'mRNA leaves the nucleus', L: 12, dur: 6.4 },
  { id: 'ribosome', name: 'Ribosome', L: 13, dur: 5.6 },
  ...ask('Q-A5', 13, 1.1, 'read the codons'),
  { id: 'translation', name: 'Translation', L: 14, dur: 6.6 },
  { id: 'folding', name: 'DNA → RNA → protein', L: 15, dur: 8.0 },
];

/**
 * What may leave the scene (window.presentation.stops, the presentation:stop event):
 * question stops carry the student view (id, code, stem_en, context_en, options_en); a reveal stop carries the key and
 * the reveal line only when revealed is true, i.e. once the presenter has reached it.
 */
export function publicStop(st, { revealed = false } = {}) {
  const out = { id: st.id, name: st.name, L: st.L, dur: st.dur };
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
