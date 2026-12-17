// Every word the audience sees. Few, large, English. Titles belong to stops (story position S);
// tags belong to the picture (scene position L).
// Question cards come from content/questions.json: stem, options A-D and an optional figure. The
// picture's tags step back while a card is up so nothing gives the answer away. Before the reveal
// the card's markup holds no answer at all (no marked option, no reveal line, no answer letters);
// the revealed markup replaces it as the reveal begins, then the correct option lights up.
import { range, smooth } from './ease.js';
import { STOPS, G } from './story.js';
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
  const atW = (world) => (k, lead, tail) => atL(G(world, k), lead, tail); // a world's local L
  const atC = atW('cell'), atN = atW('nano');
  const idx = (id) => STOPS.findIndex((s) => s.id === id);
  const title = (id, text, sub, lead, eyebrow) => ({ id: 't-' + id, kind: 'title', text, sub, eyebrow, opacity: at(idx(id), lead) });
  /** a tag that belongs to one stop (timed by the stop, not by L: some stops sit very close in L) */
  const atS = (id, lead = 0.12, tail = 0.08) => at(idx(id), lead, tail);
  const tag = (id, text, opacity, world, anchor, offset, extra = {}) =>
    ({ id, kind: 'tag', text, opacity, camera: world.camera, anchor: () => world.anchor(anchor), offset, ...extra });

  const specs = [
    title('human', 'The human body', 'About 5 litres of blood, pumped by the heart', undefined, 'Part 1 · From gene to protein'),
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
    tag('e-nuc', 'Nucleus', atC(8), w.cell, 'nucleus', [9, 6]),
    tag('e-ery', 'Young red cell (erythroblast)', atC(8), w.cell, 'erythroblast', [-5, -8]),
    tag('e-mat', 'Mature red cell: no nucleus', atC(8), w.cell, 'mature', [-12, -9]),
    title('dna', 'DNA', 'The β-globin gene on chromosome 11: the instructions for the β chain'),
    tag('d-gene', 'β-globin gene', atN(9), w.nano, 'gene', [-10, -10]),
    tag('d-wrap', 'DNA wrapped around', atN(9), w.nano, 'nucleosomeDNA', [-6, -9]),
    tag('d-hist', 'Histone proteins', atN(9), w.nano, 'histone', [-9, 9]),
    title('base-pairs', 'Base pairs', `${L_('A')} pairs with ${L_('T')} · ${L_('C')} pairs with ${L_('G')}  —  ${word('ATGGTG')} pairs with ${word('TACCAC')}`),
    title('transcription', 'Transcription', 'RNA polymerase copies the gene into mRNA, with U in place of T'),
    tag('x-pol', 'RNA polymerase', atN(11), w.nano, 'polymerase', [18, 9]),
    tag('x-rna', 'mRNA', atN(11), w.nano, 'rna5', [-10, -5]),
    tag('x-u', 'U replaces T', atN(11), w.nano, 'rnaU', [12, -7]),
    title('mrna-export', 'mRNA leaves the nucleus', 'Processed and protected, it carries the instructions out to the cytoplasm'),
    tag('n-pore', 'Nuclear pore', atN(12), w.nano, 'pore', [9, 6]),
    tag('n-rna', 'mRNA', atN(12), w.nano, 'mrnaOut', [-8, -6]),
    title('ribosome', 'Ribosome', 'It reads the mRNA three letters at a time: one codon'),
    tag('r-ribo', 'Ribosome', atN(13), w.nano, 'ribosome', [9, -6]),
    tag('r-codon', 'Codon AUG', atN(13), w.nano, 'codon', [-10, 8]),
    tag('r-trna', 'tRNA', atN(13), w.nano, 'trnaP', [-11, -6]),
    title('translation', 'Elongation', 'One codon at a time: each matching tRNA brings the next amino acid; the empty tRNA leaves from the E site'),
    tag('t-trna', 'tRNA', atN(14), w.nano, 'trnaA', [10, -5]),
    tag('t-chain', 'New chain: Met-Val-His-Leu-Thr-Pro-Glu…', atN(14), w.nano, 'chain', [8, -8]),
    title('folding', 'DNA → RNA → protein', 'The β-globin gene, copied and translated, folds into haemoglobin', 0.05),
  ];

  // ---- added for the two-part lesson (titles by stop, tags by stop)
  const T = (id, text, sub, eyebrow) => title(id, text, sub, undefined, eyebrow);
  const tg = (id, text, stop, world, anchor, offset, extra) => tag(id, text, atS(stop), world, anchor, offset, extra);

  // ---- Part 2. Without the presenter: the scripted demonstration's words. With it, every number,
  // the mode and the plunger instructions follow the live instrument.
  const MODE_TEXT = {
    forward: { name: 'Forward mode', aspirate: 'aspirate', dispense: 'dispense',
      asp: ['Press to the first stop · tip just below the surface · release slowly', 'First stop', 'stop1'],
      disp: ['Tip on the tube wall · press to the first stop, then on to the second (blow-out) · withdraw, then release', 'Second stop: blow-out', 'stop2'] },
    reverse: { name: 'Reverse mode', aspirate: 'aspirate', dispense: 'dispense',
      asp: ['For viscous or foaming liquids · press to the second stop · dip · release slowly: extra is drawn in', 'Second stop', 'stop2'],
      disp: ['Press to the first stop only: exactly the set volume leaves. Discard the residue with the tip', 'First stop only', 'stop1'] },
    repeat: { name: 'Repeat mode', aspirate: 'aspirate once', dispense: 'dispense aliquots',
      asp: ['Press to the second stop · dip · release: one fill for several aliquots', 'Second stop', 'stop2'],
      disp: ['One press to the first stop per tube: equal aliquots from one fill; discard the residue with the tip', 'First stop, once per tube', 'stop1'] },
  };
  const uL = (x) => `${x.toFixed(1)} µL`;
  const spaced = (ind) => [...ind].join(' ');
  function partTwo(P) {
    const scripted = [
    T('part-2', 'The micropipette', 'Measures small volumes accurately. This one: 20–200 µL', 'Part 2 · Practical rehearsal'),
    T('pipette-parts', 'Parts of a micropipette', 'Know each part before you use it'),
    tg('pp-plunger', 'Plunger', 'pipette-parts', w.pipette, 'plunger', [-11, -4]),
    tg('pp-ejector', 'Tip ejector', 'pipette-parts', w.pipette, 'ejector', [10, -5]),
    tg('pp-knob', 'Volume adjustment knob', 'pipette-parts', w.pipette, 'knob', [-11, 4]),
    tg('pp-ind', 'Volume indicator', 'pipette-parts', w.pipette, 'indicator', [11, 4]),
    tg('pp-tip', 'Tip (disposable)', 'pipette-parts', w.pipette, 'tip', [8, -4]),
    T('units', 'Millilitres and microlitres', '1 mL = 1,000 µL · the indicator reads 0 2 0 = 20 µL = 0.020 mL'),
    tg('u-ind', 'Volume indicator', 'units', w.pipette, 'indicator', [10, -9], { sub: '0 2 0 + .0 → 20.0 µL' }),
    tg('u-ten', 'Tenths of a µL', 'units', w.pipette, 'tenths', [10, 5]),
    T('set-volume', 'Setting the volume', 'Turn the knob; read the indicator left to right: 1 5 0 = 150 µL'),
    tg('sv-knob', 'Turn the volume adjustment knob', 'set-volume', w.pipette, 'knob', [-9, -7]),
    tg('sv-ind', '150 µL', 'set-volume', w.pipette, 'indicator', [9, 6]),
    T('volume-range', 'Stay inside the range', 'This pipette: 20–200 µL. Never set it outside its range: it is inaccurate and can be damaged'),
    tg('vr-ind', '250 µL: outside the range', 'volume-range', w.pipette, 'indicator', [9, 7], { warn: true }),
    T('forward-aspirate', 'Forward mode · aspirate', 'Press to the first stop · tip just below the surface · release slowly'),
    tg('fa-stop', 'First stop', 'forward-aspirate', w.pipette, 'stop1', [-6, 0]),
    tg('fa-liq', '100 µL drawn in', 'forward-aspirate', w.pipette, 'tipLiquid', [8, 2]),
    T('forward-dispense', 'Forward mode · dispense', 'Tip on the tube wall · press to the first stop, then on to the second (blow-out) · withdraw, then release'),
    tg('fd-stop', 'Second stop: blow-out', 'forward-dispense', w.pipette, 'stop2', [-6, 0]),
    tg('fd-dest', 'All 100 µL delivered', 'forward-dispense', w.pipette, 'dest', [8, 5]),
    T('reverse-aspirate', 'Reverse mode · aspirate', 'For viscous or foaming liquids · press to the second stop · dip · release slowly: extra is drawn in'),
    tg('ra-stop', 'Second stop', 'reverse-aspirate', w.pipette, 'stop2', [-6, 0]),
    tg('ra-gly', 'Glycerol (viscous)', 'reverse-aspirate', w.pipette, 'glycerol', [-7, 6]),
    tg('ra-liq', 'Set volume + extra', 'reverse-aspirate', w.pipette, 'tipLiquid', [8, 2]),
    T('reverse-dispense', 'Reverse mode · dispense', 'Press to the first stop only: exactly the set volume leaves. Discard the residue with the tip'),
    tg('rd-stop', 'First stop only', 'reverse-dispense', w.pipette, 'stop1', [-6, 0]),
    tg('rd-res', 'Residue stays in the tip', 'reverse-dispense', w.pipette, 'tipLiquid', [8, -2]),
    tg('rd-dest', '100 µL delivered', 'reverse-dispense', w.pipette, 'destR', [30, -3]),
    T('repeat-aspirate', 'Repeat mode · aspirate once', 'Set the aliquot (0 2 5 = 25 µL) · press to the second stop · dip · release: one fill for several aliquots'),
    tg('pa-stop', 'Second stop', 'repeat-aspirate', w.pipette, 'stop2', [-6, 0]),
    tg('pa-liq', 'One fill', 'repeat-aspirate', w.pipette, 'tipLiquid', [8, 2]),
    T('repeat-dispense', 'Repeat mode · dispense aliquots', 'One step per tube: four equal 25 µL aliquots from one fill; the residue is discarded with the tip'),
    tg('pd-wells', '25 µL in each tube', 'repeat-dispense', w.pipette, 'wells', [8, 6]),
    tg('pd-res', 'Residue', 'repeat-dispense', w.pipette, 'tipLiquid', [-7, -3]),
    ];
    if (!P) return scripted;
    const M = MODE_TEXT[P.mode], V = P.volumeUL, read = `${spaced(P.indicator)} ${P.tenths}`;
    const mL = Number((V / 1000).toFixed(4));
    const has = (x) => (x > 0.05 ? 1 : 0); // a tag about liquid shows only while there is some
    const out = [
      T('part-2', 'The micropipette', 'Measures small volumes accurately. This one: 20–200 µL', 'Part 2 · Practical rehearsal'),
      tg('p2-mode', M.name, 'part-2', w.pipette, 'knob', [-10, -5], { small: true }),
      T('pipette-parts', 'Parts of a micropipette', 'Know each part before you use it'),
      tg('pp-plunger', 'Plunger', 'pipette-parts', w.pipette, 'plunger', [-11, -4]),
      tg('pp-ejector', 'Tip ejector', 'pipette-parts', w.pipette, 'ejector', [10, -5]),
      tg('pp-knob', 'Volume adjustment knob', 'pipette-parts', w.pipette, 'knob', [-11, 4]),
      tg('pp-ind', 'Volume indicator', 'pipette-parts', w.pipette, 'indicator', [11, 4]),
      tg('pp-tip', 'Tip (disposable)', 'pipette-parts', w.pipette, 'tip', [8, -4]),
      T('units', 'Millilitres and microlitres', `1 mL = 1,000 µL · the indicator reads ${read} = ${uL(V)} = ${mL} mL`),
      tg('u-ind', 'Volume indicator', 'units', w.pipette, 'indicator', [10, -9], { sub: `${spaced(P.indicator)} + ${P.tenths} → ${uL(V)}` }),
      tg('u-ten', 'Tenths of a µL', 'units', w.pipette, 'tenths', [10, 5]),
      T('set-volume', 'Setting the volume', `Turn the knob; read the hundreds, tens and ones, then the tenths: ${read} = ${uL(V)}`),
      tg('sv-knob', 'Turn the volume adjustment knob', 'set-volume', w.pipette, 'knob', [-9, -7]),
      tg('sv-ind', uL(V), 'set-volume', w.pipette, 'indicator', [9, 6]),
      T('volume-range', 'Stay inside the range', 'This pipette: 20–200 µL. Never set it outside its range: it is inaccurate and can be damaged'),
      tg('vr-ind', '20.0–200.0 µL only', 'volume-range', w.pipette, 'indicator', [9, 7], { sub: `Now ${uL(V)} · settings outside the range are refused` }),
    ];
    for (const [id, step] of [['forward-aspirate', 'asp'], ['forward-dispense', 'disp'], ['reverse-aspirate', 'asp'], ['reverse-dispense', 'disp'], ['repeat-aspirate', 'asp'], ['repeat-dispense', 'disp']]) {
      const [sub, stopText, stopAnchor] = M[step];
      const o = atS(id);
      out.push(T(id, `${M.name} · ${step === 'asp' ? M.aspirate : M.dispense}`, P.mode === 'repeat' && step === 'asp' ? `Aliquot ${read} = ${uL(V)} · ${sub}` : sub));
      out.push(tag(id + '-stop', stopText, o, w.pipette, stopAnchor, [-6, 0]));
      if (step === 'asp') {
        const fill = P.mode === 'repeat' ? `One fill: ${P.aliquots} × ${uL(V)} + extra` : P.mode === 'reverse' ? 'Set volume + extra' : '';
        out.push(tag(id + '-liq', `${uL(P.content)} in the tip`, o * has(P.content), w.pipette, 'tipLiquid', [8, 2], fill && P.content > V + 0.05 ? { sub: fill } : {}));
        if (P.mode === 'reverse') out.push(tag(id + '-gly', 'Glycerol (viscous)', o, w.pipette, 'glycerol', [-7, 6]));
      } else if (P.mode === 'repeat') {
        out.push(tag(id + '-wells', `${uL(V)} per tube`, o * has(P.wellsFilled), w.pipette, 'wells', [8, 6], { sub: `${P.wellsFilled} of 4 tubes` }));
        out.push(tag(id + '-res', `Residue: ${uL(P.content)}`, o * has(P.content), w.pipette, 'tipLiquid', [-7, -3]));
      } else {
        const delivered = P.tubes[P.mode === 'forward' ? 'D' : 'R'];
        out.push(tag(id + '-dest', `${uL(delivered)} delivered`, o * has(delivered), w.pipette, 'dest-live', P.mode === 'forward' ? [8, 5] : [30, -3]));
        out.push(tag(id + '-res', P.mode === 'reverse' ? 'Residue stays in the tip' : `${uL(P.content)} left in the tip`, o * has(P.content), w.pipette, 'tipLiquid', [8, -2]));
      }
    }
    return out;
  }
  specs.push(
    // Griffith: the opening hook
    T('griffith', 'Griffith, 1928', 'Two strains of pneumococcus, injected into mice', 'Before the DNA · a puzzle'),
    tg('g-s', 'S strain: smooth capsule', 'griffith', w.griffith, 'S', [-8, -9], { sub: 'mice died' }),
    tg('g-r', 'R strain: rough, no capsule', 'griffith', w.griffith, 'R', [6, -10], { sub: 'mice lived' }),
    T('griffith-mix', 'Dead S + live R', 'Heat-killed S alone was harmless. Mixed with live R, the mice died, and live S bacteria were found in them'),
    tg('g-dead', 'Heat-killed S', 'griffith-mix', w.griffith, 'deadS', [-8, -8]),
    tg('g-turned', 'R cells now make a capsule: S', 'griffith-mix', w.griffith, 'turned', [-14, 9]),
    T('griffith-question', 'Something passed across. What was it?', 'Griffith called it the “transforming principle” but could not say what it was. Avery, MacLeod and McCarty (1944) showed it is DNA; Hershey and Chase (1952) confirmed it'),
    tg('g-frag', 'From the dead S cells', 'griffith-question', w.griffith, 'fragments', [-9, -7]),
    // transcription in detail (after the Q-B2 reveal; the enzyme is named only after Q-B3)
    T('promoter', 'Promoter and TATA box', 'The promoter is the DNA just before the gene. Some promoters have a TATA box (here CATAAAA), gripped by TATA-binding protein'),
    tg('p-prom', 'Promoter', 'promoter', w.nano, 'promoter', [-10, 9]),
    tg('p-tata', 'TATA box', 'promoter', w.nano, 'tata', [8, 9]),
    tg('p-tbp', 'TATA-binding protein', 'promoter', w.nano, 'tbp', [8, -9]),
    T('initiation', 'Initiation', 'Transcription factors recruit the copying enzyme and position it at the start of the gene; the DNA opens'),
    tg('i-tf', 'Transcription factors', 'initiation', w.nano, 'factorsUp', [-8, -9]),
    tg('i-enz', 'Copying enzyme', 'initiation', w.nano, 'polymerase', [12, -8]),
    tg('i-start', 'Start of the gene', 'initiation', w.nano, 'geneStart', [-6, 10]),
    T('elongation', 'Elongation', 'RNA polymerase reads the template strand 3′→5′ and builds the RNA 5′→3′'),
    tg('el-pol', 'RNA polymerase', 'elongation', w.nano, 'polymerase', [14, -8]),
    tg('el-tpl', 'Template strand, read 3′→5′', 'elongation', w.nano, 'aheadTemplate', [-2, -12]),
    tg('el-rna', 'New RNA, built 5′→3′', 'elongation', w.nano, 'rnaNew', [-10, -8]),
    T('many-polymerases', 'Many polymerases at once', 'While one RNA polymerase moves on, others start behind it: one gene, many copies'),
    tg('m-pol', 'RNA polymerases', 'many-polymerases', w.nano, 'trail', [-8, -10]),
    tg('m-rna', 'Longer RNA: started earlier', 'many-polymerases', w.nano, 'trailRna', [8, -9]),
    T('termination', 'Termination', 'Past the end of the gene the RNA is released and the polymerase lets go of the DNA'),
    tg('te-rna', 'Transcript released: pre-mRNA', 'termination', w.nano, 'released', [8, -8]),
    tg('te-pol', 'RNA polymerase lets go', 'termination', w.nano, 'polymerase', [10, 8]),
    // RNA
    T('dna-vs-rna', 'DNA and RNA', 'DNA: two strands, bases A T C G · RNA: one strand, bases A U C G'),
    tg('r-dna', 'DNA: double strand', 'dna-vs-rna', w.rna, 'dna', [-10, -8]),
    tg('r-rna', 'RNA: single strand', 'dna-vs-rna', w.rna, 'rna', [8, -8]),
    tg('r-t', 'T (thymine)', 'dna-vs-rna', w.rna, 'T', [-10, 7]),
    tg('r-u', 'U (uracil) replaces T', 'dna-vs-rna', w.rna, 'U', [9, 7]),
    T('sugars', 'Deoxyribose and ribose', 'The sugar of DNA lacks one oxygen (de-oxy). Ribose, in RNA, carries –OH on carbon 2′'),
    tg('s-d', 'Deoxyribose (DNA)', 'sugars', w.rna, 'deoxy2', [-11, 8], { sub: 'H on carbon 2′' }),
    tg('s-r', 'Ribose (RNA)', 'sugars', w.rna, 'ribose2', [10, 8], { sub: '–OH on carbon 2′' }),
    T('rna-types', 'Three kinds of RNA', 'All are copied from DNA; each has its own job in making a protein'),
    tg('k-m', 'mRNA', 'rna-types', w.rna, 'mrnaType', [0, -13], { center: true, sub: 'messenger: carries the code to the ribosome' }),
    tg('k-t', 'tRNA', 'rna-types', w.rna, 'trnaType', [0, 15], { center: true, sub: 'transfer: brings an amino acid;<br>its anticodon pairs with a codon' }),
    tg('k-r', 'rRNA', 'rna-types', w.rna, 'rrnaType', [0, -13], { center: true, sub: 'ribosomal: with proteins, forms the<br>ribosome and joins the amino acids' }),
    T('pre-mrna', 'Pre-mRNA', 'The first copy of the β-globin gene: 3 exons (kept) and 2 introns (removed), 1,608 nucleotides'),
    tg('pm-e1', 'Exon 1', 'pre-mrna', w.rna, 'e1', [-3, -9]),
    tg('pm-i1', 'Intron 1', 'pre-mrna', w.rna, 'i1', [-2, 9]),
    tg('pm-e2', 'Exon 2', 'pre-mrna', w.rna, 'e2', [2, -9]),
    tg('pm-i2', 'Intron 2', 'pre-mrna', w.rna, 'i2', [9, 3], { sub: '850 nucleotides' }),
    tg('pm-e3', 'Exon 3', 'pre-mrna', w.rna, 'e3', [3, -9]),
    T('cap-tail', '5′ cap and poly(A) tail', 'A modified G caps the 5′ end; about 200 A are added at the 3′ end. They protect the mRNA and help it leave the nucleus and be translated'),
    tg('ct-cap', '5′ cap', 'cap-tail', w.rna, 'cap', [-6, -9]),
    tg('ct-tail', 'Poly(A) tail', 'cap-tail', w.rna, 'tail', [6, -9]),
    T('splicing', 'Splicing', 'snRNPs assemble into a spliceosome, cut out each intron as a lariat and join the exons'),
    tg('sp-sn', 'Spliceosome (snRNPs)', 'splicing', w.rna, 'spliceosome', [8, -9]),
    tg('sp-lar', 'Intron removed: a lariat', 'splicing', w.rna, 'lariat', [9, -7]),
    tg('sp-join', 'Exons joined', 'splicing', w.rna, 'join', [6, 10]),
    T('mature-mrna', 'Mature mRNA', '5′ cap · exons 1, 2, 3 · poly(A) tail: 628 nucleotides plus the tail, ready to leave the nucleus'),
    tg('mm-cap', '5′ cap', 'mature-mrna', w.rna, 'cap', [-6, -9]),
    tg('mm-ex', 'Exons 1 · 2 · 3', 'mature-mrna', w.rna, 'e2', [0, -11], { center: true }),
    tg('mm-tail', 'Poly(A) tail', 'mature-mrna', w.rna, 'tail', [6, -9]),
    T('alt-splicing', 'Alternative splicing', 'Keeping different exons gives different mRNAs, so one gene can make several proteins. A general example: β-globin is spliced one way'),
    tg('as-pre', 'Pre-mRNA: exons 1 2 3 4', 'alt-splicing', w.rna, 'altPre', [-6, -9]),
    tg('as-1', 'mRNA: exons 1 2 4', 'alt-splicing', w.rna, 'altM1', [-6, 9]),
    tg('as-2', 'mRNA: exons 1 3 4', 'alt-splicing', w.rna, 'altM2', [6, 9]),
    T('prokaryotes', 'Prokaryotes do not process', 'Bacteria have no nucleus: ribosomes translate the mRNA while it is still being made. No cap, no tail, no splicing (not to scale)'),
    tg('pk-cell', 'No nucleus: the DNA lies in the cytoplasm', 'prokaryotes', w.rna, 'prokDNA', [6, 9]),
    tg('pk-pol', 'RNA polymerase', 'prokaryotes', w.rna, 'prokPol', [8, 7]),
    tg('pk-ribo', 'Ribosomes already translating', 'prokaryotes', w.rna, 'prokRibo', [-6, -9]),
    // translation in detail
    T('translation-start', 'Translation begins', 'The small subunit, carrying the initiator tRNA with Met, binds near the 5′ cap and scans the leader (5′ UTR) to AUG. Then the large subunit joins'),
    tg('ts-ssu', 'Small subunit', 'translation-start', w.nano, 'ssu', [-12, -3]),
    tg('ts-trna', 'Initiator tRNA (Met)', 'translation-start', w.nano, 'trnaP', [-10, -6]),
    tg('ts-aug', 'AUG start codon', 'translation-start', w.nano, 'codon', [10, -6]),
    tg('ts-lsu', 'Large subunit joins', 'translation-start', w.nano, 'lsu', [8, -7]),
    T('a-site', 'P site and A site', 'The P site holds the tRNA with the chain; the next tRNA, matching the codon, enters the A site'),
    tg('as-p', 'P site', 'a-site', w.nano, 'psite', [-9, -7]),
    tg('as-a', 'A site: next tRNA arrives', 'a-site', w.nano, 'asite', [9, -8]),
    tg('as-e', 'E site: exit', 'a-site', w.nano, 'esite', [-9, 8]),
    T('peptide-bond', 'Peptide bond', 'rRNA in the large subunit joins the chain to the new amino acid: the ribosome is a ribozyme'),
    tg('pb-bond', 'Peptide bond, made by rRNA', 'peptide-bond', w.nano, 'ptc', [9, -7]),
    tg('pb-chain', 'Met–Val', 'peptide-bond', w.nano, 'chain', [-8, -7], { small: true }),
    T('stop-codon', 'Stop codon', 'UAA, UAG or UGA: no tRNA matches a stop codon. A release factor, a protein, binds the A site instead'),
    tg('sc-stop', 'Stop codon UAA', 'stop-codon', w.term, 'stop', [9, 8]),
    tg('sc-rf', 'Release factor (a protein)', 'stop-codon', w.term, 'rf', [9, -8]),
    tg('sc-trna', 'Last tRNA: His 146', 'stop-codon', w.term, 'ptrna', [-10, -7]),
    T('release', 'Release and recycling', 'The finished chain is set free; the subunits separate and can start again on another mRNA'),
    tg('rl-chain', 'Finished chain released', 'release', w.term, 'chain', [8, -7]),
    tg('rl-lsu', 'Large subunit', 'release', w.term, 'lsu', [9, -6]),
    tg('rl-ssu', 'Small subunit', 'release', w.term, 'ssu', [9, 6]),
    T('polysome', 'Polysome', 'Several ribosomes read one mRNA at the same time, each a little further along'),
    tg('po-5', '5′ end', 'polysome', w.term, 'poly5', [-6, 7]),
    tg('po-3', '3′ end', 'polysome', w.term, 'poly3', [6, 7]),
    tg('po-ribo', 'Ribosomes', 'polysome', w.term, 'polyRibo', [-6, -9]),
    tg('po-chain', 'Longer chain: started earlier', 'polysome', w.term, 'polyChain', [12, -24]),
    // Part 2: the micropipette (live values when the presenter is connected)
    ...partTwo(w.pipette.live()),
  );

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
