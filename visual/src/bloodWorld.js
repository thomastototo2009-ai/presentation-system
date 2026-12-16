// Blood world, units = micrometres. Local positions s = L - 2 (see story.js): ~-0.64 -> ~1.5
//   <0     arriving from the dive into the radial artery
//   0      Blood flow inside a small vessel (camera drifts with the stream)
//   0-1    fly alongside one red blood cell and match its speed
//   1      Red blood cell (biconcave disc, Evans & Fung 1972 profile)
//   1-1.5  dive into the membrane (hand-off to the molecule world)
import * as THREE from 'three';
import { range, smooth, lerp, easeInOutCubic, easeInCubic, easeOutCubic, mulberry32 } from './ease.js';
import { poseCamera } from './camera.js';

export const RBC_DIAMETER = 7.82; // µm (Evans & Fung 1972)

/** Biconcave red-cell profile: thickness T(r) = sqrt(1-ρ²)(C0 + C2ρ² + C4ρ⁴), ρ = r/R. */
export function rbcGeometry(segments = 128, steps = 96) {
  const R = RBC_DIAMETER / 2, C0 = 0.81, C2 = 7.83, C4 = -4.39;
  const half = (rho) => 0.5 * Math.sqrt(Math.max(0, 1 - rho * rho)) * (C0 + C2 * rho * rho + C4 * rho ** 4);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI; // 0 = top pole, pi = bottom pole, rim at pi/2
    const rho = Math.sin(th);
    const y = (th <= Math.PI / 2 ? 1 : -1) * half(rho);
    pts.push(new THREE.Vector2(i === 0 || i === steps ? 0 : rho * R, y)); // closed at the axis
  }
  // Lathe expects the profile ordered bottom -> top for outward normals.
  pts.reverse();
  return new THREE.LatheGeometry(pts, segments); // analytic normals, no seam
}

/** hero = full physical shading; crowd = cheaper standard shading with the same rim glow
 *  (cells filling the screen during the fly-to were the main frame-time cost). */
function rbcMaterial(hero = true) {
  const mat = hero
    ? new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7a0812'), roughness: 0.5, metalness: 0,
      sheen: 0.75, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ff4636'),
      clearcoat: 0.28, clearcoatRoughness: 0.3, envMapIntensity: 0.32,
    })
    : new THREE.MeshStandardMaterial({ color: new THREE.Color('#8a0b16'), roughness: 0.42, metalness: 0, envMapIntensity: 0.4 });
  const uniforms = { uSSS: { value: new THREE.Color('#ff1a10') }, uSSSAmt: { value: 0.42 } };
  mat.userData.uniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSSS; uniform float uSSSAmt;')
      .replace('#include <opaque_fragment>', `
        // light bleeding through the thin cell rim: a cheap subsurface impression
        float edge = pow(1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0), 1.6);
        outgoingLight += uSSS * edge * uSSSAmt;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => (hero ? 'rbc-hero' : 'rbc-crowd');
  return mat;
}

const wallVert = /* glsl */ `
  varying vec3 vWorld; varying vec3 vNormalW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const wallFrag = /* glsl */ `
  uniform vec3 uCam; uniform vec3 uFog; uniform float uFogDensity; uniform float uRadius;
  varying vec3 vWorld; varying vec3 vNormalW;
  vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  // elongated Voronoi: endothelial cells stretched along the flow
  vec3 voronoi(vec2 x) {
    vec2 n = floor(x), f = fract(x);
    float f1 = 8.0, f2 = 8.0; vec2 cellC = vec2(0.0);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash2(n + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; cellC = r; } else if (d < f2) { f2 = d; }
    }
    return vec3(sqrt(f2) - sqrt(f1), length(cellC), 0.0);
  }
  void main() {
    float ang = atan(vWorld.y, vWorld.x);
    vec2 uv = vec2(ang * uRadius / 7.0, vWorld.z / 24.0);
    vec3 v = voronoi(uv);
    float seam = smoothstep(0.0, 0.14, v.x);
    float nucleus = smoothstep(0.3, 0.0, v.y);
    float glowZ = 0.5 + 0.5 * sin(vWorld.z * 0.021 + ang * 1.7);
    vec3 base = mix(vec3(0.36, 0.07, 0.08), vec3(0.46, 0.11, 0.1), glowZ);
    vec3 col = mix(base * 0.72, base, seam);
    col = mix(col, vec3(0.62, 0.2, 0.18), nucleus * 0.35);
    // headlamp: the camera lights the wall it looks at, fading with distance
    vec3 toCam = uCam - vWorld;
    float d = length(toCam);
    vec3 n = normalize(vNormalW + vec3(0.0, 0.0, 0.0));
    float lambert = max(dot(n, toCam / d), 0.0);
    float fall = 1.0 / (1.0 + d * d / 900.0);
    vec3 lit = col * (0.22 + 1.3 * lambert * fall);
    float fog = 1.0 - exp(-uFogDensity * uFogDensity * d * d);
    gl_FragColor = vec4(mix(lit, uFog, fog), 1.0);
  }`;

export function createBloodWorld({ envTex, aspect }) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const fogColor = new THREE.Color('#2b0509');
  scene.fog = new THREE.FogExp2(fogColor, 0.0115);
  scene.background = fogColor;
  const camera = new THREE.PerspectiveCamera(38, aspect, 0.01, 600);

  const R = 24; // vessel lumen radius, µm (a small arteriole)
  const L = 300; // length of the moving window around the camera
  const BACK = 30;

  // ------------------------------------------------------------ vessel wall
  const wallMat = new THREE.ShaderMaterial({
    vertexShader: wallVert, fragmentShader: wallFrag, side: THREE.BackSide,
    uniforms: { uCam: { value: new THREE.Vector3() }, uFog: { value: fogColor }, uFogDensity: { value: 0.0115 }, uRadius: { value: R + 1 } },
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, L + 80, 160, 60, true), wallMat);
  wall.rotation.x = Math.PI / 2;
  scene.add(wall);

  // ------------------------------------------------------------ red cells
  const geo = rbcGeometry(128, 96); // hero: ~25k triangles
  const crowdGeo = rbcGeometry(44, 36); // crowd LOD: ~3k triangles each, 230 instances
  const cellMat = rbcMaterial(false);
  const COUNT = 230;
  const rand = mulberry32(11);
  const cells = [];
  // keep clear lanes where the camera travels and the hero rides, so no cell grazes the lens
  const laneDist = (x, y) => {
    const ax = -7, ay = 5, bx = 0.8, by = 1.1;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.min(Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))), Math.hypot(x - 6.5, y + 3.5) + 1.5);
  };
  while (cells.length < COUNT) {
    const r = Math.sqrt(rand()) * (R - 5);
    const a = rand() * Math.PI * 2;
    if (laneDist(Math.cos(a) * r, Math.sin(a) * r) < 7) continue;
    cells.push({
      x: Math.cos(a) * r, y: Math.sin(a) * r, z0: rand() * L,
      v: 26 * (1 - (r / R) ** 2) + 3 + rand() * 3, // Poiseuille profile: fastest on the axis
      axis: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      spin: (rand() - 0.5) * 1.4, phase: rand() * 10,
      base: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3)),
    });
  }
  const crowd = new THREE.InstancedMesh(crowdGeo, cellMat, COUNT);
  crowd.frustumCulled = false;
  scene.add(crowd);

  const heroMat = rbcMaterial(true);
  const hero = new THREE.Mesh(geo, heroMat);
  scene.add(hero);

  // ------------------------------------------------------------ plasma motes
  const MOTES = 2200;
  const motePos = new Float32Array(MOTES * 3);
  const moteData = [];
  for (let i = 0; i < MOTES; i++) {
    const r = Math.sqrt(rand()) * (R - 0.5), a = rand() * Math.PI * 2;
    moteData.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z0: rand() * L, v: 26 * (1 - (r / R) ** 2) + 2, s: rand() });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(moteData.map((m) => m.s)), 1));
  const moteMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1 }, uFog: { value: 0.0115 } },
    vertexShader: `attribute float seed; varying float vA; uniform float uScale; uniform float uFog;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z;
        gl_PointSize = uScale * (0.35 + seed * 0.5) * 300.0 / d; vA = exp(-uFog * uFog * d * d) * (0.25 + 0.5 * seed);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c));
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.42) * a * vA * 0.45, 1.0); }`,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  // ------------------------------------------------------------ lights
  const hemi = new THREE.HemisphereLight('#ff7a68', '#1a0204', 0.5);
  const key = new THREE.DirectionalLight('#ffe6da', 1.5); key.position.set(-40, 45, -10);
  const head = new THREE.PointLight('#ffd2c2', 80, 0, 2);
  const glow = new THREE.DirectionalLight('#ff5a3a', 0.9); glow.position.set(10, -20, 80);
  scene.add(hemi, key, head, glow);

  // ------------------------------------------------------------ choreography
  const DRIFT = 4; // µm/s the camera (and our hero cell) travel with the stream
  const HERO_LANE = new THREE.Vector3(6.5, -3.5, 0);
  // camera side for stop 1, and a hero pose whose disc normal sits ~60 deg off the view axis
  // so the biconcave dimple and the thick rim both read under raking light
  const SIDE = new THREE.Vector3(-0.42, 0.34, -1).normalize();
  const PRESENT_N = SIDE.clone().multiplyScalar(0.5).add(new THREE.Vector3(0.2, 0.86, 0)).normalize();
  const heroPresent = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), PRESENT_N);
  const tumble = new THREE.Quaternion(), qTmp = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const pos0 = new THREE.Vector3(), tgt0 = new THREE.Vector3(), pos1 = new THREE.Vector3();
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  const heroPos = new THREE.Vector3(), heroNormal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  function update(t, s, user) {
    const zc = DRIFT * t;
    // hero rides the stream ~34 µm ahead of the stop-0 camera; it tumbles, then presents itself
    heroPos.set(HERO_LANE.x, HERO_LANE.y, zc + 34);
    tumble.setFromAxisAngle(new THREE.Vector3(0.3, 1, 0.2).normalize(), t * 0.35).multiply(qTmp.setFromEuler(new THREE.Euler(0.6, 0, 0.9)));
    const present = easeInOutCubic(range(s, 0.15, 0.95));
    hero.quaternion.copy(tumble).slerp(heroPresent, present);
    const breathe = 1 + Math.sin(t * 1.1) * 0.006; // the membrane is soft
    hero.scale.set(breathe, 1 / breathe, breathe);
    hero.position.copy(heroPos);
    heroNormal.set(0, 1, 0).applyQuaternion(hero.quaternion);

    // stop 0: looking down the vessel; stop 1: alongside the hero; then into its face
    pos0.set(-7, 5, zc);
    tgt0.set(3, -2, zc + 70);
    const faceDir = heroNormal.clone();
    if (faceDir.dot(SIDE) < 0) faceDir.negate();
    pos1.copy(heroPos).addScaledVector(SIDE, 15.5);

    if (s < 0) {
      // arriving from the artery dive: glide down the lumen and settle into the stop-0 view
      const k = easeOutCubic(range(s, -0.64, 0));
      camPos.copy(pos0).add(new THREE.Vector3(2.5 * (1 - k), -1.5 * (1 - k), -110 * (1 - k)));
      camTgt.copy(tgt0).add(new THREE.Vector3(-2 * (1 - k), 1 * (1 - k), -40 * (1 - k)));
    } else if (s <= 1) {
      const eLook = easeInOutCubic(range(s, 0.0, 0.75));
      const ePos = easeInOutCubic(range(s, 0.1, 1));
      camPos.lerpVectors(pos0, pos1, ePos);
      // swing out toward the wall a little: a flown arc, not a slide
      camPos.x -= Math.sin(ePos * Math.PI) * 4;
      camPos.y += Math.sin(ePos * Math.PI) * 2.5;
      camTgt.lerpVectors(tgt0, heroPos, eLook);
    } else {
      const u = range(s, 1, 1.47);
      const turn = easeInOutCubic(range(u, 0, 0.65));
      const dir = pos1.clone().sub(heroPos).normalize().lerp(faceDir, turn).normalize();
      const dist = lerp(15.5, 0.43, easeInCubic(u));
      camPos.copy(heroPos).addScaledVector(dir, dist);
      camTgt.copy(heroPos);
    }
    poseCamera(camera, camPos, camTgt, user, up);
    head.position.copy(camera.position);
    // the head-light must not blow out the membrane as we touch it
    head.intensity = 80 * Math.min(1, (camera.position.distanceTo(heroPos) / 12) ** 2);
    wallMat.uniforms.uCam.value.copy(camera.position);
    wall.position.z = Math.round(camera.position.z / 26) * 26 + (L / 2 - BACK);

    // crowd flows past; wrap each cell into the window around the camera
    const zMin = camera.position.z - BACK;
    for (let i = 0; i < COUNT; i++) {
      const c = cells[i];
      let z = c.z0 + c.v * t;
      z = zMin + (((z - zMin) % L) + L) % L;
      qTmp.setFromAxisAngle(c.axis, c.phase + c.spin * t).multiply(c.base);
      // keep a little room around the hero so it stays readable
      const dHero = Math.hypot(c.x - heroPos.x, c.y - heroPos.y, z - heroPos.z);
      const sc = smooth(range(dHero, 7, 12)) * 0.999 + 0.001;
      m4.compose(new THREE.Vector3(c.x, c.y, z), qTmp, one.clone().multiplyScalar(sc));
      crowd.setMatrixAt(i, m4);
    }
    crowd.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MOTES; i++) {
      const m = moteData[i];
      let z = m.z0 + m.v * t;
      z = zMin + (((z - zMin) % L) + L) % L;
      motePos[3 * i] = m.x; motePos[3 * i + 1] = m.y; motePos[3 * i + 2] = z;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  /** Label anchor: the hero cell. */
  function anchor() { return heroPos.clone(); }

  return { scene, camera, update, anchor };
}
