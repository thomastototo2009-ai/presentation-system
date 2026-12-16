// Shared helpers for the asset build scripts (Node only, never shipped to the browser).
// Copied from build-hemoglobin.mjs (left untouched so its output stays byte-identical).
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

export const VDW = { C: 1.7, N: 1.55, O: 1.52, S: 1.8, P: 1.8, FE: 1.94 };

// ---------------------------------------------------------------- mmCIF parsing
export function tokenize(line) {
  const out = [];
  const re = /'([^']*)'|"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

export function readLoop(text, prefix) {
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


// ---------------------------------------------------------------- spatial hash
export function buildHash(list, cell) {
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
// f(p) = sum_i exp(-B (|p - a_i|^2 / R_i^2 - 1)); surface at f = 1. Atoms: {x, y, z, el | r}.
export function surface(list, { grid, blob, radScale, burialHash, pad = 6, aoReach = 14 }) {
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
    const R = (a.r ?? VDW[a.el] ?? 1.7) * radScale;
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
      const nearby = burialHash.near(p[0], p[1], p[2], aoReach);
      let open = 0, total = 0;
      for (const d of dirs) {
        const cos = d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2];
        if (cos <= 0) continue;
        total += cos;
        let blocked = false;
        for (const a of nearby) {
          const ax = a.x - p[0], ay = a.y - p[1], az = a.z - p[2];
          const along = ax * d[0] + ay * d[1] + az * d[2];
          const rr = a.r ? a.r * 0.9 : 1.61; // atom-sized blockers by default (1.61^2 = 2.6)
          if (along < Math.max(2.2, rr) || along > aoReach) continue;
          const perp2 = ax * ax + ay * ay + az * az - along * along;
          if (perp2 < rr * rr) { blocked = true; break; }
        }
        if (!blocked) open += cos;
      }
      ao[v] = Math.round(255 * (total ? open / total : 1));
    }
  } else ao.fill(255);

  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices), ao };
}

export function fibonacciSphere(n) {
  const out = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    out.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]);
  }
  return out;
}

// ---------------------------------------------------------------- binary packing
export function createBin() {
  const parts = [];
  let offset = 0;
  return {
    push(arr) {
      const pad = (4 - (offset % 4)) % 4;
      if (pad) { parts.push(Buffer.alloc(pad)); offset += pad; }
      const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
      const ref = { offset, length: arr.length, type: arr.constructor.name };
      parts.push(buf);
      offset += buf.byteLength;
      return ref;
    },
    buffer: () => Buffer.concat(parts),
  };
}
