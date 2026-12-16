// Body world, units = millimetres. Scene positions handled here: 0 -> ~1.5
//   0      The human body: glass skin, faint skeleton, heart and systemic arteries (BodyParts3D)
//   0-1    fly to the left arm; skin and bone fall away, arteries stay
//   1      Blood vessels
//   1-1.5  dive into the left radial artery (hand-off to the blood world)
import * as THREE from 'three';
import { moleculeMaterial, setMaterialFade } from './hemoglobin.js';
import { range, smooth, lerp, easeInOutCubic } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const TYPED = { Float32Array, Uint32Array, Uint8Array, Int8Array };
export async function loadBody() {
  const manifest = await (await fetch('assets/body/body.json')).json();
  const bin = await (await fetch('assets/body/' + manifest.bin)).arrayBuffer();
  const view = (ref) => new TYPED[ref.type](bin, ref.offset, ref.length);
  return { manifest, view };
}

function layerGeometry(layer, view) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(view(layer.positions), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(view(layer.normals), 3, true));
  g.setIndex(new THREE.BufferAttribute(view(layer.indices), 1));
  g.computeBoundingSphere();
  return g;
}

/** Glossy vessel material with a pulse of light travelling out from the heart. */
function vesselMaterial(color, glow, pulse) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2,
    sheen: 0.5, sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.4), emissive: glow, emissiveIntensity: 0.25,
    envMapIntensity: 0.6, transparent: true });
  const uniforms = { uTime: { value: 0 }, uHeart: { value: new THREE.Vector3() }, uPulse: { value: pulse }, uFade: { value: 1 } };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldP; uniform float uTime, uPulse, uFade; uniform vec3 uHeart;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // one beat ~ every 0.85 s; the pressure wave runs out along the arteries (~ 1.6 m/s, slowed for the eye)
        float dh = distance(vWorldP, uHeart);
        float ph = fract(uTime * 1.18 - dh / 900.0);
        float wave = smoothstep(0.0, 0.05, ph) * (1.0 - smoothstep(0.05, 0.4, ph));
        totalEmissiveRadiance *= 1.0 + uPulse * wave * 3.0;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float fres = pow(1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), 2.0);
        gl_FragColor.rgb += emissive * fres * 0.35;
        gl_FragColor.a *= uFade;`);
  };
  mat.customProgramCacheKey = () => 'vessel';
  return mat;
}

export function createBodyWorld({ body, envTex, aspect }) {
  const { manifest, view } = body;
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 10, 40000);
  const figure = new THREE.Group();
  scene.add(figure);
  const A = manifest.anchors;
  const v3 = (a) => new THREE.Vector3(...a);

  // ------------------------------------------------------------ layers
  const skinMat = moleculeMaterial(new THREE.Color('#9fc4ff'), { hasAo: false, rim: '#cfe2ff', env: 0.8, glassMin: 0.0, roughness: 0.2, clearcoat: 1, sheen: 0.2 });
  const boneMat = moleculeMaterial(new THREE.Color('#e9e1d2'), { hasAo: false, rim: '#fff6e6', env: 0.6, glassMin: 0.02, roughness: 0.5 });
  const artMat = vesselMaterial(new THREE.Color('#d8212b'), new THREE.Color('#ff2a1a'), 1);
  const veinMat = vesselMaterial(new THREE.Color('#2c55d8'), new THREE.Color('#2a5cff'), 0);
  const heartMat = vesselMaterial(new THREE.Color('#c0141f'), new THREE.Color('#ff3020'), 0.6);
  const mk = (id, mat, order) => {
    const m = new THREE.Mesh(layerGeometry(manifest.layers[id], view), mat);
    m.renderOrder = order;
    figure.add(m);
    return m;
  };
  const skeleton = mk('skeleton', boneMat, 1);
  const veins = mk('veins', veinMat, 2);
  const arteries = mk('arteries', artMat, 2);
  const heart = mk('heart', heartMat, 2);
  const skin = mk('skin', skinMat, 5);
  const heartC = v3(A.heart.centre);

  // ------------------------------------------------------------ lights
  const key = new THREE.DirectionalLight('#fff1e4', 1.5); key.position.set(-1200, 2600, 2400);
  const rim = new THREE.DirectionalLight('#8fbaff', 2.4); rim.position.set(1800, 1600, -2200);
  const rim2 = new THREE.DirectionalLight('#ffc0d8', 0.8); rim2.position.set(-2000, 400, -1500);
  const fill = new THREE.HemisphereLight('#30406a', '#06040a', 0.45);
  scene.add(key, rim, rim2, fill);

  // ------------------------------------------------------------ camera keys
  const rad = A.radialArteryL;
  const radC = v3(rad.centre);
  let radAx = v3(rad.axis);
  if (radAx.y < 0) radAx.negate(); // point up the forearm, toward the elbow
  const H = manifest.height;
  const armView = radC.clone().lerp(heartC, 0.42);
  // entry point on the artery, then down its axis toward the wrist
  const entry = radC.clone().addScaledVector(radAx, 40);
  const into = radC.clone().addScaledVector(radAx, -30);
  const keys = keyPath([
    { L: 0, stop: true, pos: new THREE.Vector3(-1150, H * 0.56, 3450), tgt: new THREE.Vector3(-250, H * 0.5, 0) },
    { L: 1, stop: true, pos: armView.clone().add(new THREE.Vector3(560, 120, 1020)), tgt: armView.clone().add(new THREE.Vector3(40, -40, 0)) },
    { L: 1.25, pos: entry.clone().add(new THREE.Vector3(70, 40, 150)), tgt: radC.clone() },
    { L: 1.5, pos: into.clone(), tgt: into.clone().addScaledVector(radAx, -60) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ------------------------------------------------------------ per-frame
  function update(time, L, user) {
    const l = Math.min(1.5, Math.max(0, L));
    // gentle sway at the opening stop; settles square-on for the arm
    const settle = smooth(range(l, 0.0, 0.7));
    figure.rotation.y = lerp(Math.sin(time * 0.16) * 0.32 + 0.12, 0, settle);
    keys(l, camPos, camTgt);
    // keep anchors in figure space: the camera keys are written in figure coordinates
    camPos.applyAxisAngle(UP, figure.rotation.y);
    camTgt.applyAxisAngle(UP, figure.rotation.y);
    poseCamera(camera, camPos, camTgt, user, UP);

    const skinFade = 1 - 0.86 * smooth(range(l, 0.15, 0.85));
    const boneFade = 1 - smooth(range(l, 0.2, 0.9)) * 0.75;
    setMaterialFade(skinMat, 1, skinFade);
    skinMat.userData.uniforms.uRim.value = 0.55;
    setMaterialFade(boneMat, 1, 0.42 * boneFade);
    boneMat.userData.uniforms.uRim.value = 0.25;
    // heartbeat: ~70 beats per minute
    const beat = Math.pow(Math.max(0, Math.sin(time * 1.18 * Math.PI * 2)), 6);
    heart.scale.setScalar(1 + beat * 0.025);
    heart.position.copy(heartC).multiplyScalar(-beat * 0.025);
    for (const m of [artMat, veinMat, heartMat]) {
      m.userData.uniforms.uTime.value = time;
      m.userData.uniforms.uHeart.value.copy(heartC).applyAxisAngle(UP, figure.rotation.y);
    }
    // the radial artery fills the frame on the dive: everything else steps back
    const dive = smooth(range(l, 1.1, 1.4));
    veinMat.userData.uniforms.uFade.value = 1 - dive;
    heartMat.userData.uniforms.uFade.value = 1 - dive * 0.5;
    skin.visible = skinFade > 0.01 && l < 1.3;
    skeleton.visible = l < 1.3;
  }

  function anchor(name) {
    const p = name === 'heart' ? heartC.clone().add(new THREE.Vector3(-60, 40, 60))
      : name === 'artery' ? radC.clone().addScaledVector(radAx, 60)
        : name === 'aorta' ? v3(A.aortaArch.centre) : new THREE.Vector3();
    return p.applyAxisAngle(UP, figure.rotation.y);
  }

  return {
    scene, camera, update, anchor,
    background() {
      return { inner: new THREE.Color('#0d1730'), outer: new THREE.Color('#010205') };
    },
  };
}
