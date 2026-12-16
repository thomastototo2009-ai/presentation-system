// Nucleic-acid geometry. Every nucleotide is placed with the per-base-pair template measured on
// PDB 1BNA (tools/build-dna.mjs): helical rise and twist, and the cylindrical position of the
// phosphate, the sugar C1' atom and the base's pairing edge for each strand. The helix can follow
// any curve (nucleosome wraps, a gently bending gene), and single strands (mRNA) reuse strand A.
import * as THREE from 'three';

export const BASE_COLORS = {
  A: new THREE.Color('#2fd27a'), T: new THREE.Color('#ff4d5e'), G: new THREE.Color('#ffbf3a'),
  C: new THREE.Color('#3a9dff'), U: new THREE.Color('#ff6fd8'),
};
export const PURINE = { A: true, G: true, C: false, T: false, U: false };
export const COMPLEMENT = { A: 'T', T: 'A', G: 'C', C: 'G' };

/** Parallel-transport frames at the given arc lengths (Å) along a curve. */
export function framesAlong(curve, arcs, up = new THREE.Vector3(0, 1, 0)) {
  const L = curve.getLength();
  const out = [];
  let N = null;
  for (const s of arcs) {
    const u = Math.min(1, Math.max(0, s / L));
    const c = curve.getPointAt(u);
    const T = curve.getTangentAt(u).normalize();
    if (!N) {
      N = up.clone().sub(T.clone().multiplyScalar(up.dot(T)));
      if (N.lengthSq() < 1e-6) N.set(1, 0, 0).sub(T.clone().multiplyScalar(T.x));
      N.normalize();
    } else {
      N = N.clone().sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    }
    const B = new THREE.Vector3().crossVectors(T, N); // (N, B, T) right-handed
    out.push({ c, T, N, B });
  }
  return out;
}

/** Position of a template atom {r, dth, dz} in a base-pair frame rotated by theta. */
export function atomAt(out, f, theta, t, rScale = 1) {
  const a = theta + t.dth;
  return out.copy(f.c)
    .addScaledVector(f.N, Math.cos(a) * t.r * rScale)
    .addScaledVector(f.B, Math.sin(a) * t.r * rScale)
    .addScaledVector(f.T, t.dz);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _d = new THREE.Vector3();
const _y = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _basis = new THREE.Matrix4();

/**
 * Instanced strand renderer: per nucleotide a backbone bead at P, a link to the next P and a
 * base slab from C1' to the pairing edge. Call set() for each nucleotide, then commit().
 */
export class NucleicMesh {
  constructor(capacity, { backbone = '#aab6dc', backboneRadius = 2.0, baseWidth = 1, env = 0.55 } = {}) {
    this.n = capacity;
    this.radius = backboneRadius;
    this.baseWidth = baseWidth;
    const bbMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.48, clearcoat: 0.3, clearcoatRoughness: 0.35,
      envMapIntensity: env * 0.6, transparent: true });
    const baseMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25,
      envMapIntensity: env * 0.8, transparent: true });
    this.materials = [bbMat, baseMat];
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), bbMat, capacity);
    this.links = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), bbMat, capacity);
    this.bases = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.5, 1, 4, 12), baseMat, capacity);
    this.group = new THREE.Group();
    for (const m of [this.beads, this.links, this.bases]) { m.frustumCulled = false; this.group.add(m); }
    this.P = Array.from({ length: capacity }, () => new THREE.Vector3());
    this.vis = new Float32Array(capacity);
    this.bbColor = new THREE.Color(backbone);
    const c = new THREE.Color();
    for (let i = 0; i < capacity; i++) {
      this.beads.setColorAt(i, c.copy(this.bbColor));
      this.links.setColorAt(i, c);
      this.bases.setColorAt(i, c);
    }
  }

  /** k: nucleotide; P, C1, E: phosphate, sugar, base edge; up: helix axis (slab normal); s: 0..1 size */
  set(k, P, C1, E, up, color, s = 1, purine = true, bbTint = null) {
    this.P[k].copy(P);
    this.vis[k] = s;
    const r = this.radius * s;
    _m.compose(P, _q.identity(), _s.setScalar(Math.max(r, 1e-4)));
    this.beads.setMatrixAt(k, _m);
    // base slab: long axis C1' -> edge, flat face across the helix axis
    _d.subVectors(E, C1);
    const len = Math.max(0.1, _d.length());
    _y.copy(_d).divideScalar(len);
    _z.copy(up).addScaledVector(_y, -up.dot(_y)).normalize();
    _x.crossVectors(_y, _z);
    _basis.makeBasis(_x, _y, _z);
    _q.setFromRotationMatrix(_basis);
    const w = (purine ? 4.6 : 3.9) * this.baseWidth * s;
    _m.compose(_s.addVectors(C1, E).multiplyScalar(0.5), _q, new THREE.Vector3(w, (len / 2) * Math.max(s, 1e-3), 1.9 * s));
    this.bases.setMatrixAt(k, _m);
    if (color) this.bases.setColorAt(k, color);
    if (bbTint) this.beads.setColorAt(k, bbTint), this.links.setColorAt(k, bbTint);
  }

  hide(k) {
    this.vis[k] = 0;
    _m.makeScale(1e-5, 1e-5, 1e-5);
    this.beads.setMatrixAt(k, _m); this.links.setMatrixAt(k, _m); this.bases.setMatrixAt(k, _m);
  }

  /** links between consecutive visible nucleotides (break where linkBreak[k] is set) */
  commit(count = this.n, linkBreak = null) {
    for (let k = 0; k < count; k++) {
      if (k + 1 >= count || !this.vis[k] || !this.vis[k + 1] || (linkBreak && linkBreak[k])) {
        _m.makeScale(1e-5, 1e-5, 1e-5); this.links.setMatrixAt(k, _m); continue;
      }
      const a = this.P[k], b = this.P[k + 1];
      _d.subVectors(b, a);
      const len = _d.length();
      _q.setFromUnitVectors(_y.set(0, 1, 0), _d.divideScalar(len || 1));
      const r = this.radius * Math.min(this.vis[k], this.vis[k + 1]);
      _m.compose(_s.addVectors(a, b).multiplyScalar(0.5), _q, new THREE.Vector3(r, len, r));
      this.links.setMatrixAt(k, _m);
    }
    for (let k = count; k < this.n; k++) this.hide(k);
    for (const m of [this.beads, this.links, this.bases]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  setOpacity(o) {
    for (const m of this.materials) { m.opacity = o; m.depthWrite = o > 0.98; }
    this.group.visible = o > 0.002;
  }
}

/** Template accessors for a strand ('a' = 5'->3' along the axis, 'b' = its partner). */
export function strandAtoms(tpl, strand, base) {
  const kind = PURINE[base] ? 'pur' : 'pyr';
  return { P: tpl[`${strand}:bb:P`], C1: tpl[`${strand}:bb:C1'`], edge: tpl[`${strand}:${kind}:edge`] };
}
