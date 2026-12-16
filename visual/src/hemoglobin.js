// Loads the derived PDB 2DN1 data (see tools/build-hemoglobin.mjs) and builds meshes.
import * as THREE from 'three';

export const PALETTE = {
  alpha1: new THREE.Color('#27b6cf'),
  alpha2: new THREE.Color('#1782a8'),
  beta1: new THREE.Color('#9a7af5'),
  beta2: new THREE.Color('#6a48d6'),
  haem: new THREE.Color('#e0281d'),
  haemGlow: new THREE.Color('#ff3a1c'),
  iron: new THREE.Color('#ffae4a'),
  oxygen: new THREE.Color('#f4fbff'),
};

const TYPED = { Float32Array, Uint32Array, Uint8Array };

export async function loadHemoglobin(base = 'assets/hemoglobin/') {
  const manifest = await (await fetch(base + 'hb-2dn1.json')).json();
  const bin = await (await fetch(base + manifest.bin)).arrayBuffer();
  const view = (ref) => new TYPED[ref.type](bin, ref.offset, ref.length);
  return { manifest, view };
}

/** Physical material with baked per-vertex AO and a fresnel "glass" mode. */
export function moleculeMaterial(color, opts = {}) {
  const uniforms = {
    uGlass: { value: 0 },
    uGlassMin: { value: opts.glassMin ?? 0.05 },
    uFade: { value: 1 },
    uAo: { value: opts.ao ?? 1 },
    uRimColor: { value: new THREE.Color(opts.rim ?? '#cfe6ff') },
    uRim: { value: opts.rimStrength ?? 0.22 },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: 0,
    clearcoat: opts.clearcoat ?? 0.3,
    clearcoatRoughness: 0.35,
    sheen: opts.sheen ?? 0.35,
    sheenRoughness: 0.5,
    sheenColor: opts.sheenColor ?? color.clone().lerp(new THREE.Color('#ffffff'), 0.3),
    envMapIntensity: opts.env ?? 0.55,
    vertexColors: opts.vertexColors ?? false,
  });
  mat.userData.uniforms = uniforms;
  mat.customProgramCacheKey = () => 'hbsurf' + (opts.hasAo === false ? '0' : '1') + (opts.vertexColors ? 'v' : '');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const hasAo = opts.hasAo !== false;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${hasAo ? 'attribute float ao;' : ''}\nvarying float vAo;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAo = ${hasAo ? 'ao' : '1.0'};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vAo; uniform float uGlass, uGlassMin, uFade, uAo, uRim; uniform vec3 uRimColor;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float bakedAo = mix(1.0, pow(clamp(vAo, 0.0, 1.0), 2.1), uAo);
        reflectedLight.indirectDiffuse *= bakedAo;
        reflectedLight.indirectSpecular *= mix(1.0, bakedAo, 0.85);
        reflectedLight.directDiffuse *= mix(1.0, bakedAo, 0.8);`)
      .replace('#include <opaque_fragment>', `
        float fres = pow(1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), 2.4);
        outgoingLight += uRimColor * fres * uRim * bakedAo;
        #include <opaque_fragment>
        float glassA = mix(uGlassMin, 1.0, fres);
        gl_FragColor.a = mix(gl_FragColor.a, glassA, uGlass) * uFade;
        gl_FragColor.rgb *= mix(1.0, 0.55 + 0.9 * fres, uGlass);`);
  };
  return mat;
}

export function setMaterialFade(mat, glass, fade) {
  const u = mat.userData.uniforms;
  u.uGlass.value = glass;
  u.uFade.value = fade;
  // Always in the transparent pass: flipping material.transparent recompiles the shader
  // (three's OPAQUE define), which caused visible hitches mid-transition.
  mat.transparent = true;
  mat.depthWrite = glass < 0.5 && fade > 0.5;
}

export function surfaceGeometry(surf, view, withAo = true) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(view(surf.positions), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(view(surf.normals), 3));
  if (withAo && surf.ao) g.setAttribute('ao', new THREE.BufferAttribute(view(surf.ao), 1, true));
  g.setIndex(new THREE.BufferAttribute(view(surf.indices), 1));
  g.computeBoundingSphere();
  return g;
}

/** Smooth tube along the Cα trace (backbone path, real coordinates). */
export function ribbonGeometry(chain, radius = 0.48) {
  const pts = chain.residues.map((r) => new THREE.Vector3(...r.ca));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return new THREE.TubeGeometry(curve, pts.length * 8, radius, 12, false);
}

/** Ball-and-stick haem (porphyrin + Fe) plus bound O2, from deposited coordinates. */
export function buildHaem(haem) {
  const group = new THREE.Group();
  const atomGeo = new THREE.SphereGeometry(1, 20, 14);
  const bondGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  const ringMat = new THREE.MeshStandardMaterial({ color: PALETTE.haem, roughness: 0.35, metalness: 0.1,
    emissive: PALETTE.haemGlow, emissiveIntensity: 0.15 });
  const ironMat = new THREE.MeshStandardMaterial({ color: PALETTE.iron, roughness: 0.3, metalness: 0.5,
    emissive: new THREE.Color('#ff7a1a'), emissiveIntensity: 0.3 });
  const oxyMat = new THREE.MeshStandardMaterial({ color: PALETTE.oxygen, roughness: 0.25,
    emissive: new THREE.Color('#9fd8ff'), emissiveIntensity: 0.25 });

  const ring = haem.atoms.filter((a) => a.el !== 'FE');
  const atoms = new THREE.InstancedMesh(atomGeo, ringMat, ring.length);
  const m = new THREE.Matrix4();
  ring.forEach((a, i) => {
    const r = a.el === 'O' ? 0.5 : 0.44;
    m.makeScale(r, r, r).setPosition(...a.p);
    atoms.setMatrixAt(i, m);
  });
  group.add(atoms);

  const bonds = new THREE.InstancedMesh(bondGeo, ringMat, haem.bonds.length + 1);
  const up = new THREE.Vector3(0, 1, 0);
  const placeBond = (mesh, i, a, b, r) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    m.compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(r, dir.length(), r));
    mesh.setMatrixAt(i, m);
  };
  haem.bonds.forEach(([i, j], k) => placeBond(bonds, k, haem.atoms[i].p, haem.atoms[j].p, 0.22));
  bonds.count = haem.bonds.length;
  group.add(bonds);

  const iron = new THREE.Mesh(atomGeo, ironMat);
  iron.scale.setScalar(0.78);
  iron.position.set(...haem.fe);
  group.add(iron);

  const oxy = new THREE.Group();
  if (haem.o2.length === 2) {
    for (const p of haem.o2) {
      const o = new THREE.Mesh(atomGeo, oxyMat);
      o.scale.setScalar(0.78);
      o.position.set(...p);
      oxy.add(o);
    }
    const ob = new THREE.InstancedMesh(bondGeo, oxyMat, 1);
    placeBond(ob, 0, haem.o2[0], haem.o2[1], 0.3);
    oxy.add(ob);
  }
  group.add(oxy);

  group.userData = { ringMat, ironMat, oxyMat, iron, oxy };
  return group;
}
