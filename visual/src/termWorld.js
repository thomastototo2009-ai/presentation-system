// Termination world, units = ångström. The end of translation (local scene positions):
//   0.3-1  the ribosome reaches the end of the beta-globin message: CAC (His 146) in the P site,
//          the stop codon UAA in the A site. No tRNA matches a stop codon; a release factor (a
//          protein shaped like a tRNA) binds the A site instead
//   1      Stop codon
//   1-2    the finished chain is cut free and leaves the exit tunnel; the tRNA and the release
//          factor leave; the two subunits separate, ready to start on another mRNA
//   2      Release and recycling
//   2-3    pull back: one mRNA read by several ribosomes at once
//   3      Polysome (chains are longer on ribosomes that started earlier, nearer the 3' end)
// mRNA: the real end of the HBB message (NM_000518.5): ...AAG UAU CAC UAA, then the 3' UTR.
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade, surfaceGeometry, PALETTE } from './hemoglobin.js';
import { NucleicMesh, BASE_COLORS, PURINE, framesAlong, atomAt, strandAtoms } from './dna.js';
import { range, smooth, smoother, lerp, mulberry32, window4 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';
import { NANO_COLORS } from './nanoWorld.js';
import { dotTexture } from './griffithWorld.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

export function createTermWorld({ nano, envTex, aspect }) {
  const { dna, machines, view } = nano;
  const M = machines.machines;
  const tpl = dna.template;
  const RA = M.ribosome.anchors, TR = M.trna.anchors;
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 2, 40000);
  const rand = mulberry32(31);

  const ssuGeo = surfaceGeometry(M.ssu.surface, view), lsuGeo = surfaceGeometry(M.lsu.surface, view), trnaGeo = surfaceGeometry(M.trna.surface, view);
  const ssuMat = moleculeMaterial(NANO_COLORS.ssu, { rim: '#d9f6ff', env: 0.6, glassMin: 0.06 });
  const lsuMat = moleculeMaterial(NANO_COLORS.lsu, { rim: '#e1e6ff', env: 0.6, glassMin: 0.06 });
  const trnaMat = moleculeMaterial(NANO_COLORS.trna, { rim: '#ffe6cc', env: 0.6 });
  const rfMat = moleculeMaterial(NANO_COLORS.factor, { rim: '#d6fff0', env: 0.6 });
  const aaMat = new THREE.MeshPhysicalMaterial({ color: PALETTE.beta1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2,
    emissive: PALETTE.beta1, emissiveIntensity: 0.6, transparent: true, depthTest: false });

  // ------------------------------------------------------------ one ribosome at the stop codon
  const ribo = new THREE.Group();
  const ssu = new THREE.Mesh(ssuGeo, ssuMat), lsu = new THREE.Mesh(lsuGeo, lsuMat);
  ssu.renderOrder = lsu.renderOrder = 3;
  ribo.add(ssu, lsu);
  scene.add(ribo);
  // mRNA along local x (3' toward +x): codon k (k = 0 is the P-site codon CAC) centred at x = 19 k
  const MSEQ = 'GGCUAAUGCCCUGGCCCACAAGUAUCACUAAGCUCGCUUUCUUGCUGUCCAAUUUCUAUUAAAGG';
  const P_CODON = MSEQ.indexOf('CACUAA'); // first nt of CAC
  const NM = MSEQ.length, NT = 19 / 3;
  const mCurve = new THREE.CatmullRomCurve3([v(-(P_CODON + 1) * NT - 40, -6, 30), v(-(P_CODON + 1) * NT, -4, 0), v(0, -4, 0), v((NM - P_CODON) * NT, -4, 0), v((NM - P_CODON) * NT + 60, -20, -30)]);
  const startArc = (() => { // arc length where x = -(P_CODON + 1) NT
    const n = 2000; for (let i = 0; i <= n; i++) if (mCurve.getPointAt(i / n).x >= -(P_CODON + 1) * NT) return (i / n) * mCurve.getLength(); return 40;
  })();
  const mF = framesAlong(mCurve, Array.from({ length: NM }, (_, i) => startArc + (i + 0.5) * NT), v(0, 1, 0));
  const mrna = new NucleicMesh(NM, { backbone: '#ffb3dc', backboneRadius: 2 });
  for (let i = 0; i < NM; i++) {
    const b = MSEQ[i], s = strandAtoms(tpl, 'a', b), th = i * 0.6;
    mrna.set(i, atomAt(new THREE.Vector3(), mF[i], th, s.P, 0.8), atomAt(new THREE.Vector3(), mF[i], th, s.C1, 0.8), atomAt(new THREE.Vector3(), mF[i], th, s.edge, 0.8), mF[i].T, BASE_COLORS[b], 1, PURINE[b]);
  }
  mrna.commit();
  ribo.add(mrna.group);
  const ptrna = new THREE.Mesh(trnaGeo, trnaMat);
  ptrna.position.copy(v(...RA.P)).add(v(0, 6, 0));
  ribo.add(ptrna);
  const rf = new THREE.Mesh(trnaGeo, rfMat); // release factor: a protein that mimics a tRNA's shape
  ribo.add(rf);
  // the finished chain: 146 amino acids (drawn as 40 beads), from the PTC down the exit tunnel
  const NCH = 40;
  const chain = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), aaMat, NCH);
  chain.frustumCulled = false; chain.renderOrder = 6;
  ribo.add(chain);
  const tunnel = new THREE.CatmullRomCurve3([v(...RA.ptc), v(...RA.ptc).lerp(v(...RA.tunnelExit), 0.5), v(...RA.tunnelExit),
    v(...RA.tunnelExit).add(v(30, 60, -40)), v(...RA.tunnelExit).add(v(-20, 120, -90)), v(...RA.tunnelExit).add(v(40, 170, -150)),
    v(...RA.tunnelExit).add(v(10, 230, -170)), v(...RA.tunnelExit).add(v(-50, 260, -130))]);
  const TL = tunnel.getLength();

  // ------------------------------------------------------------ polysome
  const POLY = v(2600, 400, -600);
  const polyCurve = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, k) => {
    const t = k / 11, a = t * Math.PI * 1.7 - 0.6;
    return v(-1500 + t * 3000, Math.sin(a) * 420, Math.cos(a) * 380).add(POLY);
  }));
  const polyMat = new THREE.MeshPhysicalMaterial({ color: '#ffb3dc', roughness: 0.35, clearcoat: 0.6, emissive: '#7a2a5c', emissiveIntensity: 0.35, transparent: true });
  const polyRna = new THREE.Mesh(new THREE.TubeGeometry(polyCurve, 300, 9, 8), polyMat);
  scene.add(polyRna);
  const pssuMat = moleculeMaterial(NANO_COLORS.ssu, { rim: '#d9f6ff', env: 0.6 }), plsuMat = moleculeMaterial(NANO_COLORS.lsu, { rim: '#e1e6ff', env: 0.6 });
  const pchainMat = new THREE.MeshPhysicalMaterial({ color: PALETTE.beta1, roughness: 0.3, clearcoat: 1, emissive: PALETTE.beta1, emissiveIntensity: 0.45, transparent: true });
  const POLY_T = [0.12, 0.27, 0.42, 0.57, 0.72, 0.87];
  const polys = POLY_T.map((t, k) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(ssuGeo, pssuMat), new THREE.Mesh(lsuGeo, plsuMat));
    const c = polyCurve.getPointAt(t), T = polyCurve.getTangentAt(t);
    g.position.copy(c);
    // local x along the mRNA (3' ahead), local y away from the spiral's axis
    const out = c.clone().sub(POLY); out.x = 0; out.normalize();
    const y = out.sub(T.clone().multiplyScalar(out.dot(T))).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, y, new THREE.Vector3().crossVectors(T, y)));
    g.translateY(10);
    scene.add(g);
    // its chain: longer the further it has read (nearer the 3' end)
    const len = 40 + t * 520;
    const pts = [v(...RA.tunnelExit)];
    for (let j = 1; j <= 8; j++) pts.push(v(...RA.tunnelExit).add(v(Math.sin(j * 1.7 + k) * 40 * (j / 8), (len * j) / 8, Math.cos(j * 1.3 + k) * 40 * (j / 8) - j * 10)));
    const ch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 8, 8), pchainMat);
    g.add(ch);
    return { g, t };
  });

  // ------------------------------------------------------------ motes, lights
  const MOTES = 900;
  const mp = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) { mp[3 * i] = -2000 + rand() * 7000; mp[3 * i + 1] = -1500 + rand() * 3500; mp[3 * i + 2] = -3000 + rand() * 3500; }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  scene.add(new THREE.Points(mg, new THREE.PointsMaterial({ color: '#8fd0ff', size: 10, map: dotTexture(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })));
  const key = new THREE.DirectionalLight('#fff1e4', 1.6); key.position.set(-400, 900, 700);
  const rim = new THREE.DirectionalLight('#9cc8ff', 2.0); rim.position.set(700, 300, -900);
  scene.add(key, rim, new THREE.HemisphereLight('#2c3a5c', '#07040c', 0.4));

  const keys = keyPath([
    { L: 0.2, pos: v(-200, 380, 1100), tgt: v(0, 120, -40) },
    { L: 1, stop: true, pos: v(40, 130, 560), tgt: v(10, 58, 0) },
    { L: 2, stop: true, pos: v(-40, 160, 1750), tgt: v(20, 70, -60) },
    { L: 3, stop: true, pos: POLY.clone().add(v(-300, 900, 4300)), tgt: POLY.clone().add(v(0, 120, 0)) },
    { L: 3.5, pos: POLY.clone().add(v(-200, 600, 3200)), tgt: POLY.clone().add(v(0, 120, 0)) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();

  function update(time, L, user) {
    keys(Math.max(0.2, Math.min(3.5, L)), camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user);
    const single = 1 - smooth(range(L, 2.3, 2.7));
    const rfIn = smoother(range(L, 0.5, 0.92));
    const cut = smoother(range(L, 1.08, 1.5));      // chain leaves the tunnel
    const leave = smoother(range(L, 1.35, 1.7));    // tRNA and release factor leave
    const split = smoother(range(L, 1.5, 1.92));    // subunits separate
    ribo.visible = single > 0.002;
    if (ribo.visible) {
      ssu.position.set(lerp(0, -70, split), lerp(0, -110, split), lerp(0, 60, split));
      lsu.position.set(lerp(0, 70, split), lerp(0, 150, split), lerp(0, -80, split));
      const glass = 0.6 * (1 - split * 0.7);
      setMaterialFade(ssuMat, glass, single); setMaterialFade(lsuMat, glass, single);
      mrna.setOpacity(single);
      mrna.group.position.y = -split * 40;
      ptrna.position.copy(v(...RA.P)).add(v(0, 6, 0)).add(v(-60, 220, 140).multiplyScalar(leave));
      setMaterialFade(trnaMat, 0, (1 - leave) * single);
      rf.position.copy(v(...RA.A)).add(v(0, 6, 0)).add(v(70, 280, 180).multiplyScalar(1 - rfIn)).add(v(90, 240, 160).multiplyScalar(leave));
      rf.visible = rfIn > 0.002 && leave < 0.999;
      setMaterialFade(rfMat, 0, Math.min(rfIn * 1.5, 1) * (1 - leave) * single);
      aaMat.opacity = single * (1 - smooth(range(L, 2.15, 2.5)));
      for (let k = 0; k < NCH; k++) {
        // bead 0 at the PTC (joined to the P-site tRNA), then down the tunnel and out
        const along = k * 13 + cut * 420;
        const u = Math.min(1, along / TL);
        p.copy(tunnel.getPointAt(u));
        if (along > TL) p.add(v(Math.sin(k) * 20, along - TL, -(along - TL) * 0.4));
        p.y += Math.sin(time * 0.8 + k * 0.4) * 1.5;
        m4.compose(p, q0, sc.setScalar(6.5));
        chain.setMatrixAt(k, m4);
      }
      chain.instanceMatrix.needsUpdate = true;
    }
    const polyVis = smooth(range(L, 2.25, 2.75));
    polyRna.visible = polyVis > 0.002;
    polyMat.opacity = polyVis; pchainMat.opacity = polyVis;
    setMaterialFade(pssuMat, 0, polyVis); setMaterialFade(plsuMat, 0, polyVis);
    for (const o of polys) { o.g.visible = polyVis > 0.002; }
  }

  function anchor(name) {
    const r = (x, y, z) => v(x, y, z).applyMatrix4(ribo.matrixWorld);
    ribo.updateMatrixWorld();
    switch (name) {
      case 'stop': return r(RA.A[0] + 4, -10, 6);
      case 'pcodon': return r(RA.P[0], -10, 6);
      case 'rf': return rf.position.clone().add(v(-20, 60, 0)).applyMatrix4(ribo.matrixWorld);
      case 'ptrna': return ptrna.position.clone().add(v(-30, 62, 0)).applyMatrix4(ribo.matrixWorld);
      case 'chain': { chain.getMatrixAt(30, m4); return new THREE.Vector3().setFromMatrixPosition(m4).applyMatrix4(ribo.matrixWorld); }
      case 'lsu': return lsu.position.clone().add(v(60, 150, 0)).applyMatrix4(ribo.matrixWorld);
      case 'ssu': return ssu.position.clone().add(v(80, -60, 40)).applyMatrix4(ribo.matrixWorld);
      case 'poly5': return polyCurve.getPointAt(0.01);
      case 'poly3': return polyCurve.getPointAt(0.99);
      case 'polyRibo': return polys[1].g.position.clone();
      case 'polyChain': return polys[5].g.localToWorld(v(...RA.tunnelExit).add(v(0, 360, 0)));
      default: return new THREE.Vector3();
    }
  }

  return {
    scene, camera, update, anchor,
    background() { return { inner: new THREE.Color().setRGB(0.03, 0.07, 0.11), outer: new THREE.Color().setRGB(0.0, 0.012, 0.025) }; },
    bloomTrim: () => -0.1,
  };
}
