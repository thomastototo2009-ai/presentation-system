// Derives the procedural B-DNA template from PDB 1BNA and the beta-globin sequence from
// NCBI RefSeq NM_000518.5, and validates both.
//
//   npm run build:dna        (from visual/)
//
// Inputs : assets/dna/source/1BNA.cif        (wwPDB, CC0 1.0)  Drew et al. 1981 B-DNA dodecamer
//          assets/dna/source/NM_000518.gb    (NCBI RefSeq mRNA, no NCBI use restrictions)
//          assets/dna/source/NG_059281.gb    (NCBI RefSeqGene genomic HBB region, same terms)
//          assets/hemoglobin/hb-2dn1.json    (beta chain sequence from PDB 2DN1)
// Output : assets/dna/dna.json
//
// The renderer builds DNA procedurally (any sequence, any length) from a per-base-pair template
// measured here on the real crystal structure: helical rise and twist, and the cylindrical
// position of each strand's phosphate (P), sugar (C1') and base atoms relative to the base-pair
// frame. The script then regenerates the dodecamer from the template and reports the RMSD
// against the deposited atoms, so the procedural helix is checked against experiment.

import fs from 'node:fs';
import path from 'node:path';
import { readLoop } from './lib/geom.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'assets/dna');
const cif = fs.readFileSync(path.join(DIR, 'source/1BNA.cif'), 'utf8');
const gb = fs.readFileSync(path.join(DIR, 'source/NM_000518.gb'), 'utf8');
const ng = fs.readFileSync(path.join(DIR, 'source/NG_059281.gb'), 'utf8');
const hb = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/hemoglobin/hb-2dn1.json'), 'utf8'));

// ---------------------------------------------------------------- vector helpers
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(...a);
const unit = (a) => mul(a, 1 / norm(a));
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const sd = (xs) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const DEG = 180 / Math.PI;

// ---------------------------------------------------------------- 1BNA atoms
const rows = readLoop(cif, '_atom_site').filter((r) => r.group_PDB === 'ATOM' && r.pdbx_PDB_model_num === '1');
const res = new Map(); // key chain:seq -> {comp, atoms{name: [x,y,z]}}
for (const r of rows) {
  if (r.label_alt_id !== '.' && r.label_alt_id !== 'A') continue;
  const key = `${r.auth_asym_id}:${r.auth_seq_id}`;
  if (!res.has(key)) res.set(key, { comp: r.label_comp_id, chain: r.auth_asym_id, seq: +r.auth_seq_id, atoms: {} });
  res.get(key).atoms[r.label_atom_id] = [+r.Cartn_x, +r.Cartn_y, +r.Cartn_z];
}
const strandA = [...res.values()].filter((x) => x.chain === 'A').sort((a, b) => a.seq - b.seq);
const strandB = [...res.values()].filter((x) => x.chain === 'B').sort((a, b) => a.seq - b.seq);
const base = (comp) => comp.replace(/^D/, '');
const COMPLEMENT = { A: 'T', T: 'A', G: 'C', C: 'G' };
// Watson-Crick partner of A_i is B_(n+1-i) when B is listed 5'->3'
const pairs = strandA.map((a, i) => ({ a, b: strandB[strandB.length - 1 - i] }));
for (const p of pairs) {
  if (COMPLEMENT[base(p.a.comp)] !== base(p.b.comp)) throw new Error(`not Watson-Crick: ${p.a.comp}${p.a.seq}/${p.b.comp}${p.b.seq}`);
}
const seqA = strandA.map((r) => base(r.comp)).join('');

// ---------------------------------------------------------------- helix axis
// Base-pair centres (midpoint of the two C1' atoms) trace the axis; fit a line through the
// central 10 pairs (the terminal pairs fray) by principal component.
const core = pairs.slice(1, -1);
const centres = core.map((p) => mul(add(p.a.atoms["C1'"], p.b.atoms["C1'"]), 0.5));
const centroid = mul(centres.reduce(add, [0, 0, 0]), 1 / centres.length);
let axis = [0, 0, 1];
{
  // power iteration on the covariance matrix
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const c of centres) { const d = sub(c, centroid); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; }
  for (let it = 0; it < 200; it++) axis = unit([dot(C[0], axis), dot(C[1], axis), dot(C[2], axis)]);
  // point the axis along strand A, 5' -> 3'
  if (dot(sub(centres.at(-1), centres[0]), axis) < 0) axis = mul(axis, -1);
}
const ref = unit(sub(core[0].a.atoms["C1'"], centroid)); // any vector, made perpendicular below
const ex = unit(sub(ref, mul(axis, dot(ref, axis))));
const ey = cross(axis, ex);
const cyl = (p) => {
  const d = sub(p, centroid);
  const z = dot(d, axis);
  const x = dot(d, ex), y = dot(d, ey);
  return { r: Math.hypot(x, y), th: Math.atan2(y, x), z };
};

// ---------------------------------------------------------------- per-step rise and twist
// Base-pair frame angle = direction of the C1'(B) -> C1'(A) vector projected on the plane.
const frame = core.map((p) => {
  const v = sub(p.a.atoms["C1'"], p.b.atoms["C1'"]);
  const vp = sub(v, mul(axis, dot(v, axis)));
  const mid = mul(add(p.a.atoms["C1'"], p.b.atoms["C1'"]), 0.5);
  return { th: Math.atan2(dot(vp, ey), dot(vp, ex)), z: dot(sub(mid, centroid), axis) };
});
const twists = [], rises = [];
for (let i = 1; i < frame.length; i++) { twists.push(wrap(frame[i].th - frame[i - 1].th)); rises.push(frame[i].z - frame[i - 1].z); }
const TWIST = mean(twists), RISE = mean(rises);

// ---------------------------------------------------------------- template (relative to bp frame)
// For each strand, atoms of a nucleotide in cylindrical coordinates relative to its pair's frame.
// Averaged over the core pairs, separately for purines and pyrimidines where it matters.
const BACKBONE = ['P', "O5'", "C5'", "C4'", "C3'", "O3'", "C1'"];
const RING = { A: ['N9', 'C8', 'N7', 'C5', 'C6', 'N1', 'C2', 'N3', 'C4'], G: ['N9', 'C8', 'N7', 'C5', 'C6', 'N1', 'C2', 'N3', 'C4'],
  C: ['N1', 'C2', 'N3', 'C4', 'C5', 'C6'], T: ['N1', 'C2', 'N3', 'C4', 'C5', 'C6'] };
const PURINE = { A: true, G: true, C: false, T: false };
function relative(p, f) {
  const c = cyl(p);
  return { r: c.r, dth: wrap(c.th - f.th), dz: c.z - f.z };
}
const acc = {}; // key strand:kind:atom -> list
const push = (k, v) => (acc[k] ??= []).push(v);
core.forEach((p, i) => {
  const f = frame[i];
  for (const [strand, nuc] of [['a', p.a], ['b', p.b]]) {
    for (const name of BACKBONE) if (nuc.atoms[name]) push(`${strand}:bb:${name}`, relative(nuc.atoms[name], f));
    const b = base(nuc.comp);
    // base ring centre and the base's far edge (the atom that faces the partner)
    const ring = RING[b].map((n) => nuc.atoms[n]).filter(Boolean);
    const rc = mul(ring.reduce(add, [0, 0, 0]), 1 / ring.length);
    push(`${strand}:${PURINE[b] ? 'pur' : 'pyr'}:ring`, relative(rc, f));
    const edge = nuc.atoms[PURINE[b] ? 'N1' : 'N3'];
    push(`${strand}:${PURINE[b] ? 'pur' : 'pyr'}:edge`, relative(edge, f));
  }
});
const avg = (list) => ({
  r: +mean(list.map((x) => x.r)).toFixed(3),
  dth: +Math.atan2(mean(list.map((x) => Math.sin(x.dth))), mean(list.map((x) => Math.cos(x.dth)))).toFixed(4),
  dz: +mean(list.map((x) => x.dz)).toFixed(3),
  n: list.length,
});
const template = Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, avg(v)]));

// ---------------------------------------------------------------- validation: regenerate 1BNA
function generate(nbp, seq) {
  // positions in the helix frame: x, y around the axis, z along it
  const out = [];
  for (let i = 0; i < nbp; i++) {
    const th0 = i * TWIST, z0 = i * RISE;
    for (const strand of ['a', 'b']) {
      for (const name of ['P', "C1'"]) {
        const t = template[`${strand}:bb:${name}`];
        if (!t) continue;
        out.push({ i, strand, name, p: [t.r * Math.cos(th0 + t.dth), t.r * Math.sin(th0 + t.dth), z0 + t.dz] });
      }
    }
  }
  return out;
}
function kabschRMSD(P, Q) {
  // optimal superposition RMSD between point lists (Horn's quaternion method)
  const cP = mul(P.reduce(add, [0, 0, 0]), 1 / P.length), cQ = mul(Q.reduce(add, [0, 0, 0]), 1 / Q.length);
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < P.length; k++) {
    const a = sub(P[k], cP), b = sub(Q[k], cQ);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[i][j] += a[i] * b[j];
  }
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S;
  const N = [
    [xx + yy + zz, yz - zy, zx - xz, xy - yx],
    [yz - zy, xx - yy - zz, xy + yx, zx + xz],
    [zx - xz, xy + yx, -xx + yy - zz, yz + zy],
    [xy - yx, zx + xz, yz + zy, -xx - yy + zz],
  ];
  // largest eigenvalue by power iteration on a shifted matrix
  const shift = 1e4;
  let q = [1, 0, 0, 0];
  for (let it = 0; it < 2000; it++) {
    const nq = N.map((row, i) => row.reduce((s, v, j) => s + v * q[j], 0) + shift * q[i]);
    const l = Math.hypot(...nq); q = nq.map((v) => v / l);
  }
  const lam = N.map((row, i) => row.reduce((s, v, j) => s + v * q[j], 0)).reduce((s, v, i) => s + v * q[i], 0);
  let e = 0;
  for (let k = 0; k < P.length; k++) e += dot(sub(P[k], cP), sub(P[k], cP)) + dot(sub(Q[k], cQ), sub(Q[k], cQ));
  return Math.sqrt(Math.max(0, (e - 2 * lam) / P.length));
}
const gen = generate(core.length);
const real = [], model = [];
for (const g of gen) {
  const p = core[g.i];
  const nuc = g.strand === 'a' ? p.a : p.b;
  if (!nuc.atoms[g.name]) continue;
  real.push(nuc.atoms[g.name]); model.push(g.p);
}
const rmsd = kabschRMSD(real, model);

// phosphate radius and minor-groove width (shortest cross-strand P-P minus 5.8 A, the usual
// convention that subtracts two phosphate van der Waals radii)
const pRad = [...strandA, ...strandB].filter((r) => r.atoms.P).map((r) => cyl(r.atoms.P).r);
const minor = [];
for (const a of strandA.slice(2, -2)) {
  if (!a.atoms.P) continue;
  let best = Infinity;
  for (const b of strandB) if (b.atoms.P) best = Math.min(best, norm(sub(a.atoms.P, b.atoms.P)));
  minor.push(best - 5.8);
}

// ---------------------------------------------------------------- beta-globin mRNA (RefSeq)
const version = (gb.match(/^VERSION\s+(\S+)/m) ?? [])[1];
const cdsM = gb.match(/^\s+CDS\s+(\d+)\.\.(\d+)/m);
// sequence after the ORIGIN line (the word ORIGIN itself contains G and N)
const originOf = (text) => text.slice(text.indexOf('\nORIGIN')).split('\n').slice(2).join('\n').replace(/[^acgtn]/gi, '').toUpperCase();
const origin = originOf(gb);
const [cdsStart, cdsEnd] = [Number(cdsM[1]), Number(cdsM[2])];
const cds = origin.slice(cdsStart - 1, cdsEnd);
const CODE = {};
{
  const b = 'TCAG', aa = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
  let k = 0;
  for (const x of b) for (const y of b) for (const z of b) CODE[x + y + z] = aa[k++];
}
let protein = '';
for (let i = 0; i + 3 <= cds.length; i += 3) protein += CODE[cds.slice(i, i + 3)];
const beta = hb.chains.find((c) => c.role === 'beta1').fullSequence;
const matches2DN1 = protein === 'M' + beta + '*';
const gbTranslation = (gb.match(/\/translation="([^"]+)"/) ?? [])[1]?.replace(/\s+/g, '');

// ---------------------------------------------------------------- genomic window (RefSeqGene)
// The DNA shown on screen is the real gene: promoter end, exon 1 (5' UTR + codons 1-30) and the
// start of intron 1. Splicing the three exons must give back the RefSeq mRNA exactly.
const genomic = originOf(ng);
const ngVersion = (ng.match(/^VERSION\s+(\S+)/m) ?? [])[1];
const mrnaJoin = ng.match(/^\s+mRNA\s+join\(([^)]+)\)/m)[1].split(',').map((x) => x.split('..').map(Number));
const spliced = mrnaJoin.map(([a, b]) => genomic.slice(a - 1, b)).join('');
const splicedMatches = spliced === origin;
const [tss] = mrnaJoin[0];
const exon1End = mrnaJoin[0][1];
const cdsJoin = ng.match(/^\s+CDS\s+join\(([^)]+)\)/m)[1].split(',').map((x) => x.split('..').map(Number));
const atg = cdsJoin[0][0];
const WIN_START = tss - 430, WIN_END = exon1End + 108; // 680 bp: two nucleosomes upstream, promoter, exon 1, intron 1 start
const window = {
  source: `NCBI RefSeqGene ${ngVersion}, positions ${WIN_START}..${WIN_END}`,
  seq: genomic.slice(WIN_START - 1, WIN_END),
  // indices into seq (0-based)
  tss: tss - WIN_START, atg: atg - WIN_START, exon1End: exon1End - WIN_START,
};

// ---------------------------------------------------------------- write
const out = {
  source: {
    structure: 'PDB 1BNA (CGCGAATTCGCG, B-DNA dodecamer, X-ray 1.9 A; Drew et al. 1981 PNAS 78:2179) — CC0 1.0',
    sequence: `NCBI RefSeq ${version} Homo sapiens haemoglobin subunit beta (HBB) mRNA, CDS ${cdsStart}..${cdsEnd}`,
  },
  helix: {
    riseA: +RISE.toFixed(3),
    twistDeg: +(TWIST * DEG).toFixed(2),
    bpPerTurn: +(360 / (TWIST * DEG)).toFixed(2),
    handedness: TWIST > 0 ? 'right' : 'left',
    phosphateRadiusA: +mean(pRad).toFixed(2),
  },
  template,
  validation: {
    dodecamer: seqA,
    pairsUsed: core.length,
    riseSdA: +sd(rises).toFixed(3),
    twistSdDeg: +(sd(twists) * DEG).toFixed(2),
    phosphateRadiusSdA: +sd(pRad).toFixed(2),
    minorGrooveWidthMeanA: +mean(minor).toFixed(2),
    minorGrooveWidthMinA: +Math.min(...minor).toFixed(2),
    rmsdP_C1prime_A: +rmsd.toFixed(2),
    atomsCompared: real.length,
  },
  gene: {
    name: 'HBB (beta-globin), chromosome 11',
    cds,
    protein,
    translationMatchesRefSeq: protein.replace(/\*$/, '') === gbTranslation,
    matchesPDB2DN1BetaChain: matches2DN1,
    note: 'Initiator Met is removed after translation: the mature beta chain is 146 amino acids starting Val-His-Leu.',
    mrna: origin,
    mrnaCdsStart: cdsStart - 1,
    exonsSplicedEqualRefSeqMrna: splicedMatches,
    window,
  },
};
fs.writeFileSync(path.join(DIR, 'dna.json'), JSON.stringify(out, null, 1) + '\n');
console.log('helix', out.helix);
console.log('validation', out.validation);
console.log('gene: CDS', cds.length, 'nt; first codons', cds.slice(0, 27).match(/.../g).join(' '));
console.log('translation = M + 2DN1 beta chain + stop:', matches2DN1, '| equals RefSeq /translation:', out.gene.translationMatchesRefSeq);
console.log('genomic exons spliced = RefSeq mRNA:', splicedMatches, '| window', window.source, 'TSS@', window.tss, 'ATG@', window.atg, window.seq.slice(window.atg, window.atg + 12));
if (!matches2DN1 || !out.gene.translationMatchesRefSeq || !splicedMatches) process.exit(1);
