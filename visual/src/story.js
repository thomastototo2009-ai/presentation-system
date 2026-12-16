// The whole journey as a list of stops. Each stop sits at a "scene position" L; every world
// renders as a pure function of L. Question stops hold the picture still while the question is
// on screen. Two kinds:
//   question    one large open question; advancing plays the fly-to that answers it
//   checkpoint  question + lettered options (students answer on their phones), followed by a
//               reveal stop at the same L: the correct option lights up with a one-line reason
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

/**
 * Checkpoint questions 1-6 (gene ... nucleus) are adapted from the checkpoints in HHMI
 * BioInteractive's "DNA Transcription (Basic Detail)" animation (CC BY-NC-SA 4.0): same teaching
 * points, our own presentation. See CREDITS.md.
 */
const CHECKPOINTS = {
  gene: {
    question: 'What characteristics describe a gene?',
    options: ['Consists of As, Ts, Cs and Gs', 'Contains instructions to make a protein', 'A portion of DNA from the genome', 'All of these are correct'],
    correct: 3,
    explain: 'A gene is a stretch of the genome’s DNA, written in A, T, C and G, that holds the instructions for a protein.',
  },
  factors: {
    question: 'What are the factors binding to the start of the gene called?',
    options: ['RNA polymerase', 'Gene', 'Transcription factors'],
    correct: 2,
    explain: 'One cell holds over 3 billion base pairs and about 20,000 genes: transcription factors find and bind the gene to be used.',
  },
  polymerase: {
    question: 'What is the molecule unzipping the DNA and copying one strand?',
    options: ['Transcription factors', 'DNA polymerase', 'Ribosome', 'RNA polymerase'],
    correct: 3,
    explain: 'RNA polymerase unzips the DNA and copies one strand into RNA.',
  },
  product: {
    question: 'What is RNA polymerase synthesizing?',
    options: [],
    answer: 'mRNA',
    explain: '“Polymer” means a chain of single units: here the chain is RNA, messenger RNA.',
  },
  template: {
    question: 'mRNA is made by complementary base pairing.<br>If the template DNA sequence is TAGCCA, what is the mRNA sequence?',
    diagram: { template: 'TAGCCA', mrna: 'AUCGGU' },
    options: ['ACCGAT', 'ATCGGT', 'TAGCCA', 'AUCGGU'],
    correct: 3,
    explain: 'C pairs with G, T pairs with A, but A pairs with U in RNA.',
  },
  where: {
    question: 'Where does transcription take place in the cell?',
    options: ['Cytoplasm', 'Nucleus'],
    correct: 1,
    explain: 'DNA stays protected in the nucleus; the mRNA carries the message out.',
  },
};
const cp = (key, L, dur, name) => [
  { id: 'q-' + key, name: 'Checkpoint: ' + name, L, dur, checkpoint: CHECKPOINTS[key] },
  { id: 'a-' + key, name: 'Answer: ' + name, L, dur: 0.8, reveal: 'q-' + key },
];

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
  ...cp('gene', 9, 1.1, 'what is a gene?'),
  { id: 'q-pairing', name: 'Question: the other strand?', L: 9, dur: 1.1, question: 'One strand reads  A T G G T G.<br>What does the other strand read?' },
  { id: 'base-pairs', name: 'Base pairs', L: 10, dur: 3.8 },
  ...cp('factors', 10.25, 4.6, 'transcription factors'),
  ...cp('polymerase', 10.7, 5.2, 'which molecule copies?'),
  ...cp('product', 10.7, 1.1, 'what is being made?'),
  { id: 'transcription', name: 'Transcription', L: 11, dur: 3.2 },
  ...cp('template', 11, 1.1, 'template to mRNA'),
  ...cp('where', 11, 1.1, 'where does transcription happen?'),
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

/** Opacity of whatever question card is up (open question, or a checkpoint through its reveal). */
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

/** A stop that holds the picture still: an open question, a checkpoint or its reveal. */
export const holdsStill = (st) => !!(st && (st.question || st.checkpoint || st.reveal));

/** 1 while a question is on screen, easing back to 0 as the reveal starts: ambient motion
 *  (flowing cells, drifting camera, working machines) holds still for the question. Between two
 *  consecutive still stops (a checkpoint and its reveal) it stays at 1 throughout. */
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
