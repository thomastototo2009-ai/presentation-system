// Builds the stylised molecular machines for the DNA -> RNA -> protein segment:
// RNA polymerase, ribosome (small + large subunit), nuclear pore complex, tRNA, histones and
// transcription factors.
//
//   npm run build:machines        (from visual/)
//
// Output: assets/machines/machines.json + machines.bin
//
// These are NOT atomic structures. They are protein-like surfaces made the same way as the
// haemoglobin surfaces (a smooth Gaussian envelope of beads, marching cubes, baked ambient
// occlusion), with the beads filling a hand-designed shape at the real overall size of each
// machine (dimensions noted below, in angstrom). A seeded random generator makes the build
// reproducible.
//
//   RNA polymerase II   ~150 x 120 x 130 A, DNA channel, cleft, RNA exit channel
//   ribosome (80S)      ~250-300 A across; small subunit carries the mRNA, large subunit the
//                       peptidyl-transferase centre and exit tunnel; tRNA sites E, P, A
//   nuclear pore        ~1000 A across the ring, central channel ~450 A, eight-fold symmetric
//   tRNA                L-shape, arms ~70 A, ~20 A thick

import fs from 'node:fs';
import path from 'node:path';
import { surface, buildHash, createBin } from './lib/geom.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'assets/machines');
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- deterministic noise
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash3(i, j, k, seed) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647 + seed * 974634281) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z, seed) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const fx = x - i, fy = y - j, fz = z - k;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  let s = 0;
  for (let c = 0; c < 8; c++) {
    const a = c & 1, b = (c >> 1) & 1, d = (c >> 2) & 1;
    s += hash3(i + a, j + b, k + d, seed) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
  }
  return s * 2 - 1;
}
const fbm = (p, f, seed) => vnoise(p[0] * f, p[1] * f, p[2] * f, seed) * 0.65 + vnoise(p[0] * f * 2.1, p[1] * f * 2.1, p[2] * f * 2.1, seed + 7) * 0.35;

// ---------------------------------------------------------------- signed distance primitives
const len = (x, y, z) => Math.hypot(x, y, z);
const ellipsoid = (p, c, r) => {
  const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2];
  const k = len(x, y, z);
  return (k - 1) * Math.min(r[0], r[1], r[2]);
};
const sphere = (p, c, r) => len(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
function capsule(p, a, b, r) {
  const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)));
  return len(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - r;
}
const box = (p, c, h) => {
  const q = [Math.abs(p[0] - c[0]) - h[0], Math.abs(p[1] - c[1]) - h[1], Math.abs(p[2] - c[2]) - h[2]];
  return len(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

/** Fill a shape with beads (jittered grid), keeping a shell just inside its surface. */
function beadsFor(sdf, bounds, { spacing, radius, shell, seed }) {
  const rand = mulberry32(seed);
  const out = [];
  for (let x = bounds[0][0]; x <= bounds[1][0]; x += spacing)
    for (let y = bounds[0][1]; y <= bounds[1][1]; y += spacing)
      for (let z = bounds[0][2]; z <= bounds[1][2]; z += spacing) {
        const p = [x + (rand() - 0.5) * spacing * 0.8, y + (rand() - 0.5) * spacing * 0.8, z + (rand() - 0.5) * spacing * 0.8];
        const d = sdf(p);
        if (d < -radius * 0.2 && d > -shell) out.push({ x: p[0], y: p[1], z: p[2], r: radius * (0.85 + rand() * 0.35) });
      }
  return out;
}

const bin = createBin();
function pack(name, beads, opts) {
  const t0 = Date.now();
  const hash = buildHash(beads, opts.aoReach / 2);
  const s = surface(beads, { ...opts, burialHash: hash });
  const ref = {
    positions: bin.push(s.positions), normals: bin.push(s.normals), indices: bin.push(s.indices), ao: bin.push(s.ao),
    vertexCount: s.positions.length / 3, triangleCount: s.indices.length / 3,
  };
  console.log(`${name.padEnd(5)} ${beads.length} beads -> ${ref.triangleCount} triangles (${Date.now() - t0} ms)`);
  return ref;
}

const manifest = { units: 'angstrom', note: 'Stylised shapes at real overall size; not atomic structures.', machines: {} };

// ---------------------------------------------------------------- RNA polymerase
// local frame: DNA axis = x, through the origin; RNA leaves through an exit channel toward -z/+y
{
  // the RNA-DNA hybrid sits upstream of the active site (local -x); RNA peels off at its upstream
  // end and leaves through the exit channel
  const exitDir = [-0.22, 0.55, -0.8]; const el = Math.hypot(...exitDir); exitDir.forEach((v, i) => (exitDir[i] = v / el));
  const exitA = [-24, 6, -8], exitB = exitA.map((v, i) => v + exitDir[i] * 85);
  const sdf = (p) => {
    let d = ellipsoid(p, [0, 10, 2], [76, 62, 66]);
    d = smin(d, sphere(p, [-38, 46, 28], 34), 18); // clamp
    d = smin(d, sphere(p, [30, -38, 26], 30), 16); // lower jaw
    d = smin(d, sphere(p, [42, 40, -30], 28), 16); // stalk
    d += fbm(p, 1 / 22, 3) * 7;
    d = smax(d, -(len(0, p[1], p[2]) - 17), 6); // DNA channel along x
    d = smax(d, -box(p, [0, 48, 0], [44, 42, 13]), 8); // cleft opening above the channel
    d = smax(d, -capsule(p, exitA, exitB, 9.5), 5); // RNA exit channel
    return d;
  };
  const beads = beadsFor(sdf, [[-110, -90, -100], [110, 110, 110]], { spacing: 4.2, radius: 3.0, shell: 11, seed: 11 });
  manifest.machines.polymerase = {
    surface: pack('pol', beads, { grid: 3.0, blob: 0.85, radScale: 1.0, aoReach: 22 }),
    anchors: { rnaExitIn: exitA, rnaExit: exitB.map((v) => +v.toFixed(1)), active: [4, 0, 0], body: [-10, 40, 40] },
  };
}

// ---------------------------------------------------------------- ribosome
// local frame: mRNA along x (5' at -x) at y = 0 on top of the small subunit; tRNA sites E, P, A
// at x = -CODON, 0, +CODON; tRNAs stand up toward the large subunit's peptidyl-transferase centre.
const CODON = 19; // 3 nucleotides at the renderer's 6.3 A spacing
{
  const cavity = (p) => box(p, [0, 36, 0], [52, 38, 36]);
  const tunnelDir = [0, 0.72, -0.69];
  const ptc = [8, 74, 0];
  const tunnelB = ptc.map((v, i) => v + tunnelDir[i] * 150);
  const ssuSdf = (p) => {
    let d = ellipsoid(p, [0, -54, 6], [118, 54, 88]);
    d = smin(d, sphere(p, [-40, -26, -58], 44), 22); // head
    d = smin(d, sphere(p, [62, -44, 54], 34), 18); // platform
    d += fbm(p, 1 / 26, 5) * 8;
    d = smax(d, -(len(0, p[1] + 1, p[2]) - 10.5), 4); // mRNA groove
    d = smax(d, -cavity(p), 10);
    return d;
  };
  const lsuSdf = (p) => {
    let d = ellipsoid(p, [0, 96, -6], [142, 86, 120]);
    d = smin(d, sphere(p, [10, 172, 26], 44), 24); // central protuberance
    d = smin(d, sphere(p, [-140, 104, 12], 36), 18); // L1 stalk
    d = smin(d, sphere(p, [138, 86, 12], 30), 16); // P stalk
    d += fbm(p, 1 / 28, 9) * 9;
    d = smax(d, -cavity(p), 10);
    d = smax(d, -capsule(p, ptc, tunnelB, 8), 4); // exit tunnel
    d = Math.max(d, -(p[1] - 10)); // stays above the interface
    return d;
  };
  const ssuBeads = beadsFor(ssuSdf, [[-170, -125, -150], [170, 30, 150]], { spacing: 5.2, radius: 3.8, shell: 13, seed: 21 });
  const lsuBeads = beadsFor(lsuSdf, [[-190, 0, -150], [190, 225, 160]], { spacing: 5.4, radius: 4.0, shell: 13, seed: 23 });
  manifest.machines.ssu = { surface: pack('ssu', ssuBeads, { grid: 3.8, blob: 0.85, radScale: 1.0, aoReach: 26 }) };
  manifest.machines.lsu = { surface: pack('lsu', lsuBeads, { grid: 4.2, blob: 0.85, radScale: 1.0, aoReach: 26 }) };
  manifest.machines.ribosome = {
    anchors: { E: [-CODON, 0, 0], P: [0, 0, 0], A: [CODON, 0, 0], ptc, tunnelExit: tunnelB.map((v) => +v.toFixed(1)), codon: CODON },
  };
}

// ---------------------------------------------------------------- nuclear pore complex
// local frame: pore axis = x (cytoplasm at +x), centred in the envelope
{
  const R_RING = 520;
  const sdf = (p) => {
    const r = Math.hypot(p[1], p[2]);
    const a = Math.atan2(p[2], p[1]);
    const seg = Math.PI / 4;
    const a8 = ((a % seg) + seg) % seg - seg / 2; // angle within one of 8 sectors
    const q = [p[0], r * Math.cos(a8), r * Math.sin(a8)]; // sector-local point
    let d = Infinity;
    for (const x of [-165, 165]) d = smin(d, ellipsoid(q, [x, R_RING, 0], [72, 92, 120]), 40); // nuclear + cytoplasmic rings
    d = smin(d, ellipsoid(q, [0, 420, 0], [120, 120, 130]), 50); // spoke ring
    d = smin(d, ellipsoid(q, [0, 300, 0], [90, 70, 95]), 40); // inner ring lining the channel
    // cytoplasmic filaments and nuclear basket
    d = smin(d, capsule(q, [190, R_RING, 0], [520, R_RING - 120, 20], 22), 30);
    d = smin(d, capsule(q, [-190, R_RING, 0], [-640, 250, 0], 20), 30);
    d = smin(d, capsule(q, [-640, 250, 0], [-660, 200, 80], 26), 30); // distal ring segment
    d += fbm(p, 1 / 60, 13) * 16;
    return d;
  };
  const beads = beadsFor(sdf, [[-720, -700, -700], [600, 700, 700]], { spacing: 13, radius: 9.5, shell: 32, seed: 31 });
  manifest.machines.npc = {
    surface: pack('npc', beads, { grid: 14, blob: 0.85, radScale: 1.0, aoReach: 60 }),
    anchors: { centre: [0, 0, 0], channelRadius: 230, ringRadius: R_RING },
  };
}

// ---------------------------------------------------------------- tRNA (L shape)
// local frame: anticodon loop at the origin, elbow up-left, CCA acceptor end up-right
{
  const anticodon = [0, 0, 0], elbow = [-30, 62, 0], cca = [34, 78, 0];
  const sdf = (p) => {
    let d = capsule(p, [0, 6, 0], elbow, 10.5);
    d = smin(d, capsule(p, elbow, [cca[0] - 4, cca[1] - 2, 0], 10), 8);
    d = smin(d, sphere(p, [-26, 52, 9], 12), 8); // D loop
    d = smin(d, sphere(p, [-22, 70, -8], 11), 8); // T loop
    d = smin(d, ellipsoid(p, [0, 2, 0], [13, 9, 9]), 6); // anticodon loop
    d += fbm(p, 1 / 9, 17) * 1.6;
    return d;
  };
  const beads = beadsFor(sdf, [[-50, -15, -25], [52, 95, 25]], { spacing: 2.6, radius: 2.0, shell: 7, seed: 41 });
  manifest.machines.trna = {
    surface: pack('trna', beads, { grid: 2.0, blob: 0.85, radScale: 1.0, aoReach: 12 }),
    anchors: { anticodon, elbow, cca },
  };
}

// ---------------------------------------------------------------- histone octamer (nucleosome core)
// local frame: superhelix axis = y; ~65 A across, ~57 A tall; DNA wraps at radius ~42 A
{
  const sdf = (p) => {
    let d = Math.max(Math.hypot(p[0], p[2]) - 33, Math.abs(p[1]) - 27);
    d = smin(d, sphere(p, [0, 0, 0], 34), 14);
    for (let k = 0; k < 4; k++) { // tails poking out between the DNA gyres
      const a = (k / 4) * Math.PI * 2 + 0.4;
      d = smin(d, capsule(p, [Math.cos(a) * 26, (k % 2 ? 1 : -1) * 6, Math.sin(a) * 26], [Math.cos(a) * 52, (k % 2 ? 1 : -1) * 2, Math.sin(a) * 52], 4), 6);
    }
    d += fbm(p, 1 / 12, 23) * 2.5;
    return d;
  };
  const beads = beadsFor(sdf, [[-60, -40, -60], [60, 40, 60]], { spacing: 3.2, radius: 2.4, shell: 8, seed: 51 });
  manifest.machines.histone = {
    surface: pack('hist', beads, { grid: 2.4, blob: 0.85, radScale: 1.0, aoReach: 14 }),
    anchors: { wrapRadius: 42, wrapPitch: 26, wrapTurns: 1.67 },
  };
}

// ---------------------------------------------------------------- transcription factors
// local frame: DNA axis = x through the origin; each factor sits astride the helix (+y side)
// and grips it through a DNA channel. TATA-box factor: a saddle ~70 A long (TBP plus partners,
// simplified); smaller sequence-specific factor ~50 A (CCAAT- and CACCC-box binders).
{
  const sdf = (p) => {
    let d = ellipsoid(p, [0, 16, 0], [36, 26, 30]);
    d = smin(d, ellipsoid(p, [-4, -2, 17], [28, 18, 11]), 10); // saddle flanks reaching round the DNA
    d = smin(d, ellipsoid(p, [4, -2, -17], [28, 18, 11]), 10);
    d = smin(d, sphere(p, [-14, 38, 6], 15), 10);
    d += fbm(p, 1 / 12, 61) * 2.8;
    d = smax(d, -(len(0, p[1], p[2]) - 11.5), 4); // DNA channel along x
    return d;
  };
  const beads = beadsFor(sdf, [[-50, -30, -40], [50, 60, 40]], { spacing: 3.2, radius: 2.4, shell: 8, seed: 63 });
  manifest.machines.tfSaddle = {
    surface: pack('tfS', beads, { grid: 2.4, blob: 0.85, radScale: 1.0, aoReach: 14 }),
    anchors: { top: [0, 44, 0] },
  };
}
{
  const sdf = (p) => {
    let d = ellipsoid(p, [0, 15, 0], [24, 20, 20]);
    d = smin(d, sphere(p, [10, 30, -6], 11), 8);
    d = smin(d, ellipsoid(p, [0, 0, 13], [16, 13, 8]), 8); // grips one side of the helix
    d += fbm(p, 1 / 10, 71) * 2.2;
    d = smax(d, -(len(0, p[1], p[2]) - 11.5), 4);
    return d;
  };
  const beads = beadsFor(sdf, [[-34, -22, -28], [34, 48, 28]], { spacing: 2.8, radius: 2.1, shell: 7, seed: 73 });
  manifest.machines.tf = {
    surface: pack('tf', beads, { grid: 2.2, blob: 0.85, radScale: 1.0, aoReach: 12 }),
    anchors: { top: [0, 36, 0] },
  };
}

manifest.bin = 'machines.bin';
const buf = bin.buffer();
fs.writeFileSync(path.join(OUT, 'machines.bin'), buf);
fs.writeFileSync(path.join(OUT, 'machines.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`wrote machines.json + machines.bin (${(buf.length / 1e6).toFixed(1)} MB)`);
