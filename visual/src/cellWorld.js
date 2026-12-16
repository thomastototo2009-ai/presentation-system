// Cell world, units = micrometres. Scene positions handled here: ~7.12 -> ~8.7
//   7.1-8  "rewind": the mature red cell rounds up into a young red cell (erythroblast) and its
//          nucleus returns; the bloodstream gives way to bone marrow (an erythroblastic island:
//          young red cells around a central macrophage). Mature red cells have no nucleus, so
//          the gene is read here, while the cell is being made.
//   8      Where the instructions live
//   8-8.7  fly into the nucleus, among the chromatin (hand-off to the nano world)
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade } from './hemoglobin.js';
import { rbcGeometry, RBC_DIAMETER } from './bloodWorld.js';
import { range, smooth, smoother, lerp, mulberry32, window4 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const NOISE = /* glsl */ `
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm3(vec3 p) { return n3(p) * 0.55 + n3(p * 2.1) * 0.28 + n3(p * 4.3) * 0.17; }`;

/** Round cell surface that morphs between the biconcave red-cell profile and a sphere. */
function morphingCellGeometry(radius) {
  const g = rbcGeometry(112, 84);
  const pos = g.attributes.position;
  const sphere = new Float32Array(pos.count * 3);
  const R = RBC_DIAMETER / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const rho = Math.min(1, Math.hypot(x, z) / R);
    const th = Math.asin(rho);
    const cy = y >= 0 ? Math.cos(th) : -Math.cos(th);
    const a = Math.atan2(z, x);
    sphere[3 * i] = Math.cos(a) * rho * radius;
    sphere[3 * i + 1] = cy * radius;
    sphere[3 * i + 2] = Math.sin(a) * rho * radius;
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(sphere, 3)];
  g.morphAttributes.normal = [new THREE.BufferAttribute(sphere.map((v) => v / radius), 3)];
  return g;
}

function nucleusMaterial() {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#6a4be0', roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3,
    sheen: 0.7, sheenColor: new THREE.Color('#c9b8ff'), envMapIntensity: 0.6, emissive: '#2a1670', emissiveIntensity: 0.4,
    transparent: true, side: THREE.DoubleSide });
  const uniforms = { uFade: { value: 1 } };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform float uFade;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // chromatin: darker heterochromatin blotches, brighter euchromatin
        float c = fbm3(vObj * 2.4);
        diffuseColor.rgb *= mix(0.55, 1.25, smoothstep(0.3, 0.75, c));
        // nuclear pores: small bright rings in the envelope
        vec3 q = vObj * 7.0; vec3 cell = floor(q); vec3 fr = fract(q) - 0.5;
        float pore = smoothstep(0.16, 0.1, length(fr + (vec3(h3(cell), h3(cell + 3.1), h3(cell + 7.7)) - 0.5) * 0.5));
        diffuseColor.rgb += vec3(0.5, 0.45, 0.9) * pore * 0.35;`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= uFade;');
  };
  mat.customProgramCacheKey = () => 'nucleus';
  return mat;
}

export function createCellWorld({ envTex, aspect }) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  scene.fog = new THREE.FogExp2(new THREE.Color('#1a0710'), 0.012);
  const camera = new THREE.PerspectiveCamera(34, aspect, 0.02, 2000);
  const UP = new THREE.Vector3(0, 1, 0);

  // ------------------------------------------------------------ hero: red cell <-> erythroblast
  const R = 5.2; // µm: a polychromatic erythroblast is ~10 µm across
  const heroGeo = morphingCellGeometry(R);
  const cytoMat = moleculeMaterial(new THREE.Color('#e2566a'), { hasAo: false, rim: '#ffd0d8', env: 0.6, glassMin: 0.12, roughness: 0.35 });
  cytoMat.sheenColor = new THREE.Color('#ff8a8a');
  const hero = new THREE.Mesh(heroGeo, cytoMat);
  hero.morphTargetInfluences = [0];
  hero.renderOrder = 3;
  scene.add(hero);
  const nucMat = nucleusMaterial();
  const NUC = new THREE.Vector3(0.6, 0.2, -0.3);
  const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(3.05, 24), nucMat);
  nucleus.position.copy(NUC);
  nucleus.renderOrder = 2;
  scene.add(nucleus);

  // chromatin inside the nucleus: long 30 nm fibres, random walks folded into territories
  const rand = mulberry32(19);
  const fibreMat = new THREE.MeshStandardMaterial({ color: '#9d86f0', roughness: 0.45, emissive: '#4a2cb8', emissiveIntensity: 0.18, transparent: true });
  const chromatin = new THREE.Group();
  for (let f = 0; f < 46; f++) {
    const pts = [];
    let p = new THREE.Vector3((rand() - 0.5) * 4, (rand() - 0.5) * 4, (rand() - 0.5) * 4).clampLength(0, 2.6);
    for (let k = 0; k < 26; k++) {
      pts.push(p.clone());
      p = p.add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.55)).clampLength(0, 2.8);
    }
    chromatin.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.016, 6), fibreMat));
  }
  chromatin.position.copy(NUC);
  scene.add(chromatin);

  // ------------------------------------------------------------ bone marrow: an erythroblastic island
  const marrow = new THREE.Group();
  scene.add(marrow);
  const macroMat = new THREE.MeshPhysicalMaterial({ color: '#d8a59a', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffd6c8'),
    clearcoat: 0.3, envMapIntensity: 0.5, transparent: true });
  macroMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float bump = fbm3(position * 0.22) - 0.45;
        transformed += normal * bump * 5.0;`);
  };
  macroMat.customProgramCacheKey = () => 'macrophage';
  const ISLAND = new THREE.Vector3(-13, -3, -14);
  const macrophage = new THREE.Mesh(new THREE.IcosahedronGeometry(9.5, 40), macroMat);
  macrophage.position.copy(ISLAND);
  marrow.add(macrophage);
  // other young red cells around the macrophage, at different stages (bluer = younger)
  const sib = [];
  const sibGeo = new THREE.SphereGeometry(1, 48, 32);
  const sibNucGeo = new THREE.SphereGeometry(1, 32, 24);
  const sibMat = new THREE.MeshPhysicalMaterial({ color: '#c75a74', roughness: 0.4, clearcoat: 0.6, sheen: 0.5,
    sheenColor: new THREE.Color('#ffb0c0'), envMapIntensity: 0.6, transmission: 0, transparent: true });
  const sibNucMat = new THREE.MeshStandardMaterial({ color: '#5a40c8', roughness: 0.5, emissive: '#2a1670', emissiveIntensity: 0.4, transparent: true });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + 0.4;
    const r = 15 + rand() * 2;
    const p = ISLAND.clone().add(new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 7, Math.sin(a) * r));
    if (p.distanceTo(new THREE.Vector3()) < 11) continue; // keep the hero clear
    const size = 3.4 + rand() * 1.6;
    const cell = new THREE.Mesh(sibGeo, sibMat.clone());
    cell.material.color.setHSL(0.95 + rand() * 0.04, 0.5, 0.42 + rand() * 0.08);
    cell.position.copy(p); cell.scale.setScalar(size);
    const n = new THREE.Mesh(sibNucGeo, sibNucMat);
    n.position.copy(p).add(new THREE.Vector3(0.4, 0.3, 0.6)); n.scale.setScalar(size * 0.58);
    marrow.add(n, cell);
    sib.push(cell);
  }
  // a mature red cell leaving for the blood: no nucleus
  const mature = new THREE.Mesh(rbcGeometry(64, 48), new THREE.MeshPhysicalMaterial({ color: '#8a0b16', roughness: 0.45,
    sheen: 0.75, sheenColor: new THREE.Color('#ff4636'), clearcoat: 0.3, envMapIntensity: 0.4, transparent: true }));
  const MATURE = new THREE.Vector3(9.5, 4.2, -4);
  mature.position.copy(MATURE);
  mature.quaternion.setFromEuler(new THREE.Euler(1.0, 0.3, 0.5));
  marrow.add(mature);
  // fat cells and a few reticular fibres far behind
  const fatMat = new THREE.MeshPhysicalMaterial({ color: '#f3e3c4', roughness: 0.2, clearcoat: 1, envMapIntensity: 0.5, transparent: true, opacity: 0.55 });
  for (let k = 0; k < 5; k++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(24 + rand() * 12, 48, 32), fatMat);
    f.position.set((rand() - 0.5) * 160, (rand() - 0.5) * 80, -90 - rand() * 60);
    marrow.add(f);
  }
  const fibre = new THREE.MeshStandardMaterial({ color: '#f0b8b0', roughness: 0.5, emissive: '#5a1a1a', emissiveIntensity: 0.3, transparent: true });
  for (let k = 0; k < 7; k++) {
    const pts = [];
    let p = new THREE.Vector3((rand() - 0.5) * 120, (rand() - 0.5) * 60, -30 - rand() * 50);
    const d = new THREE.Vector3(rand() - 0.5, rand() - 0.5, (rand() - 0.5) * 0.3).normalize();
    for (let i = 0; i < 8; i++) { pts.push(p.clone()); p.addScaledVector(d, 14).add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(6)); }
    marrow.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.35, 8), fibre));
  }

  // ------------------------------------------------------------ lights
  const key = new THREE.DirectionalLight('#fff0e6', 1.5); key.position.set(-30, 50, 40);
  const rim = new THREE.DirectionalLight('#ffb3c8', 2.0); rim.position.set(40, 20, -50);
  const fill = new THREE.HemisphereLight('#ff9a90', '#1a0508', 0.45);
  const head = new THREE.PointLight('#ffe0e0', 0, 0, 2);
  scene.add(key, rim, fill, head);

  // ------------------------------------------------------------ camera
  const keys = keyPath([
    { L: 7.12, pos: new THREE.Vector3(1.5, 3.0, 9.5), tgt: new THREE.Vector3(0, 0, 0) },
    { L: 7.6, pos: new THREE.Vector3(6, 6, 24), tgt: new THREE.Vector3(-1, 0, 0) },
    { L: 8, stop: true, pos: new THREE.Vector3(12, 7, 31), tgt: new THREE.Vector3(-1.5, 0.3, -2) },
    { L: 8.3, pos: NUC.clone().add(new THREE.Vector3(2.5, 2.5, 9)), tgt: NUC.clone() },
    { L: 8.5, pos: NUC.clone().add(new THREE.Vector3(0.3, 0.3, 1.2)), tgt: NUC.clone().add(new THREE.Vector3(-0.3, -0.2, -2)) },
    { L: 8.7, pos: NUC.clone().add(new THREE.Vector3(-0.1, -0.1, -0.4)), tgt: NUC.clone().add(new THREE.Vector3(-0.5, -0.4, -3)) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();

  function update(time, L, user) {
    const l = Math.min(8.7, Math.max(7.12, L));
    keys(l, camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user, UP);

    // rewind: biconcave red cell -> round erythroblast, nucleus comes back
    const round = smoother(range(l, 7.35, 7.85));
    hero.morphTargetInfluences[0] = round;
    hero.rotation.set(lerp(1.2, 0, round), time * 0.05, lerp(0.5, 0, round));
    const red = new THREE.Color('#8a0b16').lerp(new THREE.Color('#e2566a'), round);
    cytoMat.color.copy(red);
    const nucIn = smooth(range(l, 7.5, 7.95));
    nucleus.scale.setScalar(Math.max(1e-3, nucIn));
    nucleus.visible = nucIn > 0.002;
    // glass so the nucleus reads through the cytoplasm; gone once the camera is inside
    const glass = smooth(range(l, 7.55, 7.95));
    const cytoOut = 1 - smooth(range(l, 8.25, 8.42));
    setMaterialFade(cytoMat, glass * 0.85, cytoOut);
    cytoMat.userData.uniforms.uRim.value = 0.35;
    nucMat.userData.uniforms.uFade.value = 1 - smooth(range(l, 8.44, 8.52)) * 0.92;
    nucMat.side = l > 8.4 ? THREE.BackSide : THREE.FrontSide;
    nucMat.emissiveIntensity = l > 8.4 ? 0.05 : 0.4;
    nucMat.sheen = l > 8.4 ? 0 : 0.7;
    nucMat.envMapIntensity = l > 8.4 ? 0.15 : 0.6;
    const chrom = smooth(range(l, 8.35, 8.5));
    chromatin.visible = chrom > 0.002;
    fibreMat.opacity = chrom;
    chromatin.rotation.y = time * 0.02;

    // bloodstream -> marrow
    const marrowIn = smooth(range(l, 7.35, 7.9)) * (1 - smooth(range(l, 8.3, 8.45)));
    marrow.visible = marrowIn > 0.002;
    marrow.traverse((o) => {
      if (o.material && o.material !== fatMat) { o.material.opacity = marrowIn; o.material.depthWrite = marrowIn > 0.98; }
    });
    fatMat.opacity = 0.55 * marrowIn;
    mature.position.copy(MATURE).add(new THREE.Vector3(Math.sin(time * 0.2) * 0.4, time * 0.0, Math.cos(time * 0.17) * 0.3));
    mature.rotation.z = 0.5 + time * 0.04;
    macrophage.rotation.y = time * 0.01;
    head.position.copy(camera.position);
    head.intensity = 2.2 * smooth(range(l, 8.3, 8.5));
    scene.fog.density = lerp(0.03, 0.012, smooth(range(l, 7.3, 7.9)));
  }

  function anchor(name) {
    if (name === 'nucleus') return NUC.clone().add(new THREE.Vector3(1.6, -1.4, 2.2));
    if (name === 'erythroblast') return new THREE.Vector3(-2.2, 4.6, 1.8);
    if (name === 'mature') return MATURE.clone().add(new THREE.Vector3(1.5, 1.6, 0));
    return new THREE.Vector3();
  }

  return {
    scene, camera, update, anchor,
    background(L) {
      const m = smooth(range(L, 7.35, 7.9));
      return {
        inner: new THREE.Color().setRGB(lerp(0.2, 0.16, m), lerp(0.025, 0.05, m), lerp(0.04, 0.07, m)),
        outer: new THREE.Color().setRGB(lerp(0.08, 0.035, m), lerp(0.005, 0.008, m), lerp(0.015, 0.02, m)),
      };
    },
  };
}
