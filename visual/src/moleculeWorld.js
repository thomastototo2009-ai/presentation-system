// Molecule world, units = ångström. Local positions s = L - 2 (scene position L, see story.js):
//   1.34-2  dive through the crowded red-cell interior to one haemoglobin
//   2       Haemoglobin (four chains, real 2DN1 surfaces)
//   2-3     surfaces turn to glass, helices + haem revealed, fly to one haem pocket
//   3       Haem + O2
//   3-4     beta1 chain unspools into its 146 amino acids
//   4-5     one wrong amino acid: Glu6 -> Val (sickle-cell haemoglobin); then pull away (rewind)
// and, at the end of the journey (L 14.35 -> 15):
//   the new chain (Met + 146) folds into the real beta-chain fold, the initiator Met is trimmed
//   off, and the other three chains and four haems join: haemoglobin again.
import * as THREE from 'three';
import { PALETTE, moleculeMaterial, setMaterialFade, surfaceGeometry, ribbonGeometry, buildHaem } from './hemoglobin.js';
import { range, smooth, smoother, lerp, easeInOutCubic, easeOutCubic, easeInOutQuart, mulberry32, window4 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const CA_SPACING = 3.8; // Å between consecutive Cα atoms (trans peptide)

export function createMoleculeWorld({ hb, envTex, aspect }) {
  const { manifest, view } = hb;
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.fog = new THREE.FogExp2(new THREE.Color('#3b060c'), 0);
  const camera = new THREE.PerspectiveCamera(30, aspect, 2, 9000);

  // ------------------------------------------------------------ orientation
  // Stand the 2-fold (dyad) axis upright and turn the alpha1-beta1 dimer toward the audience,
  // so one alpha and one beta chain sit side by side in front (looking down the dyad would put
  // both betas in front of both alphas, by symmetry).
  const centroid = (ch) => ch.residues.reduce((a, r) => a.add(new THREE.Vector3(...r.ca)), new THREE.Vector3()).multiplyScalar(1 / ch.residues.length);
  const byRole = Object.fromEntries(manifest.chains.map((c) => [c.role, c]));
  const C = Object.fromEntries(Object.entries(byRole).map(([k, ch]) => [k, centroid(ch)]));
  const dyad = new THREE.Vector3().subVectors(C.alpha1, C.alpha2).cross(new THREE.Vector3().subVectors(C.beta1, C.beta2)).normalize();
  const dimer1 = C.alpha1.clone().add(C.beta1).multiplyScalar(0.5);
  const dimer2 = C.alpha2.clone().add(C.beta2).multiplyScalar(0.5);
  const front = dimer1.sub(dimer2).projectOnPlane(dyad).normalize();
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(dyad, front), dyad, front);
  const orient = new THREE.Quaternion().setFromRotationMatrix(basis).invert();
  // a gentle three-quarter tilt reads as 3D rather than a flat diagram
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.42, 0.0, 'YXZ'));
  const molQ = tilt.multiply(orient);
  const toWorld = (v) => new THREE.Vector3(...v).applyQuaternion(molQ);

  const molecule = new THREE.Group();
  molecule.quaternion.copy(molQ);
  scene.add(molecule);

  // ------------------------------------------------------------ chains
  const chains = {};
  for (const ch of manifest.chains) {
    const mat = moleculeMaterial(PALETTE[ch.role], { rim: ch.type === 'alpha' ? '#bfeaff' : '#e4dbff' });
    const mesh = new THREE.Mesh(surfaceGeometry(ch.surface, view), mat);
    mesh.renderOrder = 2;
    const ribbonMat = new THREE.MeshPhysicalMaterial({ color: PALETTE[ch.role].clone().lerp(new THREE.Color('#ffffff'), 0.08),
      roughness: 0.45, clearcoat: 0.4, emissive: PALETTE[ch.role], emissiveIntensity: 0.05, transparent: true });
    const ribbon = new THREE.Mesh(ribbonGeometry(ch), ribbonMat);
    ribbon.renderOrder = 1;
    molecule.add(mesh, ribbon);
    chains[ch.role] = { data: ch, mesh, mat, ribbon, ribbonMat, centroid: C[ch.role].clone().applyQuaternion(molQ) };
  }

  // ------------------------------------------------------------ whole surface (solid view)
  // One surface for the whole tetramer, coloured per vertex by chain, so neighbouring chains
  // never interpenetrate. Per-chain closed surfaces above take over for the glass reveal.
  const wholeGeo = surfaceGeometry(manifest.whole, view);
  {
    const w = view(manifest.whole.chainWeights);
    const roles = manifest.whole.chainOrder.map((id) => manifest.chains.find((c) => c.id === id).role);
    const col = new Float32Array(manifest.whole.vertexCount * 3);
    for (let v = 0; v < manifest.whole.vertexCount; v++) {
      for (let k = 0; k < 4; k++) {
        const c = PALETTE[roles[k]], wk = w[4 * v + k] / 255;
        col[3 * v] += c.r * wk; col[3 * v + 1] += c.g * wk; col[3 * v + 2] += c.b * wk;
      }
    }
    wholeGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const wholeMat = moleculeMaterial(new THREE.Color('#ffffff'), { vertexColors: true, sheenColor: new THREE.Color('#d9d6f2'), rim: '#d6e6ff' });
  const whole = new THREE.Mesh(wholeGeo, wholeMat);
  whole.renderOrder = 2;
  molecule.add(whole);

  // ------------------------------------------------------------ haems
  const haems = manifest.haems.map((h) => {
    const g = buildHaem(h);
    g.renderOrder = 1;
    molecule.add(g);
    const role = { A: 'alpha1', 'A-2': 'alpha2', B: 'beta1', 'B-2': 'beta2' }[h.chain];
    return { group: g, role, fe: toWorld(h.fe), o2: h.o2.map(toWorld), data: h };
  });
  const focusHaem = haems.find((h) => h.role === 'beta1');

  // ------------------------------------------------------------ crowd (RBC interior)
  const crowdGeo = surfaceGeometry(manifest.crowd, view, false);
  const crowdMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.66, metalness: 0, envMapIntensity: 0.28 });
  const homeDir = new THREE.Vector3(0.0, 0.08, 1).normalize();
  const HOME_DIST = 158;
  const rand = mulberry32(7);
  const crowdPts = [];
  const axisPt = new THREE.Vector3();
  for (let tries = 0; tries < 60000 && crowdPts.length < 640; tries++) {
    const z = 120 + rand() * 2900;
    const r = Math.sqrt(rand()) * 620;
    const a = rand() * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
    // keep a clear flight path, a breathing gap around the hero molecule
    const along = p.dot(homeDir);
    axisPt.copy(homeDir).multiplyScalar(along);
    const lateral = p.distanceTo(axisPt);
    if (lateral < 62 + Math.max(0, 260 - along) * 0.35) continue;
    if (p.length() < 150) continue;
    if (crowdPts.some((q) => q.distanceToSquared(p) < 92 * 92)) continue;
    crowdPts.push(p);
  }
  const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdPts.length);
  const m4 = new THREE.Matrix4();
  const tint = new THREE.Color();
  crowdPts.forEach((p, i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));
    m4.compose(p, q, new THREE.Vector3(1, 1, 1));
    crowd.setMatrixAt(i, m4);
    tint.setHSL(0.965 + rand() * 0.04, 0.7 + rand() * 0.15, 0.26 + rand() * 0.07);
    crowd.setColorAt(i, tint);
  });
  crowd.frustumCulled = false;
  scene.add(crowd);

  const heroShellMat = new THREE.MeshStandardMaterial({ color: '#c24050', roughness: 0.5, transparent: true, envMapIntensity: 0.7 });
  const heroShell = new THREE.Mesh(crowdGeo, heroShellMat);
  heroShell.quaternion.copy(molQ);
  heroShell.renderOrder = 3;
  scene.add(heroShell);

  // ------------------------------------------------------------ sequence beads (beta1)
  const beta = chains.beta1.data;
  const seq = beta.fullSequence; // 146 residues, Val1 unmodelled in the crystal
  const N = seq.length;
  const folded = [];
  const caBySeq = new Map(beta.residues.map((r) => [r.seq, r.ca]));
  for (let s = 1; s <= N; s++) {
    if (caBySeq.has(s)) folded.push(toWorld(caBySeq.get(s)));
    else folded.push(null);
  }
  // Unmodelled N-terminal residue(s): extend the chain direction by one Cα step.
  for (let i = N - 1; i >= 0; i--) if (!folded[i]) {
    const a = folded[i + 1], b = folded[i + 2];
    folded[i] = a.clone().add(a.clone().sub(b).setLength(CA_SPACING));
  }
  // Target: a gentle S-curve receding from the audience, real 3.8 Å spacing.
  const lineStart = new THREE.Vector3(-95, -6, 70);
  const line = [];
  {
    let p = lineStart.clone();
    for (let i = 0; i < N; i++) {
      line.push(p.clone());
      const u = i / (N - 1);
      const heading = -0.32 + 0.6 * smooth(u);
      const dir = new THREE.Vector3(Math.cos(heading), 0.06 * Math.sin(u * Math.PI * 2.2), Math.sin(heading)).normalize();
      p = p.addScaledVector(dir, CA_SPACING);
    }
  }
  const beadGeo = new THREE.SphereGeometry(1, 28, 18);
  const beadMat = new THREE.MeshPhysicalMaterial({ color: PALETTE.beta1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2,
    sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), emissive: PALETTE.beta1, emissiveIntensity: 0.02 });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, N);
  beads.frustumCulled = false;
  const linkGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
  const linkMat = new THREE.MeshStandardMaterial({ color: PALETTE.beta1.clone().lerp(new THREE.Color('#ffffff'), 0.35), roughness: 0.35,
    emissive: PALETTE.beta1, emissiveIntensity: 0.04 });
  const links = new THREE.InstancedMesh(linkGeo, linkMat, N - 1);
  links.frustumCulled = false;
  scene.add(beads, links);
  const beadPos = folded.map((p) => p.clone());

  // ------------------------------------------------------------ lights
  const key = new THREE.DirectionalLight('#fff1e4', 1.7); key.position.set(-160, 220, 260);
  const rim = new THREE.DirectionalLight('#9cc8ff', 2.2); rim.position.set(240, 120, -300);
  const rim2 = new THREE.DirectionalLight('#ffc8e8', 0.9); rim2.position.set(-260, -80, -200);
  const fill = new THREE.HemisphereLight('#2c3a5c', '#07040c', 0.35);
  scene.add(key, rim, rim2, fill);
  const crowdLight = new THREE.PointLight('#ff8a7a', 0, 0, 2);
  scene.add(crowdLight);

  // ------------------------------------------------------------ label anchors
  // pick a surface point on the chain's outer silhouette, toward `dir` (world space), so the
  // label text can sit outside the molecule
  function surfaceAnchor(role, dir) {
    const ch = chains[role];
    const pos = ch.mesh.geometry.attributes.position;
    const nrm = ch.mesh.geometry.attributes.normal;
    const out = dir.clone().normalize();
    let best = -Infinity, bestV = new THREE.Vector3();
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      v.fromBufferAttribute(pos, i).applyQuaternion(molQ);
      n.fromBufferAttribute(nrm, i).applyQuaternion(molQ);
      if (n.z < 0.25) continue; // must face the audience
      const score = v.dot(out);
      if (score > best) { best = score; bestV = v.clone(); }
    }
    return bestV;
  }
  const anchors = {
    alpha: surfaceAnchor('alpha1', new THREE.Vector3(-1, -0.55, 0.25)),
    beta: surfaceAnchor('beta1', new THREE.Vector3(0.85, 0.8, 0.25)),
    fe: focusHaem.fe,
    // haemRing and o2 are chosen below, once the close-up camera direction is known
  };

  // camera poses (world coords)
  const HOME_POS = homeDir.clone().multiplyScalar(HOME_DIST);
  const HOME_TGT = new THREE.Vector3(-9, -3, 0); // molecule sits right of centre, title bottom-left
  const haemOut = focusHaem.fe.clone().sub(chains.beta1.centroid).normalize();
  // look at the porphyrin from its distal (O2) face, tilted ~35 deg toward the pocket opening,
  // so the ring reads as a disc with iron at its centre and O2 standing off it
  const N4 = ['NA', 'NB', 'NC', 'ND'].map((n) => toWorld(focusHaem.data.atoms.find((a) => a.name === n).p));
  const haemNormal = new THREE.Vector3().crossVectors(N4[0].clone().sub(N4[2]), N4[1].clone().sub(N4[3])).normalize();
  const o2Mid = focusHaem.o2[0].clone().lerp(focusHaem.o2[1], 0.5);
  if (haemNormal.dot(o2Mid.clone().sub(focusHaem.fe)) < 0) haemNormal.negate();
  const HAEM_DIR = haemNormal.clone().add(haemOut.clone().multiplyScalar(0.7)).normalize();
  const HAEM_TGT = focusHaem.fe.clone();
  const HAEM_POS = HAEM_TGT.clone().addScaledVector(HAEM_DIR, 52);
  // spread the three close-up labels: Haem on the ring's outer rim (lower-left on screen),
  // O2 on its terminal oxygen, Fe at the centre
  {
    const right = new THREE.Vector3(0, 1, 0).cross(HAEM_DIR).normalize();
    const upv = HAEM_DIR.clone().cross(right).normalize();
    const want = right.clone().multiplyScalar(-0.75).addScaledVector(upv, -0.65);
    let best = -Infinity;
    for (const a of focusHaem.data.atoms) {
      if (a.el !== 'C' || !/^C[1-4][A-D]$|^CH[A-D]$/.test(a.name)) continue; // porphyrin ring carbons
      const score = toWorld(a.p).sub(focusHaem.fe).dot(want);
      if (score > best) { best = score; anchors.haemRing = toWorld(a.p); }
    }
    const [oa, ob] = focusHaem.o2;
    anchors.o2 = oa.distanceTo(focusHaem.fe) > ob.distanceTo(focusHaem.fe) ? oa.clone() : ob.clone();
  }
  // solved numerically: residue 1 at ~(17%, 56%) of the frame, residue 6 at ~(36%, 50%),
  // residue 146 receding to ~(90%, 30%)
  const SEQ_TGT = new THREE.Vector3(141, -32, -28);
  const SEQ_POS = new THREE.Vector3(-119, -1, 92);

  // between the haem close-up and the sequence: pull back to frame the whole beta1 chain and
  // the start of the line it unspools into
  const BETA_VIEW_TGT = chains.beta1.centroid.clone().lerp(lineStart, 0.45);
  const BETA_VIEW_POS = BETA_VIEW_TGT.clone().add(new THREE.Vector3(-40, 70, 230));
  const bezier = (out, a, c, b, t) => out.copy(a).multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(b, t * t);
  const tmpPos = new THREE.Vector3(), tmpTgt = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const qTmp = new THREE.Quaternion(), sTmp = new THREE.Vector3();

  // ------------------------------------------------------------ sickle highlight + Met (folding)
  const SICKLE = new THREE.Color('#ffb02e');
  const sickleMat = new THREE.MeshPhysicalMaterial({ color: SICKLE, roughness: 0.25, clearcoat: 1, emissive: SICKLE, emissiveIntensity: 0.35, transparent: true });
  const sickleBead = new THREE.Mesh(beadGeo, sickleMat);
  scene.add(sickleBead);
  const metBead = new THREE.Mesh(beadGeo, beadMat);
  scene.add(metBead);
  const metLine = line[0].clone().add(line[0].clone().sub(line[1]).setLength(CA_SPACING));
  const metFolded = folded[0].clone().add(folded[0].clone().sub(folded[1]).setLength(CA_SPACING));
  // where the other chains come from as the tetramer assembles (molecule-local directions)
  const localCentroid = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v.clone()]));
  const foldKeys = keyPath([
    { L: 14.35, pos: SEQ_POS.clone().add(new THREE.Vector3(-30, 10, 40)), tgt: SEQ_TGT.clone() },
    { L: 14.72, pos: BETA_VIEW_TGT.clone().add(new THREE.Vector3(-30, 50, 170)), tgt: BETA_VIEW_TGT.clone().lerp(HOME_TGT, 0.5) },
    { L: 15, stop: true, pos: HOME_POS.clone(), tgt: HOME_TGT.clone() },
  ]);

  /** public entry: scene position L */
  function update(t, L, user) {
    if (L >= 14) { updateFold(t, L, user); return; }
    updateMain(t, Math.min(5.4, Math.max(1.34, L - 2)), user);
  }

  // ------------------------------------------------------------ per-frame
  function updateMain(t, s, user) {
    // ---- camera path
    if (s < 2) {
      const u = range(s, 1.34, 2);
      const e = easeOutCubic(u);
      const dist = lerp(3000, HOME_DIST, e);
      tmpPos.copy(homeDir).multiplyScalar(dist);
      // slow organic drift during the dive, settling to zero on arrival
      const sway = (1 - e) * (1 - e);
      tmpPos.x += Math.sin(u * 5.0) * 70 * sway;
      tmpPos.y += Math.cos(u * 3.7) * 45 * sway;
      tmpTgt.copy(HOME_TGT).addScaledVector(homeDir, (1 - e) * 600);
    } else if (s < 3) {
      const e = easeInOutCubic(range(s, 2.05, 2.95));
      tmpPos.lerpVectors(HOME_POS, HAEM_POS, e);
      // arc outward so the move feels flown, not slid
      tmpPos.addScaledVector(homeDir, Math.sin(e * Math.PI) * 40);
      tmpTgt.lerpVectors(HOME_TGT, HAEM_TGT, easeInOutCubic(range(s, 2.0, 2.8)));
    } else {
      // quadratic Bezier through a "whole beta chain" view, so the unspooling stays in shot
      const e = easeInOutCubic(range(s, 3.02, 4));
      bezier(tmpPos, HAEM_POS, BETA_VIEW_POS, SEQ_POS, e);
      bezier(tmpTgt, HAEM_TGT, BETA_VIEW_TGT, SEQ_TGT, easeInOutCubic(range(s, 3.0, 3.92)));
      // sickle: lean in toward position 6; then pull away fast (the rewind to bone marrow)
      const lean = easeInOutCubic(range(s, 4.05, 4.9)) * (1 - easeInOutCubic(range(s, 5.0, 5.3)));
      tmpPos.lerp(beadPos[5], lean * 0.24);
      tmpTgt.lerp(beadPos[5], lean * 0.38);
      const away = easeInOutCubic(range(s, 5.0, 5.35));
      tmpPos.addScaledVector(tmpPos.clone().sub(tmpTgt).normalize(), away * 900);
    }
    poseCamera(camera, tmpPos, tmpTgt, user, up);

    // ---- crowd + haze
    const crowdVis = 1 - smooth(range(s, 1.78, 1.98));
    crowd.visible = crowdVis > 0.001 && s < 2.05;
    crowdMat.color.setScalar(crowdVis);
    const haze = 1 - smooth(range(s, 1.62, 1.96));
    scene.fog.density = 0.00105 * haze;
    scene.fog.color.setRGB(0.23 * haze, 0.025 * haze, 0.045 * haze);
    crowdLight.position.copy(camera.position);
    crowdLight.intensity = 6e4 * haze;
    heroShell.visible = s < 2.02;
    setShellFade(1 - smooth(range(s, 1.8, 1.97)));

    // ---- chains: solid -> glass -> sequence
    const detailIn = smooth(range(s, 1.8, 1.97));
    const wholeFade = detailIn * (1 - smooth(range(s, 2.1, 2.32)));
    const chainsIn = smooth(range(s, 2.08, 2.3));
    whole.visible = wholeFade > 0.002 && s > 1.75;
    setMaterialFade(wholeMat, 0, wholeFade);
    const glass = smooth(range(s, 2.12, 2.7));
    const focusOnly = smooth(range(s, 2.55, 2.95)); // calm everything but the beta1 haem
    const othersOut = 1 - smooth(range(s, 3.02, 3.32));
    const betaOut = 1 - smooth(range(s, 3.1, 3.42));
    for (const [role, ch] of Object.entries(chains)) {
      const isFocus = role === 'beta1';
      const fade = chainsIn * (isFocus ? betaOut : othersOut);
      ch.mesh.visible = fade > 0.002 && s > 1.75 && (isFocus || focusOnly < 0.999);
      const u = ch.mat.userData.uniforms;
      u.uGlassMin.value = isFocus ? 0.05 : 0.0;
      u.uRim.value = lerp(0.22, isFocus ? 0.2 : 0.14, glass);
      // non-focus surfaces leave entirely at the close-up (overdraw cost); their backbones stay as context
      setMaterialFade(ch.mat, glass, fade * (isFocus ? lerp(1, lerp(0.45, 0.3, focusOnly), glass) : lerp(1, 0.13, glass) * (1 - focusOnly)));
      const rib = glass * (isFocus ? betaOut : othersOut) * (isFocus ? 1 : 0.1 + 0.1 * (1 - focusOnly));
      ch.ribbon.visible = rib > 0.002;
      ch.ribbonMat.opacity = rib;
      ch.ribbonMat.depthWrite = rib > 0.95;
    }
    // ---- haems
    const haemGlow = window4(s, 2.25, 2.75, 3.0, 3.3);
    for (const h of haems) {
      const isFocus = h === focusHaem;
      const vis = detailIn * (isFocus ? 1 - smooth(range(s, 3.08, 3.32)) : othersOut);
      h.group.visible = vis > 0.002 && s > 1.75;
      h.group.scale.setScalar(Math.max(0.001, vis));
      const { ringMat, ironMat, oxyMat } = h.group.userData;
      const dimOthers = isFocus ? 1 : 1 - 0.7 * focusOnly;
      ringMat.color.copy(PALETTE.haem).multiplyScalar(dimOthers);
      ringMat.emissiveIntensity = (0.2 + haemGlow * (isFocus ? 1.2 : 0.6)) * dimOthers;
      ironMat.emissiveIntensity = (0.25 + haemGlow * (isFocus ? 0.55 : 0.3)) * dimOthers;
      oxyMat.emissiveIntensity = (0.2 + haemGlow * (isFocus ? 0.45 : 0.2)) * dimOthers;
    }
    for (const ch of Object.values(chains)) { ch.ribbon.position.set(0, 0, 0); ch.mesh.position.set(0, 0, 0); }
    // haem group scaling must stay centred on its own atoms
    for (const h of haems) {
      const sc = h.group.scale.x;
      const fe = new THREE.Vector3(...h.data.fe);
      h.group.position.copy(fe).multiplyScalar(1 - sc);
    }

    // ---- beads: appear on the backbone, then unspool N -> C
    const beadIn = smooth(range(s, 3.12, 3.4));
    const unspool = range(s, 3.3, 3.97);
    beads.visible = links.visible = beadIn > 0.002;
    if (beads.visible) {
      for (let i = 0; i < N; i++) {
        const start = (i / N) * 0.58;
        const p = smoother(range(unspool, start, start + 0.42));
        const lift = Math.sin(p * Math.PI) * 14;
        beadPos[i].lerpVectors(folded[i], line[i], p);
        beadPos[i].y += lift;
        // Val1 is not resolved in the crystal: it only appears once the chain is laid out
        const unresolved = !caBySeq.has(i + 1);
        const r = 1.55 * beadIn * (unresolved ? smooth(range(p, 0.2, 0.7)) : 1);
        m4.compose(beadPos[i], qTmp.identity(), sTmp.setScalar(Math.max(r, 1e-4)));
        beads.setMatrixAt(i, m4);
      }
      for (let i = 0; i < N - 1; i++) {
        const a = beadPos[i], b = beadPos[i + 1];
        const d = b.clone().sub(a);
        const len = d.length();
        const q = qTmp.setFromUnitVectors(up, d.divideScalar(len || 1));
        const rr = 0.42 * beadIn;
        m4.compose(a.clone().add(b).multiplyScalar(0.5), q, sTmp.set(rr, len, rr));
        links.setMatrixAt(i, m4);
      }
      beads.instanceMatrix.needsUpdate = true;
      links.instanceMatrix.needsUpdate = true;
    }
    const sick = smooth(range(s, 4.15, 4.55)) * (1 - smooth(range(s, 5.0, 5.25)));
    sickleBead.visible = sick > 0.002;
    sickleBead.position.copy(beadPos[5]);
    sickleBead.scale.setScalar(1.55 * (1 + 0.28 * sick + 0.06 * Math.sin(t * 3) * sick));
    sickleMat.opacity = sick;
    metBead.visible = false;
  }

  function updateFold(t, L, user) {
    foldKeys(Math.min(15, Math.max(14.35, L)), tmpPos, tmpTgt);
    poseCamera(camera, tmpPos, tmpTgt, user, up);
    crowd.visible = false; heroShell.visible = false; sickleBead.visible = false;
    scene.fog.density = 0; crowdLight.intensity = 0;
    const fold = range(L, 14.38, 14.8);
    const assemble = smoother(range(L, 14.62, 14.9));
    const solid = smooth(range(L, 14.8, 14.98));
    // beads: line -> real beta-chain fold (C-terminal end first, as it leaves the ribosome last)
    const beadIn = 1 - smooth(range(L, 14.86, 14.97));
    beads.visible = links.visible = beadIn > 0.002;
    for (let i = 0; i < N; i++) {
      const start = (1 - i / N) * 0.45;
      const p = smoother(range(fold, start, start + 0.55));
      beadPos[i].lerpVectors(line[i], folded[i], p);
      beadPos[i].y += Math.sin(p * Math.PI) * 10;
      m4.compose(beadPos[i], qTmp.identity(), sTmp.setScalar(1.55 * beadIn));
      beads.setMatrixAt(i, m4);
    }
    for (let i = 0; i < N - 1; i++) {
      const a = beadPos[i], b = beadPos[i + 1];
      const d = b.clone().sub(a); const len = d.length();
      m4.compose(a.clone().add(b).multiplyScalar(0.5), qTmp.setFromUnitVectors(up, d.divideScalar(len || 1)), sTmp.set(0.42 * beadIn, len, 0.42 * beadIn));
      links.setMatrixAt(i, m4);
    }
    beads.instanceMatrix.needsUpdate = true; links.instanceMatrix.needsUpdate = true;
    // initiator Met: rides at the N-terminus, then is trimmed off and drifts away
    const trim = smooth(range(L, 14.55, 14.75));
    metBead.visible = trim < 0.999 && L < 14.8;
    metBead.position.lerpVectors(metLine, metFolded, smoother(range(fold, 0.45, 1))).add(new THREE.Vector3(-14, 18, 10).multiplyScalar(trim));
    metBead.scale.setScalar(1.55 * (1 - trim));
    // ribbons: beta1 forms in place, the other three chains arrive
    for (const [role, ch] of Object.entries(chains)) {
      const isFocus = role === 'beta1';
      const k = isFocus ? smooth(range(L, 14.68, 14.82)) : assemble;
      const off = isFocus ? 0 : (1 - assemble) * 70;
      const dir = localCentroid[role].clone().normalize();
      ch.ribbon.position.copy(dir).multiplyScalar(off);
      ch.mesh.position.copy(ch.ribbon.position);
      const rib = k * (1 - solid);
      ch.ribbon.visible = rib > 0.002;
      ch.ribbonMat.opacity = rib;
      ch.ribbonMat.depthWrite = rib > 0.95;
      ch.mesh.visible = false;
    }
    whole.visible = solid > 0.002;
    setMaterialFade(wholeMat, 0, solid);
    for (const h of haems) {
      const role = h.role;
      const off = role === 'beta1' ? 0 : (1 - assemble) * 70;
      const vis = smooth(range(L, 14.66, 14.86));
      h.group.visible = vis > 0.002;
      h.group.scale.setScalar(Math.max(0.001, vis));
      const fe = new THREE.Vector3(...h.data.fe);
      h.group.position.copy(fe).multiplyScalar(1 - vis).add(localCentroid[role].clone().normalize().multiplyScalar(off));
      const { ringMat, ironMat, oxyMat } = h.group.userData;
      ringMat.color.copy(PALETTE.haem); ringMat.emissiveIntensity = 0.2; ironMat.emissiveIntensity = 0.25; oxyMat.emissiveIntensity = 0.2;
    }
  }

  function setShellFade(f) {
    heroShellMat.opacity = f;
    heroShellMat.depthWrite = f > 0.98;
    heroShellMat.color.set('#c24050').multiplyScalar(lerp(1, 0.6, 1 - f));
  }

  /** World-space label anchors (positions follow the molecule's scripted pose). */
  function anchor(name) {
    if (name.startsWith('bead')) return beadPos[Number(name.slice(4))];
    if (name === 'met') return metBead.position;
    return anchors[name];
  }

  return {
    scene, camera, update, anchor, sequence: seq, unmodelled: beta.unmodelledResidues,
    debug: { haems, chains, focusHaem },
    background(L) {
      // Navy-black stage once the molecule is isolated; crimson haze during the dive.
      const s = L >= 14 ? 9 : L - 2;
      const haze = 1 - smooth(range(s, 1.62, 1.96));
      return {
        inner: new THREE.Color().setRGB(lerp(0.028, 0.23, haze), lerp(0.04, 0.025, haze), lerp(0.075, 0.045, haze)),
        outer: new THREE.Color().setRGB(lerp(0.0, 0.12, haze), lerp(0.0, 0.01, haze), lerp(0.004, 0.02, haze)),
      };
    },
  };
}
