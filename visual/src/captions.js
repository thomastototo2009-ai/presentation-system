// Every word the audience sees. Few, large, English. Titles belong to stops (story position S);
// tags belong to the picture (scene position L), so they stay up while a question is asked.
import { range, smooth } from './ease.js';
import { STOPS } from './story.js';

const AA3 = { M: 'Met', V: 'Val', H: 'His', L: 'Leu', T: 'Thr', P: 'Pro', E: 'Glu', K: 'Lys' };
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
const LETTER = { A: '#8af5bb', T: '#ff9aa4', G: '#ffdc85', C: '#93cbff', U: '#ff9be6' };
const L_ = (b) => `<b style="color:${LETTER[b]}">${b}</b>`;
const word = (w) => [...w].map(L_).join('');

export function captionSpecs(S, L, w) {
  // fade in on arrival, out as soon as we leave
  const at = (k, lead = 0.07, tail = 0.06) => smooth(range(S, k - lead, k)) * (1 - smooth(range(S, k, k + tail)));
  const atL = (k, lead = 0.06, tail = 0.06) => smooth(range(L, k - lead, k)) * (1 - smooth(range(L, k, k + tail)));
  const idx = (id) => STOPS.findIndex((s) => s.id === id);
  const title = (id, text, sub, lead) => ({ id: 't-' + id, kind: 'title', text, sub, opacity: at(idx(id), lead) });
  const tag = (id, text, opacity, world, anchor, offset, extra = {}) =>
    ({ id, kind: 'tag', text, opacity, camera: world.camera, anchor: () => world.anchor(anchor), offset, ...extra });

  const specs = [
    title('human', 'The human body', 'About 5 litres of blood, pumped by the heart'),
    title('vessels', 'Blood vessels', 'Arteries carry blood from the heart to every part of the body'),
    tag('v-heart', 'Heart', atL(1), w.body, 'heart', [-14, 6]),
    tag('v-artery', 'Artery', atL(1), w.body, 'artery', [10, 7]),
    title('blood-flow', 'Blood flow', 'Inside a small artery'),
    title('red-blood-cell', 'Red blood cell', '≈ 8 µm across'),
    title('haemoglobin', 'Haemoglobin', '≈ 280 million in every red blood cell', 0.05),
    tag('a2', 'α chain', atL(4, 0.04), w.mol, 'alpha', [-8, 6]),
    tag('b2', 'β chain', atL(4, 0.04), w.mol, 'beta', [8, -6]),
    title('haem-o2', 'Oxygen binding', 'Each haem holds one O₂ on its iron — four per haemoglobin', 0.08),
    tag('h3', 'Haem', atL(5, 0.06), w.mol, 'haemRing', [-15, 12]),
    tag('f3', 'Fe²⁺', atL(5, 0.06), w.mol, 'fe', [18, 9]),
    tag('o3', 'O₂', atL(5, 0.06), w.mol, 'o2', [-15, -13]),
    title('sequence', 'Amino-acid sequence', 'β chain · 146 amino acids in a fixed order', 0.05),
    title('sickle', 'One wrong amino acid', 'Glu → Val at position 6: sickle-cell haemoglobin. One DNA letter changed: GAG → GTG'),
    title('erythroblast', 'Where the instructions live', 'Rewind to bone marrow: a young red cell still has its nucleus'),
    tag('e-nuc', 'Nucleus', atL(8), w.cell, 'nucleus', [9, 6]),
    tag('e-ery', 'Young red cell (erythroblast)', atL(8), w.cell, 'erythroblast', [-5, -8]),
    tag('e-mat', 'Mature red cell: no nucleus', atL(8), w.cell, 'mature', [-12, -9]),
    title('dna', 'DNA', 'The β-globin gene on chromosome 11: the instructions for the β chain'),
    tag('d-gene', 'β-globin gene', atL(9), w.nano, 'gene', [-10, -10]),
    tag('d-nuc', 'Wrapped around histones', atL(9), w.nano, 'nucleosome', [-4, -10]),
    title('base-pairs', 'Base pairs', `${L_('A')} pairs with ${L_('T')} · ${L_('C')} pairs with ${L_('G')}  —  ${word('ATGGTG')} pairs with ${word('TACCAC')}`),
    title('transcription', 'Transcription', 'RNA polymerase copies the gene into mRNA, with U in place of T'),
    tag('x-pol', 'RNA polymerase', atL(11), w.nano, 'polymerase', [18, 9]),
    tag('x-rna', 'mRNA', atL(11), w.nano, 'rna5', [-10, -5]),
    tag('x-u', 'U replaces T', atL(11), w.nano, 'rnaU', [12, -7]),
    title('mrna-export', 'mRNA leaves the nucleus', 'Not yet: the mRNA carries a copy of the instructions out to the cytoplasm'),
    tag('n-pore', 'Nuclear pore', atL(12), w.nano, 'pore', [9, 6]),
    tag('n-rna', 'mRNA', atL(12), w.nano, 'mrnaOut', [-8, -6]),
    title('ribosome', 'Ribosome', 'It reads the mRNA three letters at a time: one codon'),
    tag('r-ribo', 'Ribosome', atL(13), w.nano, 'ribosome', [9, -6]),
    tag('r-codon', 'Codon AUG', atL(13), w.nano, 'codon', [-10, 8]),
    tag('r-trna', 'tRNA', atL(13), w.nano, 'trnaP', [-11, -6]),
    title('translation', 'Translation', 'AUG = Met, the start signal. Each codon brings one amino acid'),
    tag('t-trna', 'tRNA', atL(14), w.nano, 'trnaA', [10, -5]),
    tag('t-chain', 'New chain: Met-Val-His-Leu-Thr-Pro-Glu…', atL(14), w.nano, 'chain', [8, -8]),
    title('folding', 'DNA → RNA → protein', 'The β-globin gene, copied and translated, folds into haemoglobin', 0.05),
  ];

  // questions
  STOPS.forEach((st, i) => {
    if (st.question) specs.push({ id: 'q-' + st.id, kind: 'question', text: st.question, opacity: at(i, 0.5, 0.18) });
  });

  // amino-acid names along the unspooled chain (sequence + sickle stops)
  const seqVis = smooth(range(L, 5.94, 6)) * (1 - smooth(range(L, 7.0, 7.12)));
  for (let i = 0; i < 6; i++) {
    const res = w.mol.sequence[i];
    const sickle = i === 5;
    const o = seqVis * (sickle ? 1 - smooth(range(L, 6.2, 6.45)) : 1);
    specs.push({ id: 'q' + i, kind: 'tag', small: true, text: AA3[res] ?? res, opacity: o + 0.03 * i * 0,
      camera: w.mol.camera, anchor: () => w.mol.anchor('bead' + i), offset: [0.6, -(9 - i * 0.95)] });
  }
  specs.push({ id: 'q5s', kind: 'tag', small: true, accent: true, text: 'Val', opacity: seqVis * smooth(range(L, 6.3, 6.55)),
    camera: w.mol.camera, anchor: () => w.mol.anchor('bead5'), offset: [0.6, -(9 - 5 * 0.95)] });

  return specs;
}
