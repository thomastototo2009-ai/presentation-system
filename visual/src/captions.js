// Every word the audience sees. Few, large, English. Titles belong to stops (story position S);
// tags belong to the picture (scene position L).
// Question cards come from content/questions.json: stem, options A-D and an optional figure. The
// picture's tags step back while a card is up so nothing gives the answer away. Before the reveal
// the card's markup holds no answer at all (no marked option, no reveal line, no answer letters);
// the revealed markup replaces it as the reveal begins, then the correct option lights up.
import { range, smooth } from './ease.js';
import { STOPS } from './story.js';
import { questions, byCode } from '../content/questions.mjs';
import { aminoAcid, chart, BASES } from './geneticCode.js';

const AA3 = { M: 'Met', V: 'Val', H: 'His', L: 'Leu', T: 'Thr', P: 'Pro', E: 'Glu', K: 'Lys' };
const LETTER = { A: '#8af5bb', T: '#ff9aa4', G: '#ffdc85', C: '#93cbff', U: '#ff9be6' };
const L_ = (b) => `<b style="color:${LETTER[b]}">${b}</b>`;
const word = (w) => [...w].map(L_).join('');
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Screen typography for the approved plain text: 3' / 5' as primes, apostrophes and quotes curled. */
const typo = (t) => esc(t).replace(/([35])'/g, '$1′').replace(/(\w)'/g, '$1’').replace(/"([^"]*)"/g, '“$1”');

/** One strand: 3'/5' ends and a cell per base (a gap between codon groups). */
function strand(row, revealed) {
  const cells = [...row.seq].map((b) => b === ' ' ? '<span class="gap"></span>'
    : !row.answer ? `<span class="b">${L_(b)}</span>`
      : `<span class="b"><span class="qm">?</span>${revealed ? `<span class="am">${L_(b)}</span>` : ''}</span>`).join('');
  return `<span class="lab">${row.label}</span><span class="end">${typo(row.from)}</span><span class="seq">${cells}</span><span class="end">${typo(row.to)}</span>`;
}

function codonChart(hits, revealed) {
  const head = `<div class="cc-h"></div>${[...BASES].map((b) => `<div class="cc-h">${L_(b)}</div>`).join('')}`;
  const rows = chart().map((row, i) => `<div class="cc-f">${L_(BASES[i])}</div>` + row.map((cell) =>
    `<div class="cc-c">${cell.map(([c, aa]) =>
      `<div class="cc-l${revealed && hits.includes(c) ? ' hl' : ''}"><span class="cc-k">${c}</span><span class="cc-a${aa === 'Stop' ? ' stop' : ''}">${aa}</span></div>`).join('')}</div>`).join('')).join('');
  return `<div class="cchart"><div class="cc-t">Codon chart <span>· first letter ↓ · second letter →</span></div><div class="cc-g">${head}${rows}</div></div>`;
}

function figureHtml(f, revealed) {
  if (!f) return '';
  if (f.type === 'strands') return `<div class="diagram">${f.rows.map((r) => strand(r, revealed)).join('')}</div>`;
  const codons = f.seq.split(' ');
  const cods = codons.map((c) => `<span class="codon"><span class="cl">${word(c)}</span><span class="aa"><span class="qm">?</span>${revealed ? `<span class="am">${aminoAcid(c)}</span>` : ''}</span></span>`).join('');
  return `<div class="codons"><span class="lab">${f.label}</span><span class="end">${typo(f.from)}</span>${cods}<span class="end">${typo(f.to)}</span></div>`;
}

/** The card for question q. revealed=false: no trace of the answer in the markup. A figure
 *  replaces the plain context line on screen (the phone gets context_en as text). */
function cardHtml(q, revealed) {
  const n = JOURNEY.indexOf(q.code) + 1;
  const long = Math.max(...q.options_en.map((o) => o.length)) > 30;
  const opts = `<div class="opts n4${long ? ' lo' : ''}">${q.options_en.map((o, k) =>
    `<div class="opt${revealed && k === q.correct_index ? ' correct' : ''}"><span class="k">${'ABCD'[k]}</span><span>${typo(o)}</span></div>`).join('')}</div>`;
  const why = `<div class="why">${revealed ? typo(q.reveal_en) : ''}</div>`;
  const ctx = !q.figure && q.context_en ? `<div class="ctx">${typo(q.context_en)}</div>` : '';
  const top = `<div class="eyebrow">Question ${n} of ${JOURNEY.length}</div>${ctx}<div class="qt">${typo(q.stem_en)}</div>`;
  if (q.figure?.chart) {
    const hits = q.figure.seq.split(' ');
    return `<div class="cols"><div class="main">${top}${figureHtml(q.figure, revealed)}${opts}${why}</div>${codonChart(hits, revealed)}</div>`;
  }
  return `${top}${figureHtml(q.figure, revealed)}${opts}${why}`;
}
const JOURNEY = STOPS.filter((st) => st.question).map((st) => st.qid); // question order on screen
const CARDS = new Map(questions.map((q) => [q.code, { masked: cardHtml(q, false), shown: cardHtml(q, true) }]));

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
    tag('d-wrap', 'DNA wrapped around', atL(9), w.nano, 'nucleosomeDNA', [-6, -9]),
    tag('d-hist', 'Histone proteins', atL(9), w.nano, 'histone', [-9, 9]),
    title('base-pairs', 'Base pairs', `${L_('A')} pairs with ${L_('T')} · ${L_('C')} pairs with ${L_('G')}  —  ${word('ATGGTG')} pairs with ${word('TACCAC')}`),
    title('transcription', 'Transcription', 'RNA polymerase copies the gene into mRNA, with U in place of T'),
    tag('x-pol', 'RNA polymerase', atL(11), w.nano, 'polymerase', [18, 9]),
    tag('x-rna', 'mRNA', atL(11), w.nano, 'rna5', [-10, -5]),
    tag('x-u', 'U replaces T', atL(11), w.nano, 'rnaU', [12, -7]),
    title('mrna-export', 'mRNA leaves the nucleus', 'The mRNA carries a copy of the instructions out to the cytoplasm'),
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

  // question cards: one card from the question stop (i) through its reveal stop (i + 1)
  let cardVis = 0;
  const span = (i) => smooth(range(S, i - 0.5, i)) * (1 - smooth(range(S, i + 1, i + 1.18)));
  STOPS.forEach((st, i) => {
    if (!st.question) return;
    const q = byCode(st.qid), o = span(i), r = smooth(range(S, i + 0.1, i + 0.9));
    cardVis = Math.max(cardVis, o);
    const card = CARDS.get(q.code);
    specs.push({ id: 'c-' + st.id, kind: 'choice', html: r > 0 ? card.shown : card.masked,
      long: q.stem_en.length > 70, wide: !!q.figure?.chart, opacity: o, reveal: r });
  });
  // the picture's own tags step back while a card is up
  for (const sp of specs) if (sp.kind === 'tag') sp.opacity *= 1 - cardVis;
  // ... except these, which belong to a question
  const revealAt = (id) => { const r = idx(id); return smooth(range(S, r - 0.6, r)) * (1 - smooth(range(S, r, r + 0.18))); };
  specs.push(
    tag('k-factors', 'Transcription factors', revealAt('a-B2'), w.nano, 'factorsUp', [-6, 9]),
    tag('k-pol', 'RNA polymerase', revealAt('a-B3'), w.nano, 'polymerase', [18, 9]),
    tag('k-rna', 'mRNA', revealAt('a-B4'), w.nano, 'rnaHead', [-12, 8]),
    tag('k-template', 'Template strand', span(idx('q-B5')), w.nano, 'aheadTemplate', [6, 10]),
  );

  // amino-acid names along the unspooled chain (sequence + sickle stops)
  const seqVis = smooth(range(L, 5.94, 6)) * (1 - smooth(range(L, 7.0, 7.12))) * (1 - cardVis);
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
