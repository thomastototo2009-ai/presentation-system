// Derives the opening "glass human" from BodyParts3D (DBCLS, CC BY 4.0).
//
//   node tools/build-body.mjs --src <dir with FJxxxx.obj files> --lists <dir with parts lists>
//   (npm run build:body expects ../.bp3d/partof_BP3D_4.0_obj_99 and ../.bp3d next to visual/)
//
// Source: partof_BP3D_4.0_obj_99.zip (BodyParts3D release 4.0, part-of tree, 99% polygon
// reduction) and partof_element_parts.txt / partof_parts_list_e.txt, downloaded from
// https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/ (see assets/body/CREDITS.md).
//
// Output: assets/body/body.json + body.bin. Five layers: skin, systemic arteries, systemic veins,
// heart, skeleton. Each layer is the union of the BodyParts3D element meshes listed for its FMA
// concept, reduced for real-time use by vertex clustering and lightly smoothed (Taubin), with
// smooth normals. Coordinates: millimetres, y up, the body faces +z, feet at y = 0.

import fs from 'node:fs';
import path from 'node:path';
import { createBin } from './lib/geom.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const SRC = path.resolve(opt('src', path.join(ROOT, '../.bp3d/partof_BP3D_4.0_obj_99')));
const LISTS = path.resolve(opt('lists', path.join(ROOT, '../.bp3d')));
const OUT = path.join(ROOT, 'assets/body');
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- FMA concepts -> element files
const elements = new Map();
for (const line of fs.readFileSync(path.join(LISTS, 'partof_element_parts.txt'), 'utf8').split('\n').slice(1)) {
  const [cid, , fid] = line.split('\t');
  if (!cid || !fid) continue;
  if (!elements.has(cid)) elements.set(cid, new Set());
  elements.get(cid).add(fid.trim());
}
const names = new Map();
for (const line of fs.readFileSync(path.join(LISTS, 'partof_parts_list_e.txt'), 'utf8').split('\n').slice(1)) {
  const [cid, , en] = line.split('\t');
  if (cid && en) names.set(cid, en.trim());
}

const LAYERS = [
  { id: 'skin', fma: ['FMA7163'], grid: 5.5, smooth: 6 },
  { id: 'arteries', fma: ['FMA49894'], grid: 1.35, smooth: 2 },
  { id: 'veins', fma: ['FMA45626'], grid: 1.6, smooth: 2 },
  { id: 'heart', fma: ['FMA7088'], grid: 2.2, smooth: 2 },
  { id: 'skeleton', fma: ['FMA23881'], grid: 4.5, smooth: 2 },
];
const ANCHORS = {
  radialArteryL: 'FMA22734', radialArteryR: 'FMA22733', heart: 'FMA7088', aortaArch: 'FMA3768',
  femoralArteryL: 'FMA70250', commonCarotidL: 'FMA4058',
};

// ---------------------------------------------------------------- OBJ
function readObj(file) {
  const text = fs.readFileSync(file, 'utf8');
  const pos = [], idx = [];
  for (const line of text.split('\n')) {
    if (line.startsWith('v ')) {
      const [, x, y, z] = line.trim().split(/\s+/).map(Number);
      // BodyParts3D: z up, body faces -y  ->  y up, body faces +z (a rotation: winding kept)
      pos.push(x, z, -y);
    } else if (line.startsWith('f ')) {
      const f = line.trim().split(/\s+/).slice(1).map((t) => parseInt(t, 10) - 1);
      for (let k = 1; k + 1 < f.length; k++) idx.push(f[0], f[k], f[k + 1]);
    }
  }
  return { pos, idx };
}
const meshCache = new Map();
function elementMesh(fid) {
  if (!meshCache.has(fid)) meshCache.set(fid, readObj(path.join(SRC, fid + '.obj')));
  return meshCache.get(fid);
}
function union(fids) {
  const pos = [], idx = [];
  for (const fid of fids) {
    const m = elementMesh(fid);
    const base = pos.length / 3;
    for (const v of m.pos) pos.push(v);
    for (const i of m.idx) idx.push(i + base);
  }
  return { pos, idx };
}

// ---------------------------------------------------------------- reduction
/** vertex clustering: one representative (mean) per grid cell; degenerate triangles dropped */
function cluster(m, grid) {
  const key = new Map();
  const sum = [];
  const remap = new Int32Array(m.pos.length / 3);
  for (let v = 0; v < remap.length; v++) {
    const x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2];
    const k = `${Math.floor(x / grid)},${Math.floor(y / grid)},${Math.floor(z / grid)}`;
    let id = key.get(k);
    if (id === undefined) { id = sum.length; key.set(k, id); sum.push([0, 0, 0, 0]); }
    const s = sum[id]; s[0] += x; s[1] += y; s[2] += z; s[3]++;
    remap[v] = id;
  }
  const pos = new Float32Array(sum.length * 3);
  sum.forEach((s, i) => { pos[3 * i] = s[0] / s[3]; pos[3 * i + 1] = s[1] / s[3]; pos[3 * i + 2] = s[2] / s[3]; });
  const seen = new Set();
  const idx = [];
  for (let t = 0; t < m.idx.length; t += 3) {
    const a = remap[m.idx[t]], b = remap[m.idx[t + 1]], c = remap[m.idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const s = [a, b, c].sort((p, q) => p - q).join(',');
    if (seen.has(s)) continue;
    seen.add(s);
    idx.push(a, b, c);
  }
  return { pos, idx: new Uint32Array(idx) };
}

/** Taubin smoothing (shrink-free): lambda/mu Laplacian passes over the 1-ring */
function taubin(m, iterations) {
  const n = m.pos.length / 3;
  const nbr = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < m.idx.length; t += 3) {
    const a = m.idx[t], b = m.idx[t + 1], c = m.idx[t + 2];
    nbr[a].add(b).add(c); nbr[b].add(a).add(c); nbr[c].add(a).add(b);
  }
  const lists = nbr.map((s) => [...s]);
  const step = (f) => {
    const out = new Float32Array(m.pos);
    for (let v = 0; v < n; v++) {
      const L = lists[v];
      if (!L.length) continue;
      let x = 0, y = 0, z = 0;
      for (const u of L) { x += m.pos[3 * u]; y += m.pos[3 * u + 1]; z += m.pos[3 * u + 2]; }
      x /= L.length; y /= L.length; z /= L.length;
      out[3 * v] += f * (x - m.pos[3 * v]); out[3 * v + 1] += f * (y - m.pos[3 * v + 1]); out[3 * v + 2] += f * (z - m.pos[3 * v + 2]);
    }
    m.pos = out;
  };
  for (let i = 0; i < iterations; i++) { step(0.5); step(-0.53); }
  return m;
}

function normals(m) {
  const nrm = new Float32Array(m.pos.length);
  const p = m.pos;
  for (let t = 0; t < m.idx.length; t += 3) {
    const a = m.idx[t] * 3, b = m.idx[t + 1] * 3, c = m.idx[t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; // area-weighted
    for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
  }
  const out = new Int8Array(nrm.length);
  for (let v = 0; v < nrm.length; v += 3) {
    const l = Math.hypot(nrm[v], nrm[v + 1], nrm[v + 2]) || 1;
    out[v] = Math.round((nrm[v] / l) * 127); out[v + 1] = Math.round((nrm[v + 1] / l) * 127); out[v + 2] = Math.round((nrm[v + 2] / l) * 127);
  }
  return out;
}

// ---------------------------------------------------------------- build
// floor and centre come from the skin
const skinRaw = union(elements.get('FMA7163'));
let minY = Infinity, cx = 0, cz = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
for (let v = 0; v < skinRaw.pos.length; v += 3) {
  minY = Math.min(minY, skinRaw.pos[v + 1]);
  minX = Math.min(minX, skinRaw.pos[v]); maxX = Math.max(maxX, skinRaw.pos[v]);
  minZ = Math.min(minZ, skinRaw.pos[v + 2]); maxZ = Math.max(maxZ, skinRaw.pos[v + 2]);
}
cx = (minX + maxX) / 2; cz = (minZ + maxZ) / 2;
const shift = (pos) => { for (let v = 0; v < pos.length; v += 3) { pos[v] -= cx; pos[v + 1] -= minY; pos[v + 2] -= cz; } };

const bin = createBin();
const manifest = {
  source: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
  release: 'BodyParts3D 4.0, part-of tree, 99% polygon reduction (partof_BP3D_4.0_obj_99.zip)',
  units: 'mm, y up, body faces +z, feet at y = 0',
  layers: {}, anchors: {},
};
let total = 0;
for (const layer of LAYERS) {
  const fids = new Set();
  for (const f of layer.fma) for (const e of elements.get(f)) fids.add(e);
  const raw = union([...fids]);
  const rawTris = raw.idx.length / 3;
  shift(raw.pos);
  let m = cluster(raw, layer.grid);
  m = taubin(m, layer.smooth);
  const nrm = normals(m);
  manifest.layers[layer.id] = {
    fma: layer.fma.map((f) => `${f} ${names.get(f)}`),
    elements: fids.size,
    positions: bin.push(m.pos), normals: bin.push(nrm), indices: bin.push(m.idx),
    vertexCount: m.pos.length / 3, triangleCount: m.idx.length / 3, sourceTriangles: rawTris,
  };
  total += m.idx.length / 3;
  console.log(`${layer.id.padEnd(9)} ${fids.size} elements, ${rawTris} -> ${m.idx.length / 3} triangles (grid ${layer.grid} mm)`);
}
for (const [k, fma] of Object.entries(ANCHORS)) {
  const raw = union([...elements.get(fma)]);
  shift(raw.pos);
  const n = raw.pos.length / 3;
  const c = [0, 0, 0];
  for (let v = 0; v < n; v++) for (let d = 0; d < 3; d++) c[d] += raw.pos[3 * v + d] / n;
  // principal direction (vessel axis) by power iteration
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let v = 0; v < n; v++) {
    const d = [raw.pos[3 * v] - c[0], raw.pos[3 * v + 1] - c[1], raw.pos[3 * v + 2] - c[2]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j];
  }
  let ax = [0.3, 1, 0.2];
  for (let it = 0; it < 100; it++) {
    const nx = [0, 1, 2].map((i) => C[i][0] * ax[0] + C[i][1] * ax[1] + C[i][2] * ax[2]);
    const l = Math.hypot(...nx); ax = nx.map((x) => x / l);
  }
  manifest.anchors[k] = { name: names.get(fma), centre: c.map((x) => +x.toFixed(1)), axis: ax.map((x) => +x.toFixed(4)) };
}
manifest.height = +(Math.max(...[...Array(skinRaw.pos.length / 3).keys()].map((v) => skinRaw.pos[3 * v + 1]))).toFixed(1);
manifest.bin = 'body.bin';
const buf = bin.buffer();
fs.writeFileSync(path.join(OUT, 'body.bin'), buf);
fs.writeFileSync(path.join(OUT, 'body.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`total ${total} triangles; wrote body.json + body.bin (${(buf.length / 1e6).toFixed(1)} MB)`);
console.log('anchors', Object.fromEntries(Object.entries(manifest.anchors).map(([k, v]) => [k, v.centre])), 'height', manifest.height);
