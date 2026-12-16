// Derives render-ready haemoglobin data from the PDB 2DN1 biological assembly.
//
//   npm run build:hb        (from visual/)
//
// Input : assets/hemoglobin/source/2DN1-assembly1.cif  (wwPDB, CC0 1.0)
// Output: assets/hemoglobin/hb-2dn1.json  (manifest: chains, sequence, helices, haem, O2)
//         assets/hemoglobin/hb-2dn1.bin   (surface meshes, little-endian typed arrays)
//
// Nothing here is invented: every coordinate comes from the deposited structure. The
// surfaces are a smooth Gaussian ("blobby") envelope of each chain's heavy atoms,
// extracted with marching cubes; ambient occlusion is baked from local atom burial.

import fs from 'node:fs';
import path from 'node:path';
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'assets/hemoglobin/source/2DN1-assembly1.cif');
const OUT_DIR = path.join(ROOT, 'assets/hemoglobin');

// ---------------------------------------------------------------- mmCIF parsing
function tokenize(line) {
  const out = [];
  const re = /'([^']*)'|"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

function readLoop(text, prefix) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(prefix + '.'));
  if (start < 0) return null;
  const cols = [];
  let i = start;
  while (lines[i].startsWith(prefix + '.')) cols.push(lines[i++].trim().slice(prefix.length + 1));
  const rows = [];
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('#') || l.startsWith('_') || l.startsWith('loop_')) break;
    if (!l.trim()) continue;
    const t = tokenize(l);
    const row = {};
    cols.forEach((c, k) => (row[c] = t[k]));
    rows.push(row);
  }
  return rows;
}

const cif = fs.readFileSync(SRC, 'utf8');
const atomRows = readLoop(cif, '_atom_site');
const helixRows = readLoop(cif, '_struct_conf') ?? [];

const THREE_TO_ONE = {
  ALA: 'A', ARG: 'R', ASN: 'N', ASP: 'D', CYS: 'C', GLN: 'Q', GLU: 'E', GLY: 'G', HIS: 'H', ILE: 'I',
  LEU: 'L', LYS: 'K', MET: 'M', PHE: 'F', PRO: 'P', SER: 'S', THR: 'T', TRP: 'W', TYR: 'Y', VAL: 'V',
};
const VDW = { C: 1.7, N: 1.55, O: 1.52, S: 1.8, FE: 1.94 };
const COV = { C: 0.76, N: 0.71, O: 0.66, S: 1.05, FE: 1.32 };

// Chain roles in the assembly: label_asym A = alpha, B = beta; "-2" = symmetry copy.
const CHAIN_ROLE = { A: 'alpha1', B: 'beta1', 'A-2': 'alpha2', 'B-2': 'beta2' };

const atoms = [];
for (const r of atomRows) {
  if (r.label_alt_id !== '.' && r.label_alt_id !== 'A') continue; // first conformer only
  if (r.type_symbol === 'H') continue;
  atoms.push({
    group: r.group_PDB,
    el: r.type_symbol.toUpperCase(),
    name: r.label_atom_id,
    comp: r.label_comp_id,
    asym: r.label_asym_id,
    authAsym: r.auth_asym_id,
    seq: r.label_seq_id === '.' ? null : Number(r.label_seq_id),
    authSeq: Number(r.auth_seq_id),
    x: +r.Cartn_x, y: +r.Cartn_y, z: +r.Cartn_z,
  });
}

const copySuffix = (asym) => (asym.endsWith('-2') ? '-2' : '');
const protein = atoms.filter((a) => a.group === 'ATOM' && CHAIN_ROLE[a.asym]);
const haemAtoms = atoms.filter((a) => a.comp === 'HEM');
const oxyAtoms = atoms.filter((a) => a.comp === 'OXY');

// Centre everything on the protein centroid.
const c = [0, 0, 0];
for (const a of protein) { c[0] += a.x; c[1] += a.y; c[2] += a.z; }
c[0] /= protein.length; c[1] /= protein.length; c[2] /= protein.length;
for (const a of atoms) { a.x -= c[0]; a.y -= c[1]; a.z -= c[2]; }

// ---------------------------------------------------------------- spatial hash
function buildHash(list, cell) {
  const map = new Map();
  const key = (i, j, k) => `${i},${j},${k}`;
  for (const a of list) {
    const k = key(Math.floor(a.x / cell), Math.floor(a.y / cell), Math.floor(a.z / cell));
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(a);
  }
  return {
    near(x, y, z, r) {
      const out = [];
      const i0 = Math.floor((x - r) / cell), i1 = Math.floor((x + r) / cell);
      const j0 = Math.floor((y - r) / cell), j1 = Math.floor((y + r) / cell);
      const k0 = Math.floor((z - r) / cell), k1 = Math.floor((z + r) / cell);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
        const b = map.get(key(i, j, k));
        if (b) out.push(...b);
      }
      return out;
    },
  };
}

// ---------------------------------------------------------------- blobby surface
// f(p) = sum_i exp(-B (|p - a_i|^2 / R_i^2 - 1)); surface at f = 1.
function surface(list, { grid, blob, radScale, burialHash }) {
  const pad = 6;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of list) {
    min[0] = Math.min(min[0], a.x); min[1] = Math.min(min[1], a.y); min[2] = Math.min(min[2], a.z);
    max[0] = Math.max(max[0], a.x); max[1] = Math.max(max[1], a.y); max[2] = Math.max(max[2], a.z);
  }
  for (let d = 0; d < 3; d++) { min[d] -= pad; max[d] += pad; }
  const n = [0, 1, 2].map((d) => Math.ceil((max[d] - min[d]) / grid) + 1);
  const [nx, ny, nz] = n;
  const field = new Float32Array(nx * ny * nz);
  const idx = (i, j, k) => i + nx * (j + ny * k);

  for (const a of list) {
    const R = (VDW[a.el] ?? 1.7) * radScale;
    const cutoff = R * Math.sqrt(1 + 9 / blob); // contribution < e^-9 beyond this
    const i0 = Math.max(0, Math.floor((a.x - cutoff - min[0]) / grid));
    const i1 = Math.min(nx - 1, Math.ceil((a.x + cutoff - min[0]) / grid));
    const j0 = Math.max(0, Math.floor((a.y - cutoff - min[1]) / grid));
    const j1 = Math.min(ny - 1, Math.ceil((a.y + cutoff - min[1]) / grid));
    const k0 = Math.max(0, Math.floor((a.z - cutoff - min[2]) / grid));
    const k1 = Math.min(nz - 1, Math.ceil((a.z + cutoff - min[2]) / grid));
    const invR2 = 1 / (R * R);
    for (let k = k0; k <= k1; k++) {
      const dz = min[2] + k * grid - a.z;
      for (let j = j0; j <= j1; j++) {
        const dy = min[1] + j * grid - a.y;
        for (let i = i0; i <= i1; i++) {
          const dx = min[0] + i * grid - a.x;
          const d2 = (dx * dx + dy * dy + dz * dz) * invR2;
          field[idx(i, j, k)] += Math.exp(-blob * (d2 - 1));
        }
      }
    }
  }

  const sample = (i, j, k) => field[idx(Math.min(nx - 1, Math.max(0, i)), Math.min(ny - 1, Math.max(0, j)), Math.min(nz - 1, Math.max(0, k)))];
  const grad = (i, j, k) => [
    sample(i + 1, j, k) - sample(i - 1, j, k),
    sample(i, j + 1, k) - sample(i, j - 1, k),
    sample(i, j, k + 1) - sample(i, j, k - 1),
  ];

  const positions = [], normals = [], indices = [];
  const edgeCache = new Map();
  const ISO = 1;
  // corner offsets in three.js MarchingCubes order
  const CO = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
  const EDGE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

  function vertexOnEdge(ci, cj, ck, e) {
    const [a, b] = EDGE[e];
    const pa = [ci + CO[a][0], cj + CO[a][1], ck + CO[a][2]];
    const pb = [ci + CO[b][0], cj + CO[b][1], ck + CO[b][2]];
    const ka = idx(...pa), kb = idx(...pb);
    const key = ka < kb ? ka * 8388608 + kb : kb * 8388608 + ka;
    const hit = edgeCache.get(key);
    if (hit !== undefined) return hit;
    const va = field[ka], vb = field[kb];
    const t = (ISO - va) / (vb - va);
    const p = [0, 1, 2].map((d) => min[d] + grid * (pa[d] + t * (pb[d] - pa[d])));
    const ga = grad(...pa), gb = grad(...pb);
    const g = [0, 1, 2].map((d) => -(ga[d] + t * (gb[d] - ga[d])));
    const gl = Math.hypot(...g) || 1;
    const id = positions.length / 3;
    positions.push(...p);
    normals.push(g[0] / gl, g[1] / gl, g[2] / gl);
    edgeCache.set(key, id);
    return id;
  }

  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let cube = 0;
    for (let q = 0; q < 8; q++) if (field[idx(i + CO[q][0], j + CO[q][1], k + CO[q][2])] < ISO) cube |= 1 << q;
    if (edgeTable[cube] === 0) continue;
    const base = cube << 4;
    for (let t = 0; triTable[base + t] !== -1; t += 3) {
      const v0 = vertexOnEdge(i, j, k, triTable[base + t]);
      const v1 = vertexOnEdge(i, j, k, triTable[base + t + 1]);
      const v2 = vertexOnEdge(i, j, k, triTable[base + t + 2]);
      if (v0 === v1 || v1 === v2 || v0 === v2) continue;
      indices.push(v0, v1, v2); // counter-clockwise seen from outside (verified against the outward normals)
    }
  }

  // Baked AO: fraction of the hemisphere above each vertex that is blocked by atoms.
  const ao = new Uint8Array(positions.length / 3);
  if (burialHash) {
    const dirs = fibonacciSphere(48);
    for (let v = 0; v < ao.length; v++) {
      const p = [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]];
      const nrm = [normals[3 * v], normals[3 * v + 1], normals[3 * v + 2]];
      const nearby = burialHash.near(p[0], p[1], p[2], 14);
      let open = 0, total = 0;
      for (const d of dirs) {
        const cos = d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2];
        if (cos <= 0) continue;
        total += cos;
        let blocked = false;
        for (const a of nearby) {
          const ax = a.x - p[0], ay = a.y - p[1], az = a.z - p[2];
          const along = ax * d[0] + ay * d[1] + az * d[2];
          if (along < 2.2 || along > 14) continue;
          const perp2 = ax * ax + ay * ay + az * az - along * along;
          if (perp2 < 2.6) { blocked = true; break; }
        }
        if (!blocked) open += cos;
      }
      ao[v] = Math.round(255 * (total ? open / total : 1));
    }
  } else ao.fill(255);

  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices), ao };
}

function fibonacciSphere(n) {
  const out = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    out.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]);
  }
  return out;
}

// ---------------------------------------------------------------- assemble
const binParts = [];
let binOffset = 0;
function pushArray(arr) {
  const pad = (4 - (binOffset % 4)) % 4;
  if (pad) { binParts.push(Buffer.alloc(pad)); binOffset += pad; }
  const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const ref = { offset: binOffset, length: arr.length, type: arr.constructor.name };
  binParts.push(buf);
  binOffset += buf.byteLength;
  return ref;
}

const allHeavy = [...protein, ...haemAtoms];
const burialHash = buildHash(allHeavy, 4);
const chains = [];
for (const asym of ['A', 'A-2', 'B', 'B-2']) {
  const list = protein.filter((a) => a.asym === asym);
  const t0 = Date.now();
  const surf = surface(list, { grid: 0.75, blob: 0.95, radScale: 1.12, burialHash });
  const residues = [];
  for (const a of list) if (a.name === 'CA') residues.push({ seq: a.seq, aa: THREE_TO_ONE[a.comp] ?? 'X', comp: a.comp, ca: [+a.x.toFixed(3), +a.y.toFixed(3), +a.z.toFixed(3)] });
  const helices = helixRows
    .filter((h) => h.beg_label_asym_id === asym.replace('-2', '') && h.pdbx_PDB_helix_class === '1')
    .map((h) => [Number(h.beg_label_seq_id), Number(h.end_label_seq_id)]);
  chains.push({
    id: asym,
    role: CHAIN_ROLE[asym],
    type: asym.startsWith('A') ? 'alpha' : 'beta',
    atomCount: list.length,
    residues,
    helices,
    surface: {
      vertexCount: surf.positions.length / 3,
      triangleCount: surf.indices.length / 3,
      positions: pushArray(surf.positions),
      normals: pushArray(surf.normals),
      ao: pushArray(surf.ao),
      indices: pushArray(surf.indices),
    },
  });
  console.log(`chain ${asym} (${CHAIN_ROLE[asym]}): ${list.length} atoms, ${residues.length} residues, ${surf.indices.length / 3} tris, ${Date.now() - t0} ms`);
}

// Whole-tetramer surface for the solid "Haemoglobin" view. Built from ALL chains at once so
// neighbouring chains never interpenetrate (separate per-chain envelopes overlap at the
// interfaces and show as thin slivers at 4K). Each vertex stores how much each chain
// contributes to the density there (sharpened), so the renderer can colour by chain.
var whole;
{
  const ORDER = ['A', 'A-2', 'B', 'B-2'];
  const blob = 0.95, radScale = 1.12;
  const surf = surface(protein, { grid: 0.75, blob, radScale, burialHash });
  const hash = buildHash(protein, 4);
  const n = surf.positions.length / 3;
  const weights = new Uint8Array(n * 4);
  for (let v = 0; v < n; v++) {
    const x = surf.positions[3 * v], y = surf.positions[3 * v + 1], z = surf.positions[3 * v + 2];
    const f = [0, 0, 0, 0];
    for (const a of hash.near(x, y, z, 7)) {
      const R = (VDW[a.el] ?? 1.7) * radScale;
      const d2 = ((a.x - x) ** 2 + (a.y - y) ** 2 + (a.z - z) ** 2) / (R * R);
      f[ORDER.indexOf(a.asym)] += Math.exp(-blob * (d2 - 1));
    }
    const sharp = f.map((q) => q ** 4);
    const sum = sharp.reduce((p, q) => p + q, 0) || 1;
    for (let k = 0; k < 4; k++) weights[4 * v + k] = Math.round((255 * sharp[k]) / sum);
  }
  whole = {
    chainOrder: ORDER,
    vertexCount: n,
    triangleCount: surf.indices.length / 3,
    positions: pushArray(surf.positions),
    normals: pushArray(surf.normals),
    ao: pushArray(surf.ao),
    chainWeights: pushArray(weights),
    indices: pushArray(surf.indices),
  };
  console.log(`whole surface: ${whole.triangleCount} tris`);
}

// Coarse whole-tetramer envelope used for the crowded red-cell interior (instanced).
{
  const surf = surface(protein, { grid: 1.9, blob: 0.55, radScale: 1.5, burialHash: null });
  var crowd = {
    vertexCount: surf.positions.length / 3,
    triangleCount: surf.indices.length / 3,
    positions: pushArray(surf.positions),
    normals: pushArray(surf.normals),
    indices: pushArray(surf.indices),
  };
  console.log(`crowd envelope: ${crowd.triangleCount} tris`);
}

// Haem groups: atoms + covalent bonds, assigned to the chain they sit in.
const haems = [];
const haemKeys = [...new Set(haemAtoms.map((a) => a.asym))];
for (const k of haemKeys) {
  const list = haemAtoms.filter((a) => a.asym === k);
  // owner = the chain whose proximal histidine binds this iron (closest protein atom)
  const feAtom = list.find((a) => a.el === 'FE');
  let owner = null, ownerD = Infinity;
  for (const a of protein) {
    const d = Math.hypot(a.x - feAtom.x, a.y - feAtom.y, a.z - feAtom.z);
    if (d < ownerD) { ownerD = d; owner = a.asym; }
  }
  const bonds = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (d < (COV[a.el] ?? 0.76) + (COV[b.el] ?? 0.76) + 0.35) bonds.push([i, j]);
  }
  const fe = list.find((a) => a.el === 'FE');
  const o2 = oxyAtoms.filter((a) => Math.hypot(a.x - feAtom.x, a.y - feAtom.y, a.z - feAtom.z) < 3.2);
  haems.push({
    chain: owner,
    atoms: list.map((a) => ({ el: a.el, name: a.name, p: [+a.x.toFixed(3), +a.y.toFixed(3), +a.z.toFixed(3)] })),
    bonds,
    fe: [fe.x, fe.y, fe.z].map((v) => +v.toFixed(3)),
    proximalDistance: +ownerD.toFixed(2),
    o2: o2.map((a) => [a.x, a.y, a.z].map((v) => +v.toFixed(3))),
  });
}

// Overall extent (for an honest size caption).
let maxD = 0;
for (let i = 0; i < protein.length; i += 3) for (let j = i + 1; j < protein.length; j += 3) {
  const a = protein[i], b = protein[j];
  maxD = Math.max(maxD, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
}

// Full deposited sequences (entity_poly, canonical one-letter). Residues missing from the
// model (e.g. Val1, not resolved in the crystal) are present here.
const entitySeq = {};
{
  const re = /\n(\d) "polypeptide\(L\)" no no \n;([A-Z\n]+)\n;\n;([A-Z\n]+)\n;\n(\S+)/g;
  let m;
  while ((m = re.exec(cif))) entitySeq[m[4].split(',')[0]] = m[3].replace(/\n/g, '');
}
for (const ch of chains) {
  ch.fullSequence = entitySeq[ch.id.replace('-2', '')];
  if (!ch.fullSequence) throw new Error('no entity sequence for ' + ch.id);
  ch.unmodelledResidues = [];
  const have = new Set(ch.residues.map((r) => r.seq));
  for (let s = 1; s <= ch.fullSequence.length; s++) if (!have.has(s)) ch.unmodelledResidues.push(s);
  for (const r of ch.residues) if (ch.fullSequence[r.seq - 1] !== r.aa) throw new Error(`sequence mismatch ${ch.id} ${r.seq}`);
}

const manifest = {
  source: {
    pdbId: '2DN1',
    file: 'source/2DN1-assembly1.cif',
    title: '1.25A resolution crystal structure of human hemoglobin in the oxy form',
    assembly: 'biological assembly 1 (tetramer, operators 1,2)',
    licence: 'CC0 1.0 (wwPDB usage policy)',
    citation: 'Park S.-Y., Yokoyama T., Shibayama N., Shiro Y., Tame J.R. (2006) J. Mol. Biol. 360:690-701, doi:10.1016/j.jmb.2006.05.036',
  },
  units: 'angstrom',
  centroidRemoved: c.map((v) => +v.toFixed(3)),
  maxAtomSpanAngstrom: +maxD.toFixed(1),
  bin: 'hb-2dn1.bin',
  chains,
  crowd,
  whole,
  haems,
};
fs.writeFileSync(path.join(OUT_DIR, 'hb-2dn1.json'), JSON.stringify(manifest));
fs.writeFileSync(path.join(OUT_DIR, 'hb-2dn1.bin'), Buffer.concat(binParts));
console.log(`haems: ${haems.length} (O2 per haem: ${haems.map((h) => h.o2.length).join(',')}), span ${maxD.toFixed(1)} A`);
console.log('sequences:');
for (const ch of chains) console.log(`  ${ch.role}: first seq ${ch.residues[0].seq}, ${ch.residues.length} res, helices ${ch.helices.length}: ${ch.residues.map((r) => r.aa).join('')}`);
