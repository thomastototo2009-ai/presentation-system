// The whole journey as a list of stops. Each stop sits at a "scene position" L; every world
// renders as a pure function of L. Question checkpoints share the scene position of the stop
// before them (the picture holds still while the question is on screen); advancing from a
// question plays the fly-to that reveals the answer.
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
//   L 11 transcription
//   L 12 mRNA leaves the nucleus
//   L 13 ribosome at the start codon
//   L 14 translation
//   L 15 folding -> haemoglobin; DNA -> RNA -> protein      moleculeWorld
import { range, smooth } from './ease.js';

/** dur = seconds of the fly-to that ARRIVES at the stop. */
export const STOPS = [
  { id: 'human', name: 'The human body', L: 0, dur: 0 },
  { id: 'vessels', name: 'Blood vessels', L: 1, dur: 4.6 },
  { id: 'blood-flow', name: 'Blood flow', L: 2, dur: 5.6 },
  { id: 'red-blood-cell', name: 'Red blood cell', L: 3, dur: 4.4 },
  { id: 'q-carrier', name: 'Question: what carries oxygen?', L: 3, dur: 1.1, question: 'What inside a red blood cell carries the oxygen?' },
  { id: 'haemoglobin', name: 'Haemoglobin', L: 4, dur: 6.2 },
  { id: 'haem-o2', name: 'Oxygen binding', L: 5, dur: 3.8 },
  { id: 'sequence', name: 'Amino-acid sequence', L: 6, dur: 5.8 },
  { id: 'q-one-change', name: 'Question: one wrong amino acid?', L: 6, dur: 1.1, question: 'What if one amino acid in this chain<br>were wrong?' },
  { id: 'sickle', name: 'One wrong amino acid', L: 7, dur: 3.4 },
  { id: 'erythroblast', name: 'Where the instructions live', L: 8, dur: 7.4 },
  { id: 'dna', name: 'DNA', L: 9, dur: 6.4 },
  { id: 'q-pairing', name: 'Question: the other strand?', L: 9, dur: 1.1, question: 'One strand reads  A T G G T G.<br>What does the other strand read?' },
  { id: 'base-pairs', name: 'Base pairs', L: 10, dur: 3.8 },
  { id: 'transcription', name: 'Transcription', L: 11, dur: 5.4 },
  { id: 'q-protein-yet', name: 'Question: a protein yet?', L: 11, dur: 1.1, question: 'Has a protein been made yet?' },
  { id: 'mrna-export', name: 'mRNA leaves the nucleus', L: 12, dur: 6.4 },
  { id: 'ribosome', name: 'Ribosome', L: 13, dur: 5.6 },
  { id: 'q-first-codon', name: 'Question: the first codon?', L: 13, dur: 1.1, question: 'The first codon is AUG.<br>Which amino acid does it bring?' },
  { id: 'translation', name: 'Translation', L: 14, dur: 6.6 },
  { id: 'folding', name: 'DNA → RNA → protein', L: 15, dur: 8.0 },
];

export const LAST = STOPS.length - 1;

/** Scene position for story position S (float stop index). */
export function sceneL(S) {
  const i = Math.max(0, Math.min(LAST, Math.floor(S)));
  const j = Math.min(LAST, i + 1);
  const f = Math.max(0, Math.min(1, S - i));
  return STOPS[i].L + (STOPS[j].L - STOPS[i].L) * f;
}

/** 1 while a question is on screen, easing back to 0 as the reveal starts: ambient motion
 *  (flowing cells, drifting camera, working machines) holds still for the question. */
export function stillness(S) {
  let k = 0;
  STOPS.forEach((st, i) => {
    if (!st.question) return;
    const d = S - i;
    if (d <= 0) k = Math.max(k, smooth(range(d, -0.85, -0.05)));
    else k = Math.max(k, 1 - smooth(range(d, 0.0, 0.25)));
  });
  return k;
}
