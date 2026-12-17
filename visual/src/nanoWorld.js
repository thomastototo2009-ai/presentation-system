// Nano world, units = ångström. Scene positions handled here: ~8.55 -> ~14.5
//   8.55-9  into the nucleus: DNA wrapped on histones, then the beta-globin gene
//   9       DNA (real genomic sequence, NCBI RefSeqGene NG_059281.1; helix from PDB 1BNA)
//   10      Base pairs at the start codon (coding ATG GTG / template TAC CAC)
//   10-10.25 transcription factors bind the promoter at its real boxes (CACCC -88, CCAAT -74,
//           TATA -29 relative to the transcription start)
//   10.29   Promoter and TATA box (TATA-binding protein on the TATA box)
//   10.32-10.45 the factors recruit RNA polymerase and position it at the transcription start
//   10.45   Initiation: the DNA opens; 10.45-10.95 elongation (copying)
//   10.7    mid-transcription checkpoint; 10.85 Elongation
//   11      Transcription: U replaces T
//   11.12   Many polymerases: two more follow the first along the gene, each with its own RNA
//   11.3    Termination: the transcript is released and the polymerase lets go of the DNA
//   11.3-12 (after the RNA chapter, rnaWorld) the mRNA travels to a nuclear pore and threads through
//   12      mRNA leaves the nucleus
//   12.28-12.6 the small subunit, carrying the initiator tRNA, binds and the mRNA scans to AUG
//   12.62   Translation begins; 12.66-12.92 the large subunit joins
//   13      Ribosome (initiator tRNA carrying Met in the P site)
//   13-14   seven elongation cycles: tRNAs deliver Val His Leu Thr Pro Glu Glu
//   14      Translation
// Distances between the gene, the pore and the ribosome are compressed for the camera; sizes
// of the molecules themselves are real.
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade, surfaceGeometry, PALETTE } from './hemoglobin.js';
import { NucleicMesh, BASE_COLORS, PURINE, COMPLEMENT, framesAlong, atomAt, strandAtoms } from './dna.js';
import { range, smooth, smoother, lerp, easeInOutCubic, mulberry32, window4, clamp01 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const TYPED = { Float32Array, Uint32Array, Uint8Array };
export async function loadNano() {
  const dna = await (await fetch('assets/dna/dna.json')).json();
  const machines = await (await fetch('assets/machines/machines.json')).json();
  const bin = await (await fetch('assets/machines/' + machines.bin)).arrayBuffer();
  const view = (ref) => new TYPED[ref.type](bin, ref.offset, ref.length);
  return { dna, machines, view };
}

export const NANO_COLORS = {
  polymerase: new THREE.Color('#f2b541'),
  factor: new THREE.Color('#4fd6a8'),
  ssu: new THREE.Color('#58c4e6'),
  lsu: new THREE.Color('#7186f0'),
  trna: new THREE.Color('#ff9a55'),
  npc: new THREE.Color('#5a6f92'),
  histone: new THREE.Color('#e49ac4'),
  membrane: new THREE.Color('#2c3762'),
};

const AA3 = { M: 'Met', V: 'Val', H: 'His', L: 'Leu', T: 'Thr', P: 'Pro', E: 'Glu', K: 'Lys' };
const v3 = (a) => new THREE.Vector3(...a);

export function createNanoWorld({ nano, envTex, aspect }) {
  const { dna, machines, view } = nano;
  const M = machines.machines;
  const tpl = dna.template;
  const RISE = dna.helix.riseA;
  const TWIST = (dna.helix.twistDeg * Math.PI) / 180;
  const win = dna.gene.window;
  const SEQ = win.seq; // coding strand, 5'->3'
  const NBP = SEQ.length;
  const TSS = win.tss, ATG = win.atg;
  const MRNA = dna.gene.mrna.replace(/T/g, 'U');
  const NRNA = MRNA.length;
  const CDS0 = dna.gene.mrnaCdsStart; // index of A in AUG
  const PROTEIN = dna.gene.protein;

  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 2, 30000);

  // ------------------------------------------------------------ DNA path
  // lead-in, two nucleosome wraps (left-handed superhelix, 1.67 turns), linker, then the gene run
  const pts = [];
  const wrap = (H, axis, startDir, turns = 1.67, R = 46.5, pitch = 26) => {
    const A = axis.clone().normalize();
    const U = startDir.clone().sub(A.clone().multiplyScalar(startDir.dot(A))).normalize();
    const V = new THREE.Vector3().crossVectors(A, U);
    const out = [];
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const phi = (i / n) * turns * Math.PI * 2;
      out.push(H.clone().addScaledVector(U, Math.cos(phi) * R).addScaledVector(V, Math.sin(phi) * R)
        .addScaledVector(A, (-pitch * phi) / (Math.PI * 2) + pitch * turns * 0.5));
    }
    return out;
  };
  const H1 = new THREE.Vector3(-1560, -70, -120), A1 = new THREE.Vector3(0.35, 1, 0.25);
  const H2 = new THREE.Vector3(-1170, 70, 60), A2 = new THREE.Vector3(-0.3, 1, -0.4);
  pts.push(new THREE.Vector3(-1780, -170, -260), new THREE.Vector3(-1680, -120, -190));
  pts.push(...wrap(H1, A1, new THREE.Vector3(-1, 0, -0.6)));
  pts.push(new THREE.Vector3(-1380, 10, -60));
  const wrap2 = wrap(H2, A2, new THREE.Vector3(-0.8, -0.3, -0.6)); // kept: the 'nucleosomeDNA' label sits on it
  pts.push(...wrap2);
  pts.push(new THREE.Vector3(-980, 40, 40), new THREE.Vector3(-820, 20, 20));
  for (let x = -660; x <= 1500; x += 120) pts.push(new THREE.Vector3(x, Math.sin(x / 520) * 36, Math.cos(x / 700) * 30 - 30));
  const dnaCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const dnaLen = dnaCurve.getLength();
  // place the TSS at the start of the straight run: work back from there
  const runStart = (() => {
    // arc length where the curve first reaches x = -660
    const n = 4000;
    for (let i = 0; i <= n; i++) if (dnaCurve.getPointAt(i / n).x >= -660 && i / n > 0.4) return (i / n) * dnaLen;
    return dnaLen * 0.5;
  })();
  const arc0 = runStart + 60 - TSS * RISE; // arc of bp 0 so that the TSS lands just inside the run
  const bpArcs = Array.from({ length: NBP }, (_, i) => arc0 + i * RISE);
  const F = framesAlong(dnaCurve, bpArcs.map((a) => Math.max(0, a)));
  const theta = (i) => i * TWIST;

  const dnaA = new NucleicMesh(NBP, { backbone: '#aab6dc' });
  const dnaB = new NucleicMesh(NBP, { backbone: '#98a6d4' });
  scene.add(dnaA.group, dnaB.group);
  const tmpP = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpE = new THREE.Vector3(), col = new THREE.Color();
  const grey = new THREE.Color('#8f93a8');
  const geneTint = (i, c) => (i >= TSS ? c : col.copy(c).lerp(grey, 0.62).multiplyScalar(0.62));
  const bbDim = new THREE.Color('#596078'), bbA = new THREE.Color('#aeb9e0'), bbB = new THREE.Color('#9aa8d6');

  /** coding strand displacement in the transcription bubble around active site `act` (bp) */
  let act = -100;
  const bubble = (i) => window4(i, act - 11, act - 9, act + 1, act + 3);
  function placeBp(i) {
    const f = F[i], th = theta(i);
    const b = SEQ[i], c = COMPLEMENT[b];
    // strand A (coding)
    const a = strandAtoms(tpl, 'a', b);
    const w = bubble(i);
    const push = w * 10;
    atomAt(tmpP, f, th, a.P, 1 + push / a.P.r);
    atomAt(tmpC, f, th, a.C1, 1 + push / a.C1.r);
    atomAt(tmpE, f, th, a.edge, 1 + (push * 1.6) / Math.max(1, a.edge.r));
    dnaA.set(i, tmpP, tmpC, tmpE, f.T, geneTint(i, BASE_COLORS[b]), 1, PURINE[b], i >= TSS ? bbA : bbDim);
    // strand B (template)
    const t = strandAtoms(tpl, 'b', c);
    atomAt(tmpP, f, th, t.P);
    atomAt(tmpC, f, th, t.C1);
    atomAt(tmpE, f, th, t.edge);
    dnaB.set(i, tmpP, tmpC, tmpE, f.T, geneTint(i, BASE_COLORS[c]), 1, PURINE[c], i >= TSS ? bbB : bbDim);
  }
  for (let i = 0; i < NBP; i++) placeBp(i);
  dnaA.commit(); dnaB.commit();
  const bpCentre = (i) => F[Math.max(0, Math.min(NBP - 1, Math.round(i)))].c;

  // ------------------------------------------------------------ histone cores
  const histGeo = surfaceGeometry(M.histone.surface, view);
  const histMat = moleculeMaterial(NANO_COLORS.histone, { rim: '#ffe0f0', env: 0.6 });
  for (const [H, A] of [[H1, A1], [H2, A2]]) {
    const h = new THREE.Mesh(histGeo, histMat);
    h.position.copy(H);
    h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().normalize());
    scene.add(h);
  }

  // ------------------------------------------------------------ RNA polymerase
  const polGeo = surfaceGeometry(M.polymerase.surface, view);
  const polMat = moleculeMaterial(NANO_COLORS.polymerase, { rim: '#fff0c8', env: 0.6, glassMin: 0.08 });
  const pol = new THREE.Mesh(polGeo, polMat);
  pol.renderOrder = 3;
  scene.add(pol);
  const PA = M.polymerase.anchors;
  const polQuat = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  /** pose the polymerase with its DNA channel on the helix axis at bp position `at` */
  function posePolymerase(at) {
    const i = Math.max(0, Math.min(NBP - 1, Math.floor(at)));
    const f = F[i];
    // local x = DNA axis; rotate about it so the RNA exit channel points up toward the envelope
    const basis = new THREE.Matrix4().makeBasis(f.T, f.N, f.B);
    polQuat.setFromRotationMatrix(basis);
    const exitW = v3(PA.rnaExit).sub(v3(PA.rnaExitIn)).normalize().applyQuaternion(polQuat);
    const want = UP.clone().sub(f.T.clone().multiplyScalar(UP.dot(f.T))).normalize();
    const have = exitW.clone().sub(f.T.clone().multiplyScalar(exitW.dot(f.T))).normalize();
    const ang = Math.atan2(new THREE.Vector3().crossVectors(have, want).dot(f.T), have.dot(want)) + 0.35;
    polQuat.premultiply(new THREE.Quaternion().setFromAxisAngle(f.T, ang));
    pol.quaternion.copy(polQuat);
    // the active site sits on bp `at`
    pol.position.copy(f.c).addScaledVector(f.T, (at - i) * RISE).sub(v3(PA.active).applyQuaternion(polQuat));
  }
  const polToWorld = (p) => v3(p).applyQuaternion(pol.quaternion).add(pol.position);

  // ------------------------------------------------------------ transcription factors
  // stylised factors on the real HBB promoter boxes (bp relative to the transcription start):
  // CACCC box (-90..-86), CCAAT box (-76..-72), TATA box (CATAAAA, -32..-26)
  const FACTORS = [
    { at: TSS - 88, geo: 'tf', phase: 0.3, delay: 0.0, from: new THREE.Vector3(-160, 240, 120) },
    { at: TSS - 74, geo: 'tf', phase: 2.2, delay: 0.035, from: new THREE.Vector3(-60, -220, 200) },
    { at: TSS - 29, geo: 'tfSaddle', phase: 0.0, delay: 0.07, from: new THREE.Vector3(80, 260, 160) },
  ].map((d) => {
    const geo = surfaceGeometry(M[d.geo].surface, view);
    const mat = moleculeMaterial(NANO_COLORS.factor, { rim: '#d6fff0', env: 0.6 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    const f = F[d.at];
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.T, f.N, f.B));
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(f.T, theta(d.at) + d.phase));
    mesh.quaternion.copy(q);
    scene.add(mesh);
    return { ...d, mesh, mat, bound: f.c.clone(), top: v3(M[d.geo].anchors.top) };
  });

  // exit path in polymerase-local coordinates (static): exit channel, then a loose arc upward
  const exitLocal = (() => {
    const a = v3(PA.rnaExitIn), b = v3(PA.rnaExit);
    const d = b.clone().sub(a).normalize();
    const side = new THREE.Vector3(1, 0, 0);
    const p = [a, b];
    for (let k = 1; k <= 10; k++) p.push(b.clone().addScaledVector(d, k * 95).addScaledVector(side, Math.sin(k * 0.9) * 45).add(new THREE.Vector3(0, k * 22, 0)));
    return new THREE.CatmullRomCurve3(p, false, 'centripetal');
  })();
  const EXIT_LEN = exitLocal.getLength();
  const EXIT_STEP = 1;
  const exitFrames = framesAlong(exitLocal, Array.from({ length: Math.ceil(EXIT_LEN / EXIT_STEP) + 1 }, (_, i) => i * EXIT_STEP));

  // ------------------------------------------------------------ nuclear envelope + pore
  const PORE = new THREE.Vector3(160, 1450, -180); // pore centre; envelope normal = +y (cytoplasm above)
  const npcGeo = surfaceGeometry(M.npc.surface, view);
  const npcMat = moleculeMaterial(NANO_COLORS.npc, { rim: '#9fb8ee', env: 0.3, glassMin: 0.1 });
  const npc = new THREE.Mesh(npcGeo, npcMat);
  npc.position.copy(PORE);
  npc.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), UP);
  npc.renderOrder = 2;
  scene.add(npc);
  const envelope = (() => {
    const prof = [];
    const T2 = 190, R0 = 470;
    prof.push(new THREE.Vector2(9000, -T2));
    for (let k = 0; k <= 24; k++) { const a = -Math.PI / 2 - (k / 24) * Math.PI; prof.push(new THREE.Vector2(R0 + T2 + Math.cos(a) * T2, Math.sin(a) * -T2)); }
    prof.push(new THREE.Vector2(9000, T2));
    const g = new THREE.LatheGeometry(prof.reverse(), 160);
    // matte: a glossy sheet this large turns into a white Fresnel glare at grazing angles
    const m = new THREE.MeshStandardMaterial({ color: NANO_COLORS.membrane, roughness: 0.85, metalness: 0,
      envMapIntensity: 0.04, transparent: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.copy(PORE);
    return mesh;
  })();
  scene.add(envelope);

  // ------------------------------------------------------------ ribosome + tRNAs
  const RA = M.ribosome.anchors;
  const ssuMat = moleculeMaterial(NANO_COLORS.ssu, { rim: '#d9f6ff', env: 0.6, glassMin: 0.06 });
  const lsuMat = moleculeMaterial(NANO_COLORS.lsu, { rim: '#e1e6ff', env: 0.6, glassMin: 0.06 });
  const ssu = new THREE.Mesh(surfaceGeometry(M.ssu.surface, view), ssuMat);
  const lsu = new THREE.Mesh(surfaceGeometry(M.lsu.surface, view), lsuMat);
  ssu.renderOrder = lsu.renderOrder = 3;
  const ribo = new THREE.Group();
  const ssuHolder = new THREE.Group(), lsuHolder = new THREE.Group();
  ssuHolder.add(ssu); lsuHolder.add(lsu);
  ribo.add(ssuHolder, lsuHolder);
  scene.add(ribo);
  const trnaGeo = surfaceGeometry(M.trna.surface, view);
  const trnaMat = moleculeMaterial(NANO_COLORS.trna, { rim: '#ffe6cc', env: 0.6 });
  const aaGeo = new THREE.SphereGeometry(1, 24, 16);
  const aaMat = new THREE.MeshPhysicalMaterial({ color: PALETTE.beta1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2,
    sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), emissive: PALETTE.beta1, emissiveIntensity: 0.45 });
  const TR = M.trna.anchors;
  const trnas = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trnaGeo, trnaMat);
    const aa = new THREE.Mesh(aaGeo, aaMat);
    aa.position.copy(v3(TR.cca)).add(new THREE.Vector3(5, 4, 0));
    aa.scale.setScalar(5);
    g.add(body, aa);
    g.userData = { body, aa };
    ribo.add(g);
    return g;
  });
  // growing chain inside the large subunit's exit tunnel
  const MAXCHAIN = 8;
  // drawn over the glass ribosome (a cutaway) so the new chain reads inside the exit tunnel
  const chainMat = aaMat.clone();
  chainMat.emissiveIntensity = 0.7; chainMat.transparent = true; chainMat.depthTest = false;
  const chain = new THREE.InstancedMesh(aaGeo, chainMat, MAXCHAIN);
  chain.frustumCulled = false;
  chain.renderOrder = 6;
  ribo.add(chain);
  const tunnelCurve = new THREE.CatmullRomCurve3([v3(RA.ptc), v3(RA.ptc).lerp(v3(RA.tunnelExit), 0.5), v3(RA.tunnelExit),
    v3(RA.tunnelExit).add(new THREE.Vector3(30, 40, -10))]);

  // ------------------------------------------------------------ mRNA (and its export path)
  const rna = new THREE.Group();
  const rnaMesh = new NucleicMesh(NRNA, { backbone: '#ffb3dc', backboneRadius: 2.0 });
  rna.add(rnaMesh.group);
  scene.add(rna);

  // ribosome placement: straight stretch of the export path above the pore
  const RIBO_P = new THREE.Vector3(720, 2360, -60);
  const qPts = [
    new THREE.Vector3(260, 380, -40), new THREE.Vector3(190, 760, -120), new THREE.Vector3(170, 1150, -170),
    PORE.clone(), new THREE.Vector3(170, 1760, -170), new THREE.Vector3(330, 2080, -130),
    RIBO_P.clone().add(new THREE.Vector3(-160, -20, 0)), RIBO_P.clone(), RIBO_P.clone().add(new THREE.Vector3(160, 20, 0)),
    RIBO_P.clone().add(new THREE.Vector3(420, 150, 60)), RIBO_P.clone().add(new THREE.Vector3(700, 360, 160)),
    RIBO_P.clone().add(new THREE.Vector3(950, 640, 260)),
  ];
  const exportCurve = new THREE.CatmullRomCurve3(qPts, false, 'centripetal');
  const EXP_LEN = exportCurve.getLength();
  const expFrames = framesAlong(exportCurve, Array.from({ length: Math.ceil(EXP_LEN) + 1 }, (_, i) => i));
  const PORE_ARC = poreArc();
  // arc length of the P site on the export path
  const S_P = (() => {
    let best = 0, bd = Infinity;
    for (let i = 0; i < expFrames.length; i++) { const d = expFrames[i].c.distanceTo(RIBO_P); if (d < bd) { bd = d; best = i; } }
    return best;
  })();
  // ribosome orientation: local -x along the path (5' end leads), interface up toward +y-ish
  {
    const f = expFrames[S_P];
    const x = f.T.clone().negate();
    const y = UP.clone().sub(x.clone().multiplyScalar(UP.dot(x))).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    ribo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    ribo.position.copy(f.c);
  }
  const riboToWorld = (p) => v3(p).applyQuaternion(ribo.quaternion).add(ribo.position);

  const frameAt = (frames, s) => frames[Math.max(0, Math.min(frames.length - 1, Math.round(s)))];

  // ------------------------------------------------------------ ambient motes
  const MOTES = 1600;
  const rand = mulberry32(5);
  const motePos = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) {
    motePos[3 * i] = -2200 + rand() * 4200;
    motePos[3 * i + 1] = -900 + rand() * 4200;
    motePos[3 * i + 2] = -1600 + rand() * 2400;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } },
    vertexShader: `uniform float uA; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); float d=-mv.z;
      gl_PointSize = 2200.0 / d; vA = uA * smoothstep(9000.0, 1200.0, d) * smoothstep(60.0, 300.0, d); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float a = smoothstep(0.5,0.0,length(c));
      gl_FragColor = vec4(vec3(0.55,0.65,1.0)*a*vA*0.35, 1.0); }`,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  // ------------------------------------------------------------ lights
  const key = new THREE.DirectionalLight('#fff1e4', 1.6); key.position.set(-400, 900, 700);
  const rim = new THREE.DirectionalLight('#9cc8ff', 2.0); rim.position.set(700, 300, -900);
  const rim2 = new THREE.DirectionalLight('#ffc8e8', 0.8); rim2.position.set(-800, -300, -500);
  const fill = new THREE.HemisphereLight('#2c3a5c', '#07040c', 0.4);
  scene.add(key, rim, rim2, fill);

  // ------------------------------------------------------------ camera keys
  const geneMid = bpCentre(TSS + 120);
  const dnaStopTgt = H2.clone().lerp(bpCentre(TSS), 0.58);
  const dnaStopPos = bpCentre(TSS + 95).clone().add(new THREE.Vector3(60, 110, 300));
  const atgC = bpCentre(ATG + 2.5);
  const fA = F[ATG + 2];
  const side = fA.N.clone().cross(fA.T).normalize(); // perpendicular to the axis
  const POL_END = ATG + 30; // polymerase active site at the transcription stop
  /** polymerase active site (bp) at scene position L: copies TSS -> POL_END over 10.45-10.95,
   *  then keeps going (off the gene window) after the transcription stop */
  function actAt(L) {
    const copy = smoother(range(L, 10.45, 10.95)) + range(L, 11.05, 11.5) * 4;
    return TSS + 2 + copy * (POL_END - TSS - 2);
  }
  // two more polymerases behind the first (static: they stand for 'many copies at once'),
  // each with an RNA as long as the stretch it has already copied
  const trailMat = moleculeMaterial(NANO_COLORS.polymerase, { rim: '#fff0c8', env: 0.6, glassMin: 0.08 });
  const trailRnaMat = new THREE.MeshPhysicalMaterial({ color: '#ffb3dc', roughness: 0.35, clearcoat: 0.6, emissive: '#7a2a5c', emissiveIntensity: 0.3, transparent: true });
  const TRAIL = [TSS + 28, TSS + 80].map((at) => {
    posePolymerase(at);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(polGeo, trailMat));
    const len = Math.min(EXIT_LEN, (at - TSS) * RISE * 1.05 + 30);
    const pts = Array.from({ length: 16 }, (_, k) => exitLocal.getPointAt(((k / 15) * len) / EXIT_LEN));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 4.2, 8), trailRnaMat));
    g.quaternion.copy(pol.quaternion);
    g.renderOrder = 3;
    scene.add(g);
    return { g, pos: pol.position.clone(), at };
  });
  posePolymerase(actAt(10.7));
  const polMid = pol.position.clone();
  posePolymerase(POL_END);
  const polStop = pol.position.clone();
  posePolymerase(actAt(10.85));
  const polMid2 = pol.position.clone();
  posePolymerase(TSS + 2);
  const polStart = pol.position.clone();
  posePolymerase(Math.min(actAt(11.3), NBP - 4));
  const polEnd = pol.position.clone();
  const tataC = bpCentre(TSS - 29);
  const geneRun = bpCentre(TSS + 90);
  const promoterC = bpCentre(TSS - 42);
  const exitStop = polToWorld(PA.rnaExit);
  const riboC = riboToWorld([0, 60, 0]);
  const keys = keyPath([
    { L: 8.5, pos: H1.clone().add(new THREE.Vector3(-260, 120, 360)), tgt: H1.clone() },
    { L: 8.75, pos: H2.clone().add(new THREE.Vector3(-120, 160, 420)), tgt: H2.clone().add(new THREE.Vector3(120, 0, 0)) },
    { L: 9, stop: true, pos: dnaStopPos, tgt: dnaStopTgt.clone() },
    { L: 10, stop: true, pos: atgC.clone().addScaledVector(side, 118), tgt: atgC.clone().addScaledVector(fA.T, -2) },
    { L: 10.25, stop: true, pos: promoterC.clone().add(new THREE.Vector3(-150, 210, 640)), tgt: promoterC.clone().add(new THREE.Vector3(10, 120, 0)) },
    { L: 10.29, stop: true, pos: tataC.clone().add(new THREE.Vector3(-170, 150, 560)), tgt: tataC.clone().add(new THREE.Vector3(-40, -40, 0)) },
    { L: 10.45, stop: true, pos: polStart.clone().add(new THREE.Vector3(-260, 220, 700)), tgt: polStart.clone().add(new THREE.Vector3(-110, 60, 0)) },
    { L: 10.7, stop: true, pos: polMid.clone().add(new THREE.Vector3(-210, 230, 720)), tgt: polMid.clone().add(new THREE.Vector3(-60, 90, 0)) },
    { L: 10.85, stop: true, pos: polMid2.clone().add(new THREE.Vector3(-120, 200, 560)), tgt: polMid2.clone().add(new THREE.Vector3(-50, 70, 0)) },
    { L: 11, stop: true, pos: polStop.clone().add(new THREE.Vector3(-230, 250, 780)), tgt: polStop.clone().add(new THREE.Vector3(-70, 95, 0)) },
    { L: 11.12, stop: true, pos: geneRun.clone().add(new THREE.Vector3(-150, 520, 1500)), tgt: geneRun.clone().add(new THREE.Vector3(0, 140, 0)) },
    { L: 11.3, stop: true, pos: polEnd.clone().add(new THREE.Vector3(-380, 380, 1650)), tgt: polEnd.clone().add(new THREE.Vector3(-60, 200, 0)) },
    { L: 11.4, pos: PORE.clone().add(new THREE.Vector3(-250, -1100, 900)), tgt: PORE.clone().add(new THREE.Vector3(0, -300, 0)) },
    { L: 11.65, pos: PORE.clone().add(new THREE.Vector3(60, -380, 60)), tgt: PORE.clone().add(new THREE.Vector3(0, 400, 0)) },
    { L: 11.8, pos: PORE.clone().add(new THREE.Vector3(80, 260, 80)), tgt: PORE.clone().add(new THREE.Vector3(0, 900, 0)) },
    { L: 12, stop: true, pos: PORE.clone().add(new THREE.Vector3(-1450, 1000, 1900)), tgt: PORE.clone().add(new THREE.Vector3(80, 160, 0)) },
    { L: 12.4, pos: riboC.clone().add(new THREE.Vector3(-700, 200, 1300)), tgt: riboC.clone().add(new THREE.Vector3(-120, -60, 0)) },
    { L: 12.62, stop: true, pos: riboToWorld([-40, 170, 1000]), tgt: riboToWorld([0, 70, 0]) },
    { L: 13, stop: true, pos: riboToWorld([40, 120, 560]), tgt: riboToWorld([10, 52, 0]) },
    { L: 14, stop: true, pos: riboToWorld([-120, 260, 640]), tgt: riboToWorld([10, 80, -30]) },
    { L: 14.6, pos: riboToWorld([-160, 420, 860]), tgt: riboToWorld([0, 150, -60]) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();

  // ------------------------------------------------------------ per-frame
  const tRna = new THREE.Vector3(), tmp = new THREE.Vector3();
  const linkBreak = new Uint8Array(NRNA);
  let lastAct = -1;

  function update(time, L, user) {
    keys(Math.min(14.6, Math.max(8.5, L)), camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user, UP);

    // ---- DNA visibility
    const dnaVis = 1 - smooth(range(L, 11.35, 11.75));
    dnaA.setOpacity(dnaVis); dnaB.setOpacity(dnaVis);
    histMat.userData.uniforms && setMaterialFade(histMat, 0, dnaVis);

    // ---- transcription factors arrive and bind the promoter (they stay as the polymerase leaves)
    for (const tf of FACTORS) {
      // arrive once the camera has the promoter in view; all bound by the checkpoint at 10.25
      const arrive = smoother(range(L, 10.09 + tf.delay * 0.6, 10.21 + tf.delay * 0.5));
      tf.mesh.visible = arrive > 0.002 && dnaVis > 0.002;
      if (!tf.mesh.visible) continue;
      tf.mesh.position.copy(tf.bound).addScaledVector(tf.from, (1 - arrive) * 1.4);
      tf.mesh.scale.setScalar(lerp(0.75, 1, arrive));
      setMaterialFade(tf.mat, 0, Math.min(arrive * 1.6, 1) * dnaVis);
    }

    // ---- transcription: polymerase lands at the TSS, then copies TSS -> POL_END
    const polIn = smoother(range(L, 10.31, 10.45));
    const actNow = L < 10.31 ? -100 : actAt(L);
    pol.visible = polIn > 0.002 && L < 11.6;
    if (pol.visible) {
      posePolymerase(Math.min(actNow, NBP - 4));
      // recruited: it comes down onto the factors at the promoter; at the end it lets go
      pol.position.add(tmp.set(-40, 260, 120).multiplyScalar(1 - polIn)).add(tmp.set(40, 230, 90).multiplyScalar(smoother(range(L, 11.2, 11.34))));
      pol.scale.setScalar(lerp(0.7, 1, smooth(polIn)));
      const polFade = polIn * (1 - smooth(range(L, 11.3, 11.5)));
      setMaterialFade(polMat, lerp(0.15, 0.55, smooth(range(L, 10.5, 10.9))), polFade);
    }
    // ---- other polymerases following the first along the gene (many copies at once)
    const many = smoother(range(L, 11.0, 11.11)) * (1 - smooth(range(L, 11.17, 11.25)));
    for (const o of TRAIL) {
      o.g.visible = many > 0.002;
      if (!o.g.visible) continue;
      o.g.position.copy(o.pos).add(tmp.set(-40, 260, 120).multiplyScalar(1 - many));
    }
    setMaterialFade(trailMat, 0.15, many);
    trailRnaMat.opacity = many;
    // update the bubble region only when it moved
    if (Math.abs(actNow - lastAct) > 1e-3) {
      const lo = Math.max(0, Math.floor(Math.min(actNow, lastAct) - 14)), hi = Math.min(NBP - 1, Math.ceil(Math.max(actNow, lastAct) + 6));
      act = actNow;
      if (lastAct < 0 || actNow < 0) { for (let i = 0; i < NBP; i++) placeBp(i); }
      else for (let i = lo; i <= hi; i++) placeBp(i);
      dnaA.commit(); dnaB.commit();
      lastAct = actNow;
    }

    // ---- mRNA
    const made = L < 10.45 ? 0 : Math.max(0, Math.floor(actNow - TSS)); // nucleotides synthesised so far
    const release = smooth(range(L, 11.16, 11.3));
    // after release the 5' end travels the export path: through the pore (12), then until AUG
    // sits in the ribosome's P site (13), then three nucleotides per codon read (13 -> 14)
    const codonsRead = translationCodons(L);
    const headPore = PORE_ARC + 330;
    const headRibo = S_P + CDS0 * RISE;
    let head = lerp(600, headPore, smooth(range(L, 11.35, 12)));
    head = lerp(head, headRibo, smoother(range(L, 12.05, 12.58)));
    head += codonsRead * 3 * RISE;
    const nShow = release > 0 ? NRNA : Math.min(NRNA, made);
    rna.visible = nShow > 0 && L < 14.7;
    if (rna.visible) {
      for (let j = 0; j < nShow; j++) {
        const base = MRNA[j];
        const s = strandAtoms(tpl, 'a', base);
        let P0, C10, E0, up0;
        // attached geometry
        const fromEnd = made - 1 - j; // 0 = newest nucleotide
        if (release < 1) {
          if (fromEnd < 8 && j < made) {
            // RNA-DNA hybrid: pairs with the template where the coding strand would be
            const i = TSS + j;
            const f = F[Math.min(NBP - 1, i)];
            P0 = atomAt(new THREE.Vector3(), f, theta(i), s.P, 0.92);
            C10 = atomAt(new THREE.Vector3(), f, theta(i), s.C1, 0.95);
            E0 = atomAt(new THREE.Vector3(), f, theta(i), s.edge, 1);
            up0 = f.T;
          } else {
            const arc = Math.max(0, (fromEnd - 8)) * RISE * 1.05 + 4;
            const f = frameAt(exitFrames, arc / EXIT_STEP);
            const th = j * TWIST;
            P0 = polToWorld(atomAt(tmp, f, th, s.P, 0.8));
            C10 = polToWorld(atomAt(tmp, f, th, s.C1, 0.8));
            E0 = polToWorld(atomAt(tmp, f, th, s.edge, 0.8));
            up0 = f.T.clone().applyQuaternion(pol.quaternion);
          }
        }
        let P1, C11, E11, up1;
        if (release > 0) {
          const arc = head - j * RISE;
          const f = frameAt(expFrames, arc);
          const th = j * TWIST;
          P1 = atomAt(new THREE.Vector3(), f, th, s.P, 0.85);
          C11 = atomAt(new THREE.Vector3(), f, th, s.C1, 0.85);
          E11 = atomAt(new THREE.Vector3(), f, th, s.edge, 0.85);
          up1 = f.T;
        }
        let P, C1, E, up;
        if (release <= 0) { P = P0; C1 = C10; E = E0; up = up0; }
        else if (release >= 1 || !P0) { P = P1; C1 = C11; E = E11; up = up1; }
        else {
          const w = smooth(clamp01(release * 1.6 - (j / NRNA) * 0.6)); // 5' end lets go first
          P = P0.lerp(P1, w); C1 = C10.lerp(C11, w); E = E0.lerp(E11, w); up = up0.clone().lerp(up1, w).normalize();
        }
        const grow = release > 0 ? 1 : smooth(clamp01(fromEnd + 1));
        rnaMesh.set(j, P, C1, E, up, BASE_COLORS[base], grow, PURINE[base]);
      }
      rnaMesh.commit(nShow, linkBreak);
      rnaMesh.setOpacity(1 - smooth(range(L, 14.3, 14.6)));
    }

    // ---- envelope + pore
    const nucOut = smooth(range(L, 11.2, 11.6)) * (1 - smooth(range(L, 12.25, 12.5)));
    envelope.visible = npc.visible = nucOut > 0.002;
    envelope.material.opacity = nucOut * 0.92;
    envelope.material.depthWrite = nucOut > 0.98;
    setMaterialFade(npcMat, 0.0, nucOut);
    chainMat.opacity = 1 - smooth(range(L, 14.3, 14.6));

    // ---- ribosome assembly and translation
    const ribIn = smooth(range(L, 12.22, 12.5));
    ribo.visible = ribIn > 0.002;
    if (ribo.visible) {
      const ssuIn = smoother(range(L, 12.22, 12.5)), lsuIn = smoother(range(L, 12.66, 12.92));
      ssuHolder.position.set(0, lerp(-420, 0, ssuIn), lerp(140, 0, ssuIn));
      lsuHolder.position.set(0, lerp(250, 0, lsuIn), lerp(-60, 0, lsuIn));
      const glass = lerp(0.0, 0.62, smooth(range(L, 12.45, 12.75)));
      setMaterialFade(ssuMat, glass, ribIn * (1 - smooth(range(L, 14.35, 14.6))));
      setMaterialFade(lsuMat, lerp(0.25, glass, lsuIn), smooth(range(L, 12.45, 12.62)) * (1 - smooth(range(L, 14.35, 14.6))));
      placeTrnas(L);
    }
    moteMat.uniforms.uA.value = 1;
  }

  /** arc length (Å) along the export path where it passes through the pore; computed once */
  function poreArc() {
    let best = 0, bd = Infinity;
    for (let i = 0; i < expFrames.length; i += 2) { const d = expFrames[i].c.distanceTo(PORE); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  /** codons read after AUG (0 at stop 13, 7 at stop 14), continuous */
  function translationCodons(L) { return 7 * range(L, 13.05, 13.95); }

  const SITE = { E: v3(RA.E), P: v3(RA.P), A: v3(RA.A) };
  const trnaPose = (g, site, k) => {
    // anticodon on the codon centre, standing up toward the PTC
    g.position.copy(site).add(new THREE.Vector3(0, 6, 0));
    g.quaternion.identity();
    g.scale.setScalar(k);
  };
  function placeTrnas(L) {
    const p = translationCodons(L);
    const c = Math.floor(p), f = p - c; // during cycle c the tRNA for codon c+1 arrives
    const arrive = smooth(range(f, 0, 0.42)), trans = smoother(range(f, 0.6, 1));
    const ribIn = smooth(range(L, 12.22, 12.5)); // the initiator tRNA arrives with the small subunit
    const slots = [];
    // initiator (codon 0) and the tRNAs for codons 1..7
    for (let k = 0; k <= Math.min(7, c + 1); k++) {
      let pos, vis = 1;
      const age = c - k; // cycles since this tRNA's codon was in the A site
      if (k === 0 && p < 1e-6) { pos = SITE.P.clone().add(ssuHolder.position); vis = ribIn; }
      else if (age === -1) { pos = SITE.A.clone().add(new THREE.Vector3(60, 260, 160).multiplyScalar(1 - arrive)); vis = arrive; }
      else if (age === 0) { pos = SITE.A.clone().lerp(SITE.P, trans); }
      else if (age === 1) { pos = SITE.P.clone().lerp(SITE.E, trans); }
      else if (age === 2) { pos = SITE.E.clone().add(new THREE.Vector3(-80, 180, 120).multiplyScalar(trans)); vis = 1 - trans; }
      else continue;
      if (k === 0 && c === 0 && age === 0) pos = SITE.P.clone().lerp(SITE.E, trans); // initiator moves on in cycle 0
      slots.push({ k, pos, vis });
    }
    // initiator before any cycle has finished
    trnas.forEach((g) => (g.visible = false));
    slots.slice(-4).forEach((s, i) => {
      const g = trnas[i];
      g.visible = s.vis > 0.01;
      trnaPose(g, s.pos, Math.max(0.001, s.vis));
      // the amino acid rides on the tRNA until it joins the chain (peptide bond at f ~ 0.5)
      const joined = s.k === 0 ? p > 0.5 : (c > s.k - 1 || (c === s.k - 1 && f > 0.5));
      g.userData.aa.visible = !joined;
    });
    // chain: amino acids already joined, newest at the peptidyl-transferase centre
    const n = Math.min(MAXCHAIN, 1 + Math.floor(p + 0.5));
    const grow = p > 0 ? smooth(clamp01((p + 0.5 - Math.floor(p + 0.5)) * 3)) : 1;
    const shown = p < 0.5 ? 0 : n;
    const tl = tunnelCurve.getLength();
    for (let k = 0; k < MAXCHAIN; k++) {
      const m = new THREE.Matrix4();
      if (k >= shown) { m.makeScale(1e-5, 1e-5, 1e-5); chain.setMatrixAt(k, m); continue; }
      const along = (shown - 1 - k - (1 - grow)) * 12;
      const pt = tunnelCurve.getPointAt(Math.min(1, Math.max(0, along / tl)));
      m.compose(pt, new THREE.Quaternion(), new THREE.Vector3().setScalar(7));
      chain.setMatrixAt(k, m);
    }
    chain.instanceMatrix.needsUpdate = true;
  }

  // ------------------------------------------------------------ label anchors
  function anchor(name) {
    if (name === 'gene') return bpCentre(TSS + 12).clone().add(new THREE.Vector3(0, 10, 0));
    if (name === 'histone') return H2.clone().addScaledVector(A2.clone().normalize(), -30); // pink core, below the wraps
    if (name === 'nucleosomeDNA') return wrap2[94].clone(); // outer edge of the wrap, against the background
    if (name.startsWith('coding')) { const i = ATG + Number(name.slice(6)); const b = SEQ[i]; return atomAt(new THREE.Vector3(), F[i], theta(i), strandAtoms(tpl, 'a', b).C1, 0.7); }
    if (name.startsWith('template')) { const i = ATG + Number(name.slice(8)); const b = COMPLEMENT[SEQ[i]]; return atomAt(new THREE.Vector3(), F[i], theta(i), strandAtoms(tpl, 'b', b).C1, 0.7); }
    if (name === 'polymerase') return polToWorld(PA.body);
    if (name === 'factors') { const t = FACTORS[2]; return t.top.clone().applyQuaternion(t.mesh.quaternion).add(t.mesh.position); }
    if (name === 'factorsUp') { const t = FACTORS[0]; return t.top.clone().applyQuaternion(t.mesh.quaternion).add(t.mesh.position); }
    if (name === 'geneStart') return bpCentre(TSS).clone();
    if (name === 'rnaHead') return rnaMesh.P[0] ?? new THREE.Vector3();
    if (name === 'aheadTemplate') { const i = POL_END + 34; return atomAt(new THREE.Vector3(), F[i], theta(i), strandAtoms(tpl, 'b', COMPLEMENT[SEQ[i]]).P, 1); }
    if (name === 'rnaU') { // a U near the exit, in the coding region
      const P = rnaMesh.P; let k = CDS0 + 4; return P[k] ?? P[0];
    }
    if (name === 'rna5') return rnaMesh.P[Math.max(0, CDS0)];
    if (name === 'pore') return PORE.clone().add(new THREE.Vector3(420, 0, 380));
    if (name === 'mrnaOut') return rnaMesh.P[60] ?? rnaMesh.P[0];
    if (name === 'ribosome') return riboToWorld([110, 150, 60]);
    if (name === 'codon') return riboToWorld([0, -4, 8]);
    if (name === 'trnaP') return riboToWorld([-20, 70, 0]);
    if (name === 'trnaA') return riboToWorld([RA.codon, 50, 0]);
    if (name === 'promoter') return bpCentre(TSS - 60).clone().add(new THREE.Vector3(0, -14, 0));
    if (name === 'tata') return bpCentre(TSS - 29).clone().add(new THREE.Vector3(0, -12, 0));
    if (name === 'tbp') { const t = FACTORS[2]; return t.top.clone().applyQuaternion(t.mesh.quaternion).add(t.mesh.position); }
    if (name === 'trail') return TRAIL[0].g.position.clone().add(new THREE.Vector3(0, 40, 0));
    if (name === 'trailRna') return TRAIL[1].g.localToWorld(exitLocal.getPointAt(Math.min(1, ((TRAIL[1].at - TSS) * RISE * 0.8) / EXIT_LEN)));
    if (name === 'rnaNew') { const k = Math.max(0, Math.floor(actAt(10.85) - TSS) - 12); return rnaMesh.P[k] ?? new THREE.Vector3(); }
    if (name === 'released') return rnaMesh.P[Math.round(NRNA * 0.45)] ?? new THREE.Vector3();
    if (name === 'ssu') return riboToWorld([-90, -60, 40]).add(ssuHolder.position.clone().applyQuaternion(ribo.quaternion));
    if (name === 'lsu') return riboToWorld([80, 70, 0]).add(lsuHolder.position.clone().applyQuaternion(ribo.quaternion));
    if (name === 'psite') return riboToWorld([RA.P[0], 30, 0]);
    if (name === 'asite') return riboToWorld([RA.A[0] + 4, 36, 0]);
    if (name === 'esite') return riboToWorld([RA.E[0] - 4, 30, 0]);
    if (name === 'ptc') return riboToWorld(RA.ptc);
    if (name === 'chain') { const m = new THREE.Matrix4(); chain.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixPosition(m).applyQuaternion(ribo.quaternion).add(ribo.position); }
    return new THREE.Vector3();
  }

  return {
    scene, camera, update, anchor,
    info: { seq: SEQ, atg: ATG, mrna: MRNA, cds0: CDS0, protein: PROTEIN, aa3: AA3 },
    background(L) {
      // nucleus: deep indigo; cytoplasm (after the pore): deep teal-navy
      const cyt = smooth(range(L, 11.6, 12.4));
      return {
        inner: new THREE.Color().setRGB(lerp(0.075, 0.03, cyt), lerp(0.05, 0.07, cyt), lerp(0.12, 0.11, cyt)),
        outer: new THREE.Color().setRGB(lerp(0.01, 0.0, cyt), lerp(0.004, 0.012, cyt), lerp(0.025, 0.025, cyt)),
      };
    },
  };
}
