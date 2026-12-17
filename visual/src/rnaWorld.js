// RNA world, units = ångström. Local scene positions:
//   1  DNA and RNA: a double helix beside a single strand of the same message (T in DNA, U in RNA)
//   2  Deoxyribose and ribose: the sugars, enlarged; ribose carries an -OH on carbon 2'
//   3  Three kinds of RNA: mRNA (the message), tRNA (brings amino acids), rRNA (with proteins,
//      the ribosome)
//   4  Pre-mRNA: the beta-globin transcript as made, three exons and two introns at their real
//      lengths (NCBI RefSeqGene NG_059281.1: exons 142, 223 and 263 nt; introns 130 and 850 nt)
//   5  5' cap and poly(A) tail added
//   6  Splicing: snRNPs assemble into a spliceosome at each intron; the intron leaves as a lariat
//      and the exons are joined
//   7  Mature mRNA: cap, exon 1-2-3, tail (628 nt + tail), ready to leave the nucleus
//   8  Alternative splicing: a general four-exon example, two mRNAs from one pre-mRNA
//   9  Prokaryotes: no nucleus, no processing; ribosomes start on the mRNA while it is being made
// The pre-mRNA is drawn as a chain of beads (one bead = 4 nucleotides), so each piece can move
// on its own during splicing. Molecular machines are the stylised shapes of assets/machines.
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade, surfaceGeometry } from './hemoglobin.js';
import { NucleicMesh, BASE_COLORS, PURINE, COMPLEMENT, framesAlong, atomAt, strandAtoms } from './dna.js';
import { range, smooth, smoother, lerp, mulberry32, window4, clamp01 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';
import { NANO_COLORS } from './nanoWorld.js';
import { dotTexture } from './griffithWorld.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const NT_PER_BEAD = 4;
const SEG = [ // beta-globin pre-mRNA (NG_059281.1)
  { name: 'e1', nt: 142, exon: true, color: '#3fd8c2' },
  { name: 'i1', nt: 130, exon: false, color: '#8a8ea6' },
  { name: 'e2', nt: 223, exon: true, color: '#5aa2ff' },
  { name: 'i2', nt: 850, exon: false, color: '#8a8ea6' },
  { name: 'e3', nt: 263, exon: true, color: '#a07bff' },
];

// enlarged ball-and-stick sugars (furanose ring, Å before the display scale)
function sugarModel(ribose) {
  const g = new THREE.Group();
  const R = 1.27;
  const ang = { "O4'": 90, "C1'": 18, "C2'": -54, "C3'": -126, "C4'": 162 };
  const P = {};
  for (const [k, a] of Object.entries(ang)) P[k] = v(Math.cos((a * Math.PI) / 180) * R, Math.sin((a * Math.PI) / 180) * R, (k === "C2'" ? 0.35 : k === "C3'" ? -0.2 : 0));
  const out = (k, len, dz) => P[k].clone().add(P[k].clone().setZ(0).normalize().multiplyScalar(len)).add(v(0, 0, dz));
  P["C5'"] = out("C4'", 1.1, 1.0); P["O5'"] = P["C5'"].clone().add(v(-0.6, 0.9, 0.6));
  P["O3'"] = out("C3'", 1.0, -0.9); P["H3'"] = P["O3'"].clone().add(v(-0.6, -0.5, -0.3));
  P['N'] = out("C1'", 1.2, 0.6);
  P['X2'] = out("C2'", 1.0, -0.9); // O2' (ribose) or H2'' (deoxyribose)
  if (ribose) P['HX'] = P['X2'].clone().add(v(0.6, -0.55, -0.35));
  P["H2'"] = out("C2'", 0.85, 0.85);
  const COL = { C: '#9aa3b5', O: '#ff4b4b', N: '#5c8cff', H: '#f4f4f4' };
  const RAD = { C: 0.36, O: 0.36, N: 0.36, H: 0.22 };
  const atoms = [
    ["O4'", 'O'], ["C1'", 'C'], ["C2'", 'C'], ["C3'", 'C'], ["C4'", 'C'], ["C5'", 'C'], ["O5'", 'O'], ["O3'", 'O'], ["H3'", 'H'], ['N', 'N'], ["H2'", 'H'],
    ['X2', ribose ? 'O' : 'H'], ...(ribose ? [['HX', 'H']] : []),
  ];
  const bonds = [["O4'", "C1'"], ["C1'", "C2'"], ["C2'", "C3'"], ["C3'", "C4'"], ["C4'", "O4'"], ["C4'", "C5'"], ["C5'", "O5'"], ["C3'", "O3'"], ["O3'", "H3'"],
    ["C1'", 'N'], ["C2'", 'X2'], ["C2'", "H2'"], ...(ribose ? [['X2', 'HX']] : [])];
  const sph = new THREE.SphereGeometry(1, 28, 20), cyl = new THREE.CylinderGeometry(0.11, 0.11, 1, 14);
  const mats = {};
  const mat = (c, glow = 0) => mats[c + glow] ??= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2,
    envMapIntensity: 0.7, emissive: c, emissiveIntensity: glow, transparent: true });
  const glowKeys = ribose ? ['X2', 'HX'] : ['X2'];
  for (const [k, el] of atoms) {
    const m = new THREE.Mesh(sph, mat(COL[el], glowKeys.includes(k) ? 0.55 : 0.04));
    m.position.copy(P[k]); m.scale.setScalar(RAD[el] * (glowKeys.includes(k) ? 1.12 : 1));
    g.add(m);
  }
  const bondMat = mat('#c9ced9', 0.02);
  for (const [a, b] of bonds) {
    const d = P[b].clone().sub(P[a]);
    const m = new THREE.Mesh(cyl, bondMat);
    m.position.copy(P[a]).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(v(0, 1, 0), d.clone().normalize());
    m.scale.set(1, d.length(), 1);
    g.add(m);
  }
  g.userData = { P, mats: Object.values(mats) };
  return g;
}

export function createRnaWorld({ nano, envTex, aspect }) {
  const { dna, machines, view } = nano;
  const M = machines.machines;
  const tpl = dna.template;
  const RISE = dna.helix.riseA, TWIST = (dna.helix.twistDeg * Math.PI) / 180;
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 2, 60000);
  const rand = mulberry32(21);
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();

  // ============================================================ 1-2  DNA beside RNA, the sugars
  const DNA_SEQ = 'ATGGTGCACCTGACTCCTGAGGAG'; // the beta-globin coding start (as in the gene)
  const RNA_SEQ = DNA_SEQ.replace(/T/g, 'U');
  const N = DNA_SEQ.length;
  const DNA_X = -70, RNA_X = 70;
  const helixLen = N * RISE;
  const dnaCurve = new THREE.LineCurve3(v(DNA_X, -helixLen / 2, 0), v(DNA_X, helixLen / 2, 0));
  const dF = framesAlong(dnaCurve, Array.from({ length: N }, (_, i) => i * RISE + RISE / 2), v(0, 0, 1));
  const dA = new NucleicMesh(N, { backbone: '#aeb9e0' }), dB = new NucleicMesh(N, { backbone: '#9aa8d6' });
  for (let i = 0; i < N; i++) {
    const b = DNA_SEQ[i], c = COMPLEMENT[b], th = i * TWIST;
    let s = strandAtoms(tpl, 'a', b);
    dA.set(i, atomAt(new THREE.Vector3(), dF[i], th, s.P), atomAt(new THREE.Vector3(), dF[i], th, s.C1), atomAt(new THREE.Vector3(), dF[i], th, s.edge), dF[i].T, BASE_COLORS[b], 1, PURINE[b]);
    s = strandAtoms(tpl, 'b', c);
    dB.set(i, atomAt(new THREE.Vector3(), dF[i], th, s.P), atomAt(new THREE.Vector3(), dF[i], th, s.C1), atomAt(new THREE.Vector3(), dF[i], th, s.edge), dF[i].T, BASE_COLORS[c], 1, PURINE[c]);
  }
  dA.commit(); dB.commit();
  // the RNA: one strand, its axis gently wandering (no partner holds it straight)
  const rnaCurve = new THREE.CatmullRomCurve3([v(RNA_X - 6, -helixLen / 2 - 4, 4), v(RNA_X + 10, -helixLen / 4, -8), v(RNA_X - 8, 0, 6),
    v(RNA_X + 8, helixLen / 4, -4), v(RNA_X - 2, helixLen / 2 + 4, 2)]);
  const rLen = rnaCurve.getLength();
  const rF = framesAlong(rnaCurve, Array.from({ length: N }, (_, i) => ((i + 0.5) / N) * rLen), v(0, 0, 1));
  const rS = new NucleicMesh(N, { backbone: '#ffb3dc' });
  for (let i = 0; i < N; i++) {
    const b = RNA_SEQ[i], th = i * TWIST * 0.9;
    const s = strandAtoms(tpl, 'a', b);
    rS.set(i, atomAt(new THREE.Vector3(), rF[i], th, s.P, 0.85), atomAt(new THREE.Vector3(), rF[i], th, s.C1, 0.85), atomAt(new THREE.Vector3(), rF[i], th, s.edge, 0.85), rF[i].T, BASE_COLORS[b], 1, PURINE[b]);
  }
  rS.commit();
  const helices = new THREE.Group();
  helices.add(dA.group, dB.group, rS.group);
  scene.add(helices);
  const T_I = 1, U_I = 1; // the T of ATG, the U of AUG

  const SUGAR_SCALE = 7;
  const deoxy = sugarModel(false), ribose = sugarModel(true);
  deoxy.scale.setScalar(SUGAR_SCALE); ribose.scale.setScalar(SUGAR_SCALE);
  deoxy.position.set(-27, -2, 74); ribose.position.set(27, -2, 74);
  deoxy.rotation.set(0.5, 0.25, 0); ribose.rotation.set(0.5, -0.25, 0);
  scene.add(deoxy, ribose);
  const sugarMats = [...deoxy.userData.mats, ...ribose.userData.mats];
  const sugarAt = (g, k) => g.userData.P[k].clone().applyMatrix4(g.matrixWorld);

  // ============================================================ 3  three kinds of RNA
  const TYPES = v(0, -620, 0); // below the helices
  const mSeq = 'GCCACCAUGGUGCACCUGACUCCUGAGGAGAAGUCUGCC';
  const NM = mSeq.length;
  const mCurve = new THREE.CatmullRomCurve3([v(-360, -20, 0), v(-300, 40, 20), v(-230, -10, -10), v(-160, 30, 10)].map((p) => p.add(TYPES)));
  const mF = framesAlong(mCurve, Array.from({ length: NM }, (_, i) => ((i + 0.5) / NM) * mCurve.getLength()), v(0, 0, 1));
  const mS = new NucleicMesh(NM, { backbone: '#ffb3dc' });
  for (let i = 0; i < NM; i++) {
    const b = mSeq[i], s = strandAtoms(tpl, 'a', b), th = i * TWIST * 0.9;
    mS.set(i, atomAt(new THREE.Vector3(), mF[i], th, s.P, 0.85), atomAt(new THREE.Vector3(), mF[i], th, s.C1, 0.85), atomAt(new THREE.Vector3(), mF[i], th, s.edge, 0.85), mF[i].T, BASE_COLORS[b], 1, PURINE[b]);
  }
  mS.commit();
  scene.add(mS.group);
  const trnaMat = moleculeMaterial(NANO_COLORS.trna, { rim: '#ffe6cc', env: 0.6 });
  const trna = new THREE.Mesh(surfaceGeometry(M.trna.surface, view), trnaMat);
  trna.position.copy(TYPES).add(v(-20, -40, 0));
  trna.scale.setScalar(1.25);
  const aaMat = new THREE.MeshPhysicalMaterial({ color: '#ff5f7a', roughness: 0.28, clearcoat: 1, emissive: '#ff5f7a', emissiveIntensity: 0.45, transparent: true });
  const aa = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), aaMat);
  aa.position.copy(v(...M.trna.anchors.cca)).add(v(5, 4, 0)).multiplyScalar(1.25).add(trna.position);
  scene.add(trna, aa);
  const ssuMat = moleculeMaterial(NANO_COLORS.ssu, { rim: '#d9f6ff', env: 0.6 }), lsuMat = moleculeMaterial(NANO_COLORS.lsu, { rim: '#e1e6ff', env: 0.6 });
  const ribo = new THREE.Group();
  ribo.add(new THREE.Mesh(surfaceGeometry(M.ssu.surface, view), ssuMat), new THREE.Mesh(surfaceGeometry(M.lsu.surface, view), lsuMat));
  ribo.position.copy(TYPES).add(v(250, -70, -40));
  ribo.rotation.set(0.15, -0.5, 0);
  scene.add(ribo);

  // ============================================================ 4-7  processing of the pre-mRNA
  const PROC = v(9000, -400, 0);
  const SPACING = 9.5, BEAD_R = 13;
  const beads = []; // { seg, k (index in seg), n (nt index) }
  SEG.forEach((s, si) => { const nb = Math.round(s.nt / NT_PER_BEAD); s.n0 = beads.length; s.nb = nb; for (let k = 0; k < nb; k++) beads.push({ si, k, nb }); });
  const NB = beads.length;
  // pre-mRNA layout: exon 1, intron 1, exon 2 run left to right; intron 2 hangs as a long loop
  // below; exon 3 continues to the right
  const lens = SEG.map((s) => s.nb * SPACING);
  const x0 = -(lens[0] + lens[1] + lens[2] + 240 + lens[4]) / 2;
  const segCurves = (() => {
    const w = (x, y, z = 0) => v(x, y, z);
    let x = x0;
    const c = [];
    const straight = (len, amp, ph) => { const pts = []; for (let k = 0; k <= 6; k++) pts.push(w(x + (len * k) / 6, Math.sin(ph + k * 0.9) * amp, Math.cos(ph + k * 0.7) * amp * 0.6)); x += len; return new THREE.CatmullRomCurve3(pts); };
    c.push(straight(lens[0], 14, 0));
    c.push(straight(lens[1], 22, 1.2));
    c.push(straight(lens[2], 14, 2.1));
    // intron 2: a loop of the right length, down and back up
    const a = x, b = x + 240, L2 = lens[3];
    const depth = L2 * 0.36;
    const loop = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, ang = t * Math.PI * 2;
      loop.push(w(lerp(a, b, t) + Math.sin(ang) * -150, -(Math.sin(t * Math.PI) ** 0.9) * depth - Math.sin(ang * 2) * 20, Math.sin(ang) * 60));
    }
    c.push(new THREE.CatmullRomCurve3(loop));
    x = b;
    c.push(straight(lens[4], 14, 3.3));
    return c;
  })();
  const prePos = beads.map((bd) => segCurves[bd.si].getPointAt((bd.k + 0.5) / bd.nb).add(PROC));
  // mature layout: exons end to end along a gentle curve, centred a little higher
  const exonBeads = beads.filter((bd) => SEG[bd.si].exon);
  const matLen = exonBeads.length * SPACING;
  const matCurve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => v(-matLen / 2 + (matLen * k) / 8, Math.sin(k * 0.8) * 18 + 40, Math.cos(k * 0.6) * 12)));
  const matPos = [];
  { let e = 0; for (const bd of beads) matPos.push(SEG[bd.si].exon ? matCurve.getPointAt((e++ + 0.5) / exonBeads.length).add(PROC) : null); }
  // where exons sit during splicing (joined, before the mRNA recentres): close up the gaps
  const joinPos = (() => {
    const out = [];
    const e1End = prePos[SEG[0].n0 + SEG[0].nb - 1], e2Start = prePos[SEG[2].n0], e2End = prePos[SEG[2].n0 + SEG[2].nb - 1], e3Start = prePos[SEG[4].n0];
    const shift2 = e1End.clone().add(v(SPACING, 0, 0)).sub(e2Start);
    const shift3 = e2End.clone().add(shift2).add(v(SPACING, 0, 0)).sub(e3Start);
    beads.forEach((bd, i) => {
      const s = SEG[bd.si];
      out.push(!s.exon ? null : bd.si === 0 ? prePos[i].clone() : bd.si === 2 ? prePos[i].clone().add(shift2) : prePos[i].clone().add(shift3));
    });
    return out;
  })();
  // lariats: each intron closes into a loop (branch point near its 3' end) and lifts away
  const lariatPos = beads.map((bd, i) => {
    const s = SEG[bd.si];
    if (s.exon) return null;
    const startJ = joinPos[s.n0 - 1]; // the joined exons sit below
    const C = startJ.clone().add(v(bd.si === 1 ? 30 : 60, bd.si === 1 ? 150 : 260, 40));
    const R = (s.nb * SPACING) / (2 * Math.PI) * 0.92;
    const t = bd.k / s.nb, ang = -Math.PI / 2 + t * Math.PI * 2 * 0.94;
    return C.clone().add(v(Math.cos(ang) * R, Math.sin(ang) * R + R, Math.sin(ang * 2) * 14));
  });
  const beadMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.55, transparent: true });
  const beadMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), beadMat, NB);
  beadMesh.frustumCulled = false;
  const segCol = SEG.map((s) => new THREE.Color(s.color));
  beads.forEach((bd, i) => beadMesh.setColorAt(i, segCol[bd.si]));
  scene.add(beadMesh);
  // 5' cap (7-methylguanosine joined 5'-to-5') and poly(A) tail (about 200 A; one bead = 5 A)
  const capMat = new THREE.MeshPhysicalMaterial({ color: '#ffcf5a', roughness: 0.25, clearcoat: 1, emissive: '#ffb020', emissiveIntensity: 0.5, transparent: true });
  const cap = new THREE.Group();
  const capG = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), capMat); capG.scale.setScalar(19);
  const capMe = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), capMat); capMe.scale.setScalar(8); capMe.position.set(-14, 14, 6);
  cap.add(capG, capMe);
  scene.add(cap);
  const TAIL = 40;
  const tailMat = new THREE.MeshPhysicalMaterial({ color: '#2fd27a', roughness: 0.35, clearcoat: 0.6, emissive: '#1a8f50', emissiveIntensity: 0.35, transparent: true });
  const tail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), tailMat, TAIL);
  tail.frustumCulled = false;
  scene.add(tail);
  // snRNPs: five glossy particles per intron that assemble into the spliceosome
  const snMat = moleculeMaterial(new THREE.Color('#4fd6a8'), { rim: '#d6fff0', env: 0.6, hasAo: false, glassMin: 0.1 });
  const snGeo = new THREE.IcosahedronGeometry(1, 3);
  const sn = [1, 3].flatMap((si) => Array.from({ length: 5 }, (_, k) => {
    const m = new THREE.Mesh(snGeo, snMat);
    m.scale.set(26 + rand() * 10, 22 + rand() * 8, 24 + rand() * 8);
    scene.add(m);
    return { m, si, k, from: v((rand() - 0.5) * 900, 500 + rand() * 500, (rand() - 0.2) * 600) };
  }));

  // ============================================================ 8  alternative splicing (general example)
  const ALT = v(9000, -2200, 0);
  const ALT_EX = ['#3fd8c2', '#ffb44f', '#ff6fa8', '#a07bff'];
  const altExLen = [16, 12, 12, 16], altInLen = [14, 14, 14]; // beads
  const altPre = [], altM1 = [], altM2 = [];
  {
    let x = -((altExLen.reduce((a, b) => a + b) + altInLen.reduce((a, b) => a + b)) * SPACING) / 2;
    const push = (arr, n, col, y, xs) => { for (let k = 0; k < n; k++) arr.push({ p: v(xs + k * SPACING, y + Math.sin((xs + k * SPACING) / 90) * 10, 0).add(ALT), c: new THREE.Color(col) }); return xs + n * SPACING; };
    for (let e = 0; e < 4; e++) { x = push(altPre, altExLen[e], ALT_EX[e], 170, x); if (e < 3) x = push(altPre, altInLen[e], '#8a8ea6', 170, x); }
    const build = (arr, order, y) => { let xs = -order.reduce((a, e) => a + altExLen[e], 0) * SPACING / 2; for (const e of order) xs = push(arr, altExLen[e], ALT_EX[e], y, xs); };
    build(altM1, [0, 1, 3], -40); build(altM2, [0, 2, 3], -230);
    // the mRNAs sit left and right below the pre-mRNA
    for (const b of altM1) b.p.x -= 260;
    for (const b of altM2) b.p.x += 260, b.p.y += 190;
  }
  const altAll = [...altPre, ...altM1, ...altM2];
  const altMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), beadMat.clone(), altAll.length);
  altMesh.frustumCulled = false;
  altAll.forEach((b, i) => altMesh.setColorAt(i, b.c));
  scene.add(altMesh);
  const altCapTail = []; // small cap + tail on each mature mRNA
  for (const arr of [altM1, altM2]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(13, 20, 14), capMat); c.position.copy(arr[0].p).add(v(-18, 0, 0));
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(7, 70, 4, 10), tailMat); t.rotation.z = Math.PI / 2; t.position.copy(arr[arr.length - 1].p).add(v(52, 0, 0));
    scene.add(c, t); altCapTail.push(c, t);
  }

  // ============================================================ 9  a prokaryote: no nucleus, no processing
  const PROK = v(20000, -1200, 0);
  const cellMat = new THREE.MeshPhysicalMaterial({ color: '#6fd6b0', roughness: 0.55, transparent: true, opacity: 0.16,
    clearcoat: 0.2, envMapIntensity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const cell = new THREE.Mesh(new THREE.CapsuleGeometry(620, 1900, 16, 48), cellMat);
  cell.rotation.z = Math.PI / 2;
  cell.position.copy(PROK);
  cell.renderOrder = 5;
  scene.add(cell);
  // circular chromosome (a loose loop), with the gene being read on its front
  const chrom = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * Math.PI * 2;
    return v(Math.cos(a) * 900 + Math.sin(a * 3) * 80, Math.sin(a) * 300 + Math.cos(a * 2) * 60, Math.sin(a) * 260 - 120).add(PROK);
  }), true);
  const chromMat = new THREE.MeshPhysicalMaterial({ color: '#aeb9e0', roughness: 0.4, clearcoat: 0.4, envMapIntensity: 0.5, transparent: true });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(chrom, 400, 11, 8, true), chromMat));
  const polMat = moleculeMaterial(NANO_COLORS.polymerase, { rim: '#fff0c8', env: 0.6 });
  const polGeo = surfaceGeometry(M.polymerase.surface, view);
  const pol = new THREE.Mesh(polGeo, polMat);
  const polAt = chrom.getPointAt(0.24);
  pol.position.copy(polAt);
  pol.lookAt(chrom.getPointAt(0.25));
  scene.add(pol);
  // the nascent mRNA trails from the polymerase, ribosomes already on it (oldest at the 5' end)
  const nas = new THREE.CatmullRomCurve3([polAt.clone().add(v(0, 50, 0)), polAt.clone().add(v(-160, 170, 110)), polAt.clone().add(v(-440, 250, 180)), polAt.clone().add(v(-780, 230, 150)), polAt.clone().add(v(-1100, 140, 60))]);
  const nasMat = new THREE.MeshPhysicalMaterial({ color: '#ffb3dc', roughness: 0.35, clearcoat: 0.6, emissive: '#7a2a5c', emissiveIntensity: 0.3, transparent: true });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(nas, 160, 9, 8), nasMat));
  const prokRibos = [0.3, 0.52, 0.74, 0.94].map((t, k) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(surfaceGeometry(M.ssu.surface, view), ssuMat), new THREE.Mesh(surfaceGeometry(M.lsu.surface, view), lsuMat));
    g.scale.setScalar(0.62);
    g.position.copy(nas.getPointAt(t)).add(v(0, -30, 0));
    g.rotation.set(0.2, 0.6 + k * 0.5, 0.1);
    scene.add(g);
    // a short new chain from each, longer for ribosomes that started earlier
    const len = 30 + (1 - t) * 160;
    const ch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0, 0), v(30, len * 0.5, 20), v(-20, len, 40)].map((p) => p.add(g.position).add(v(0, 70, 0)))), 30, 7, 6), aaMat);
    scene.add(ch);
    return g;
  });

  // ============================================================ ambient, lights
  const MOTES = 1600;
  const mp = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) { mp[3 * i] = -2000 + rand() * 25000; mp[3 * i + 1] = -4000 + rand() * 5500; mp[3 * i + 2] = -3000 + rand() * 4000; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#8ea8ff', size: 14, map: dotTexture(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(motes);
  const key = new THREE.DirectionalLight('#fff1e4', 1.6); key.position.set(-400, 900, 700);
  const rim = new THREE.DirectionalLight('#9cc8ff', 2.0); rim.position.set(700, 300, -900);
  const rim2 = new THREE.DirectionalLight('#ffc8e8', 0.8); rim2.position.set(-800, -300, -500);
  scene.add(key, rim, rim2, new THREE.HemisphereLight('#2c3a5c', '#07040c', 0.4));

  // ============================================================ camera
  const keys = keyPath([
    { L: 0, pos: v(-40, 120, 900), tgt: v(0, 0, 0) },
    { L: 1, stop: true, pos: v(0, 18, 330), tgt: v(0, 2, 0) },
    { L: 2, stop: true, pos: v(0, 14, 205), tgt: v(0, -12, 74) },
    { L: 3, stop: true, pos: TYPES.clone().add(v(-50, 60, 1200)), tgt: TYPES.clone().add(v(-40, -90, 0)) },
    { L: 3.5, pos: v(4500, -200, 3400), tgt: PROC.clone().add(v(-1500, 0, 0)) },
    { L: 4, stop: true, pos: PROC.clone().add(v(-120, -160, 2950)), tgt: PROC.clone().add(v(0, -280, 0)) },
    { L: 5, stop: true, pos: PROC.clone().add(v(80, -120, 3500)), tgt: PROC.clone().add(v(200, -300, 0)) },
    { L: 6, stop: true, pos: PROC.clone().add(v(-160, 140, 2950)), tgt: PROC.clone().add(v(0, 20, 0)) },
    { L: 7, stop: true, pos: PROC.clone().add(v(60, 40, 2650)), tgt: PROC.clone().add(v(110, -20, 0)) },
    { L: 8, stop: true, pos: ALT.clone().add(v(0, -20, 1900)), tgt: ALT.clone().add(v(0, -20, 0)) },
    { L: 8.5, pos: v(15000, -1400, 4200), tgt: PROK.clone().add(v(-1600, 0, 0)) },
    { L: 9, stop: true, pos: PROK.clone().add(v(-600, 300, 3500)), tgt: PROK.clone().add(v(-200, 120, 0)) },
    { L: 9.5, pos: PROK.clone().add(v(-400, 300, 2600)), tgt: PROK.clone().add(v(-200, 160, 0)) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();

  function fadeAll(mats, o) { for (const m of mats) { m.opacity = o; m.depthWrite = o > 0.98; } }

  function update(time, L, user) {
    keys(Math.max(0, Math.min(9.5, L)), camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user);
    const still = 1; // all motion here is scripted by L; ambient sway below uses time
    // ---- 1-3: helices, sugars, three RNAs
    const molVis = 1 - smooth(range(L, 3.3, 3.6));
    const helixO = (1 - window4(L, 1.3, 1.75, 2.3, 2.7)) * (1 - smooth(range(L, 2.55, 2.9)) * 0.7) * molVis; // they step aside for the sugars
    helices.visible = helixO > 0.01;
    fadeAll([...dA.materials, ...dB.materials, ...rS.materials], helixO);
    helices.rotation.y = Math.sin(time * 0.15) * 0.12;
    const sugVis = window4(L, 1.35, 1.8, 2.45, 2.85);
    deoxy.visible = ribose.visible = sugVis > 0.002;
    fadeAll(sugarMats, sugVis);
    deoxy.rotation.y = 0.25 + Math.sin(time * 0.3) * 0.15; ribose.rotation.y = -0.25 - Math.sin(time * 0.3) * 0.15;
    deoxy.updateMatrixWorld(); ribose.updateMatrixWorld();
    const typesVis = window4(L, 2.4, 2.85, 3.4, 3.65);
    mS.setOpacity(typesVis);
    trna.visible = aa.visible = ribo.visible = typesVis > 0.002;
    setMaterialFade(trnaMat, 0, typesVis); aaMat.opacity = typesVis;
    setMaterialFade(ssuMat, 0, Math.max(typesVis, prokVis(L))); setMaterialFade(lsuMat, 0, Math.max(typesVis, prokVis(L)));
    trna.rotation.y = Math.sin(time * 0.4) * 0.25; aa.position.copy(v(...M.trna.anchors.cca)).add(v(5, 4, 0)).multiplyScalar(1.25).applyAxisAngle(v(0, 1, 0), trna.rotation.y).add(trna.position);
    ribo.rotation.y = -0.5 + Math.sin(time * 0.2) * 0.12;

    // ---- 4-7: processing
    const procVis = window4(L, 3.35, 3.75, 7.35, 7.7);
    beadMesh.visible = procVis > 0.002;
    beadMat.opacity = procVis; beadMat.depthWrite = procVis > 0.98;
    const capIn = smoother(range(L, 4.1, 4.45)), tailIn = range(L, 4.4, 4.95);
    const snIn = smoother(range(L, 5.05, 5.4)), loopOut = smoother(range(L, 5.38, 5.72)), join = smoother(range(L, 5.62, 5.92));
    const lariatGone = smooth(range(L, 6.1, 6.5)), recentre = smoother(range(L, 6.15, 6.8));
    if (beadMesh.visible) {
      for (let i = 0; i < NB; i++) {
        const bd = beads[i], s = SEG[bd.si];
        const sway = Math.sin(time * 0.6 + i * 0.05) * 3;
        let r = BEAD_R;
        if (s.exon) {
          p.copy(prePos[i]).lerp(joinPos[i], join).lerp(matPos[i], recentre);
        } else {
          const w = smoother(clamp01(loopOut * 1.25 - (bd.si === 3 ? 0.25 : 0)));
          p.copy(prePos[i]).lerp(lariatPos[i], w);
          r *= 1 - lariatGone;
        }
        p.y += sway;
        m4.compose(p, q0, sc.setScalar(Math.max(r, 1e-4)));
        beadMesh.setMatrixAt(i, m4);
      }
      beadMesh.instanceMatrix.needsUpdate = true;
    }
    // cap on the first bead, tail off the last exon bead
    const first = tmpA, last = tmpB;
    beadMesh.getMatrixAt(0, m4); first.setFromMatrixPosition(m4);
    beadMesh.getMatrixAt(SEG[4].n0 + SEG[4].nb - 1, m4); last.setFromMatrixPosition(m4);
    beadMesh.getMatrixAt(SEG[4].n0 + SEG[4].nb - 4, m4); tmpC.setFromMatrixPosition(m4);
    cap.visible = capIn > 0.002 && beadMesh.visible;
    cap.position.copy(first).add(v(-24, 0, 0));
    cap.scale.setScalar(Math.max(1e-3, capIn));
    capMat.opacity = procVis;
    const dir = last.clone().sub(tmpC).normalize();
    const shown = Math.round(tailIn * TAIL);
    tail.visible = shown > 0 && beadMesh.visible;
    tailMat.opacity = procVis;
    for (let k = 0; k < TAIL; k++) {
      if (k >= shown) { m4.makeScale(1e-5, 1e-5, 1e-5); tail.setMatrixAt(k, m4); continue; }
      p.copy(last).addScaledVector(dir, 16 + k * 11).add(v(0, Math.sin(k * 0.5 + time) * 6, Math.cos(k * 0.4) * 5));
      m4.compose(p, q0, sc.setScalar(7.5)); tail.setMatrixAt(k, m4);
    }
    tail.instanceMatrix.needsUpdate = true;
    // spliceosomes: snRNPs fly in to each intron's ends and branch point, then leave with the lariat
    for (const o of sn) {
      const s = SEG[o.si];
      const vis = snIn * (1 - lariatGone) * procVis;
      o.m.visible = vis > 0.002;
      if (!o.m.visible) continue;
      // where on the intron: 5' end, branch point, 3' end, and two around the lariat
      const idx = s.n0 + [0, s.nb - 1, Math.round(s.nb * 0.8), Math.round(s.nb * 0.4), Math.round(s.nb * 0.6)][o.k];
      beadMesh.getMatrixAt(idx, m4); p.setFromMatrixPosition(m4);
      p.add(v([-20, 20, 0, -30, 30][o.k], 30 + o.k * 4, 24));
      o.m.position.copy(p).addScaledVector(o.from, 1 - snIn);
      setMaterialFade(snMat, 0.15, vis);
    }

    // ---- 8: alternative splicing
    const altVis = window4(L, 7.3, 7.7, 8.35, 8.65);
    altMesh.visible = altVis > 0.002;
    altMesh.material.opacity = altVis;
    const drop = smoother(range(L, 7.55, 7.95));
    if (altMesh.visible) {
      altAll.forEach((b, i) => {
        const isOut = i >= altPre.length;
        p.copy(b.p);
        if (isOut) p.y = lerp(ALT.y + 170, b.p.y, drop);
        p.y += Math.sin(time * 0.6 + i * 0.07) * 3;
        m4.compose(p, q0, sc.setScalar(isOut ? BEAD_R * Math.max(1e-3, drop) : BEAD_R));
        altMesh.setMatrixAt(i, m4);
      });
      altMesh.instanceMatrix.needsUpdate = true;
    }
    for (const o of altCapTail) o.visible = altVis * drop > 0.01;

    // ---- 9: prokaryote
    const pv = prokVis(L);
    cell.visible = pv > 0.002;
    cellMat.opacity = 0.16 * pv;
    chromMat.opacity = pv; nasMat.opacity = pv;
    setMaterialFade(polMat, 0, pv);
    for (const g of prokRibos) g.visible = pv > 0.002;
    cell.rotation.x = Math.sin(time * 0.2) * 0.05;
    motes.rotation.y = time * 0.004;
  }
  function prokVis(L) { return smooth(range(L, 8.4, 8.8)); }

  function anchor(name) {
    const bead = (i) => { beadMesh.getMatrixAt(i, m4); return new THREE.Vector3().setFromMatrixPosition(m4); };
    const segMid = (si, f = 0.5) => bead(SEG[si].n0 + Math.round((SEG[si].nb - 1) * f));
    switch (name) {
      case 'dna': return v(DNA_X, helixLen / 2 - 8, 0);
      case 'rna': return v(RNA_X, helixLen / 2 - 4, 0);
      case 'T': { const i = T_I, s = strandAtoms(tpl, 'a', 'T'); return atomAt(new THREE.Vector3(), dF[i], i * TWIST, s.edge).applyMatrix4(helices.matrixWorld); }
      case 'U': { const i = U_I, s = strandAtoms(tpl, 'a', 'U'); return atomAt(new THREE.Vector3(), rF[i], i * TWIST * 0.9, s.edge, 0.85).applyMatrix4(helices.matrixWorld); }
      case 'deoxy2': return sugarAt(deoxy, 'X2');
      case 'ribose2': return sugarAt(ribose, 'X2');
      case 'deoxy': return sugarAt(deoxy, "C5'");
      case 'ribose': return sugarAt(ribose, "C5'");
      case 'mrnaType': return mF[Math.round(NM * 0.55)].c.clone().add(v(0, 20, 0));
      case 'trnaType': return trna.position.clone().add(v(-30, 80, 0));
      case 'rrnaType': return ribo.position.clone().add(v(40, 140, 0));
      case 'e1': return segMid(0); case 'i1': return segMid(1); case 'e2': return segMid(2); case 'i2': return segMid(3, 0.5); case 'e3': return segMid(4);
      case 'cap': return cap.position.clone().add(v(0, 14, 0));
      case 'tail': { tail.getMatrixAt(Math.min(TAIL - 1, 26), m4); return new THREE.Vector3().setFromMatrixPosition(m4); }
      case 'spliceosome': return sn[2].m.position.clone().add(v(0, 20, 0));
      case 'lariat': return segMid(3, 0.25);
      case 'join': return bead(SEG[2].n0 + SEG[2].nb - 1).add(v(4, 0, 0));
      case 'altPre': return altPre[Math.round(altPre.length * 0.12)].p.clone();
      case 'altM1': return altM1[Math.round(altM1.length * 0.5)].p.clone();
      case 'altM2': return altM2[Math.round(altM2.length * 0.5)].p.clone();
      case 'prokCell': return PROK.clone().add(v(800, 560, 0));
      case 'prokDNA': return chrom.getPointAt(0.62);
      case 'prokRibo': return prokRibos[1].position.clone().add(v(0, 60, 0));
      case 'prokPol': return pol.position.clone();
      default: return new THREE.Vector3();
    }
  }

  return {
    scene, camera, update, anchor,
    background(L) {
      // the nucleus (indigo) for the RNA chapters; a bacterium's cytoplasm (teal) for the prokaryote
      const k = smooth(range(L, 8.3, 8.8));
      return {
        inner: new THREE.Color().setRGB(lerp(0.075, 0.03, k), lerp(0.05, 0.08, k), lerp(0.12, 0.09, k)),
        outer: new THREE.Color().setRGB(lerp(0.01, 0.0, k), lerp(0.004, 0.015, k), lerp(0.025, 0.02, k)),
      };
    },
    bloomTrim: () => -0.12,
  };
}
