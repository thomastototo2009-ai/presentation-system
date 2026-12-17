// Griffith world, units = micrometres. The opening hook before the DNA (local scene positions):
//   0.1-1  pneumococci in culture: smooth S cells with a capsule (they killed mice) and rough R cells
//          without one (harmless)
//   1      Griffith, 1928: the two strains
//   1-2    the S cells are heat-killed and break open; their contents drift among live R cells, and
//          some R cells now make a capsule: they have become S
//   2      Dead S + live R: mice injected with the mix died, and live S bacteria were recovered
//   3      What passed across? (Griffith's "transforming principle"; identified as DNA by Avery,
//          MacLeod and McCarty in 1944, confirmed by Hershey and Chase in 1952)
// Pneumococci are lancet-shaped pairs (diplococci) about 1 µm long; the capsule is polysaccharide.
// Stylised shapes made here; no mice are drawn (the captions say what happened to them).
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade } from './hemoglobin.js';
import { range, smooth, smoother, lerp, mulberry32, window4 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** soft round sprite for ambient particles (PointsMaterial draws squares otherwise) */
export function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** One lobe of a diplococcus: a slightly pointed ellipsoid; rough = bumpy surface (R strain). */
function lobeGeometry(rough, seed) {
  const g = new THREE.SphereGeometry(0.5, 48, 32);
  const p = g.attributes.position;
  const rand = mulberry32(seed);
  const bumps = Array.from({ length: 22 }, () => [v(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), 0.03 + rand() * 0.05]);
  const n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    n.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    // lancet: elongated along y and drawn to a point at the outer end (+y)
    let r = 0.5;
    if (rough) for (const [d, a] of bumps) r += a * Math.max(0, n.dot(d) - 0.82) / 0.18;
    const y = n.y * 0.62 * (1 + 0.16 * Math.max(0, n.y)); // half-length 0.62-0.72 µm: lancet-shaped
    const squeeze = 1 - 0.3 * Math.max(0, n.y) ** 2;
    p.setXYZ(i, n.x * r * squeeze, y * (r / 0.5), n.z * r * squeeze);
  }
  g.computeVertexNormals();
  return g;
}

export function createGriffithWorld({ envTex, aspect }) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.05, 400);

  const smoothGeo = lobeGeometry(false, 1), roughGeo = lobeGeometry(true, 7);
  const capsuleGeo = new THREE.SphereGeometry(1, 48, 32);
  const S_COL = new THREE.Color('#ff7f8e'), R_COL = new THREE.Color('#9d8fd8'), DEAD = new THREE.Color('#7d7480');
  const rand = mulberry32(11);

  /** a diplococcus: two lobes end to end, an optional capsule around the pair */
  function makeCell(kind, pos, i) {
    const g = new THREE.Group();
    const col = kind === 'S' ? S_COL.clone() : R_COL.clone();
    const smoothMat = moleculeMaterial(col, { rim: '#ffe3ea', env: 0.6, hasAo: false, roughness: 0.42, clearcoat: 0.6 });
    const roughMat = moleculeMaterial(R_COL.clone(), { rim: '#e2dcff', env: 0.5, hasAo: false, roughness: 0.75, clearcoat: 0.1 });
    const lobes = [];
    for (const s of [1, -1]) {
      const sm = new THREE.Mesh(smoothGeo, smoothMat), ro = new THREE.Mesh(roughGeo, roughMat);
      for (const m of [sm, ro]) { m.position.y = s * 0.56; m.scale.y = s; g.add(m); }
      lobes.push(sm, ro);
    }
    const capMat = moleculeMaterial(new THREE.Color('#9ee7ff'), { rim: '#e6fbff', env: 0.7, hasAo: false, glassMin: 0.04, rimStrength: 0.5 });
    const cap = new THREE.Mesh(capsuleGeo, capMat);
    cap.scale.set(0.8, 1.42, 0.8);
    cap.renderOrder = 4;
    g.add(cap);
    g.position.copy(pos);
    g.rotation.set(rand() * 2 - 1, rand() * 6.28, rand() * 1.4 - 0.7);
    scene.add(g);
    return { kind, g, smoothMat, roughMat, capMat, cap, lobes, base: pos.clone(), phase: rand() * 6.28, spin: rand() - 0.5, i };
  }

  // S cluster on the left, R cluster on the right
  const S_C = v(-4.3, 0, 0), R_C = v(4.3, 0, 0);
  const place = (c, n, spread) => Array.from({ length: n }, (_, k) => {
    const a = k * 2.399 + 0.3, r = spread * Math.sqrt((k + 0.5) / n);
    return c.clone().add(v(Math.cos(a) * r, Math.sin(a) * r * 0.8, (rand() - 0.5) * 1.6));
  });
  const S = place(S_C, 7, 3.0).map((p, i) => makeCell('S', p, i));
  const R = place(R_C, 8, 3.2).map((p, i) => makeCell('R', p, i));
  const TURNED = [1, 4, 6]; // R cells that take up the dead cells' material and become S
  const HERO = R[4];

  // fragments of the broken S cells: small beads and short threads that drift to the R cells
  const NFRAG = 140;
  const fragGeo = new THREE.SphereGeometry(1, 10, 8);
  const fragMat = new THREE.MeshPhysicalMaterial({ color: '#ffd7a8', roughness: 0.35, clearcoat: 0.6, emissive: '#ff9c4a',
    emissiveIntensity: 0.55, transparent: true, envMapIntensity: 0.5 });
  const frags = new THREE.InstancedMesh(fragGeo, fragMat, NFRAG);
  frags.frustumCulled = false;
  scene.add(frags);
  const fragData = Array.from({ length: NFRAG }, (_, k) => {
    const src = S[k % S.length].base;
    const tgtCell = k % 3 === 0 ? R[TURNED[k % TURNED.length]] : R[k % R.length];
    return { src: src.clone().add(v((rand() - 0.5) * 1.2, (rand() - 0.5) * 1.6, (rand() - 0.5) * 1.2)),
      tgt: tgtCell.base.clone().add(v((rand() - 0.5) * 1.8, (rand() - 0.5) * 2.2, (rand() - 0.5) * 1.6)),
      lift: (rand() - 0.3) * 1.6, size: 0.035 + rand() * 0.05, delay: rand() * 0.25, phase: rand() * 6.28 };
  });
  // threads: a few longer strands (curves) among the fragments
  const threads = Array.from({ length: 10 }, (_, k) => {
    const pts = Array.from({ length: 7 }, (_, j) => v(j * 0.16, Math.sin(j * 1.3 + k) * 0.12, Math.cos(j * 1.1 + k) * 0.12));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 6), fragMat);
    scene.add(mesh);
    const d = fragData[k * 7];
    return { mesh, d, rot: v(rand() * 6, rand() * 6, rand() * 6) };
  });

  // ambient culture particles
  const MOTES = 500;
  const mp = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) { mp[3 * i] = (rand() - 0.5) * 30; mp[3 * i + 1] = (rand() - 0.5) * 18; mp[3 * i + 2] = (rand() - 0.5) * 20 - 4; }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: '#7fd8c8', size: 0.08, map: dotTexture(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(motes);

  const key = new THREE.DirectionalLight('#fff0e0', 1.7); key.position.set(-6, 9, 8);
  const rim = new THREE.DirectionalLight('#8fd8ff', 2.1); rim.position.set(8, 3, -9);
  const fill = new THREE.HemisphereLight('#2a5060', '#05080a', 0.45);
  scene.add(key, rim, fill);

  const heroBase = HERO.base;
  const keys = keyPath([
    { L: 0, pos: v(-2, 4, 26), tgt: v(0, 0, 0) },
    { L: 1, stop: true, pos: v(0, 1.6, 21), tgt: v(0, -0.9, 0) },
    { L: 2, stop: true, pos: v(1.2, 1.8, 18.5), tgt: v(0.9, -0.9, 0) },
    { L: 3, stop: true, pos: heroBase.clone().add(v(-2.2, 1.2, 8.2)), tgt: heroBase.clone().add(v(-0.6, -0.5, 0)) },
    { L: 3.5, pos: heroBase.clone().add(v(-0.3, 0.3, 1.8)), tgt: heroBase.clone() },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pt = new THREE.Vector3();
  const col = new THREE.Color();

  function update(time, L, user) {
    keys(Math.max(0, Math.min(3.5, L)), camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user);
    const heat = smooth(range(L, 1.08, 1.3));      // S cells heat-killed
    const burst = smoother(range(L, 1.25, 1.6));   // they break open
    const drift = smoother(range(L, 1.3, 1.85));   // contents drift among the R cells
    const turn = smooth(range(L, 1.62, 1.95));     // some R cells make a capsule
    const sGone = smooth(range(L, 1.45, 1.75));

    for (const c of [...S, ...R]) {
      const bob = Math.sin(time * 0.7 + c.phase) * 0.08;
      c.g.position.copy(c.base).add(pt.set(0, bob, Math.cos(time * 0.5 + c.phase) * 0.05));
      c.g.rotation.z = c.spin * 0.6 + Math.sin(time * 0.3 + c.phase) * 0.08;
      const S_ = c.kind === 'S';
      if (S_) {
        col.copy(S_COL).lerp(DEAD, heat);
        c.smoothMat.color.copy(col);
        // break open: the lobes swell, then fade as the contents leave
        const s = 1 + burst * 0.12;
        c.g.scale.setScalar(s);
        setMaterialFade(c.smoothMat, burst * 0.7, 1 - sGone * 0.85);
        setMaterialFade(c.capMat, 1, (1 - heat * 0.5) * (1 - sGone));
        for (let k = 0; k < c.lobes.length; k += 2) { c.lobes[k].visible = true; c.lobes[k + 1].visible = false; }
        c.cap.visible = sGone < 0.999;
      } else {
        const turned = TURNED.includes(c.i) ? turn : 0;
        for (let k = 0; k < c.lobes.length; k += 2) { c.lobes[k].visible = turned > 0.001; c.lobes[k + 1].visible = turned < 0.999; }
        // a turned cell becomes smooth and S-coloured as its capsule grows
        c.smoothMat.color.copy(R_COL).lerp(S_COL, turned);
        setMaterialFade(c.smoothMat, 0, turned);
        setMaterialFade(c.roughMat, 0, 1 - turned);
        c.cap.visible = turned > 0.001;
        c.cap.scale.set(0.8, 1.42, 0.8).multiplyScalar(lerp(0.6, 1, turned));
        setMaterialFade(c.capMat, 1, turned);
      }
    }

    // fragments
    const fragVis = burst * (1 - smooth(range(L, 2.6, 3.2)) * 0.6);
    frags.visible = fragVis > 0.002;
    fragMat.opacity = fragVis;
    if (frags.visible) {
      for (let k = 0; k < NFRAG; k++) {
        const d = fragData[k];
        const f = smoother(range(drift, d.delay, d.delay + 0.75));
        pt.copy(d.src).lerp(d.tgt, f);
        pt.y += Math.sin(f * Math.PI) * d.lift + Math.sin(time * 0.9 + d.phase) * 0.06;
        // into the hero cell at the question: a few glowing bits are seen going in
        m4.compose(pt, q.identity(), sc.setScalar(d.size * (0.4 + 0.6 * burst)));
        frags.setMatrixAt(k, m4);
      }
      frags.instanceMatrix.needsUpdate = true;
    }
    for (const t of threads) {
      const d = t.d;
      t.mesh.visible = frags.visible;
      const f = smoother(range(drift, d.delay, d.delay + 0.75));
      t.mesh.position.copy(d.src).lerp(d.tgt, f);
      t.mesh.position.y += Math.sin(f * Math.PI) * d.lift;
      t.mesh.rotation.set(t.rot.x + time * 0.2, t.rot.y + f * 2, t.rot.z);
    }
    motes.rotation.y = time * 0.01;
  }

  function anchor(name) {
    const cellAt = (c, dy = 0) => c.g.position.clone().add(v(0, dy, 0));
    if (name === 'S') return cellAt(S[3], 0.9);
    if (name === 'R') return cellAt(R[2], 0.6);
    if (name === 'deadS') return S[2].g.position.clone();
    if (name === 'liveR') return cellAt(R[5], 0.5);
    if (name === 'turned') return cellAt(R[6], 0);
    if (name === 'hero') return cellAt(HERO, 1.1);
    if (name === 'fragments') {
      const d = fragData[23]; return d.src.clone().lerp(d.tgt, 0.55).add(v(0, 0.4, 0));
    }
    return new THREE.Vector3();
  }

  return {
    scene, camera, update, anchor,
    background(L) {
      // a culture medium: deep teal, warming a little as the S cells are heat-killed
      const w = window4(L, 1.05, 1.25, 1.5, 1.9);
      return {
        inner: new THREE.Color().setRGB(lerp(0.03, 0.09, w), lerp(0.085, 0.06, w), lerp(0.1, 0.07, w)),
        outer: new THREE.Color().setRGB(0.004, 0.014, 0.02),
      };
    },
  };
}
