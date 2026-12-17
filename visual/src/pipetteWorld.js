// Pipette world, units = millimetres. Part 2, the practical rehearsal (local scene positions):
//   1  The micropipette (hero, slowly turning; the presenter can rotate and zoom it)
//   2  Parts: plunger, tip ejector, volume adjustment knob, volume indicator, tip
//   3  Millilitres and microlitres: the indicator reads 0 2 0 = 20 µL = 0.020 mL
//   4  Setting the volume: the knob turns, the indicator rolls to 1 5 0 = 150 µL
//   5  Stay inside the range: 2 5 0 is outside this pipette's 20-200 µL
//   6-7  Forward mode: first stop to aspirate; first then second stop to dispense everything
//   8-9  Reverse mode (viscous or foaming liquids): second stop to aspirate; first stop to
//        dispense; a residue stays in the tip and is discarded with it
//   10-11 Repeat mode: aspirate once, then dispense equal aliquots into four tubes
// A generic air-displacement pipette of the 20-200 µL class (yellow button and yellow tips, the
// usual colour code); no brand. Everything here is made in code.
//
// Two ways to drive the instrument:
// - Scripted (the page on its own): all motion is keyed on L, so each demonstration plays during
//   the fly-in to its stop and holds when it arrives.
// - Live (the presenter connected): once applyState carries `pipette` {mode, plunger 0|1|2,
//   volumeUL}, every instrument value comes from it and nothing scripted moves the instrument.
//   The plunger eases to the live stop; the wheels roll to the live volume (hundreds, tens, ones,
//   and the tenths in their own window); the liquid follows the plunger's travel, drawn in when it
//   is released with the tip in the source and pushed out when it is pressed at the destination;
//   the mode picks the tubes and the plunger strokes. The camera and the stop's place (source or
//   destination) still come from the journey.
import * as THREE from 'three';
import { range, smooth, smoother, lerp, mulberry32, window4, clamp01 } from './ease.js';
import { poseCamera, keyPath } from './camera.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const V2 = (x, y) => new THREE.Vector2(x, y);

// plunger travel (mm): first stop and second stop (blow-out)
const STOP1 = 9, STOP2 = 13.5;
// wheel angle that puts digit 0 in the window (calibrated on a render)
const WHEEL0 = Math.PI / 10;

/** Keyframed scalar tracks: track(name) = [[L, value], ...]; eased between keys. */
function tracks(def) {
  const out = {};
  for (const [name, keys] of Object.entries(def)) {
    out[name] = (L) => {
      if (L <= keys[0][0]) return keys[0][1];
      for (let i = 0; i < keys.length - 1; i++) {
        const [a, va] = keys[i], [b, vb] = keys[i + 1];
        if (L <= b) return lerp(va, vb, smoother(range(L, a, b)));
      }
      return keys[keys.length - 1][1];
    };
  }
  return out;
}

function digitTexture(ink = '#16181d') {
  // one wheel: digits 0-9 around the rim. The rim runs vertically on screen (the wheel's axis is
  // horizontal), so the strip is drawn along x with each digit turned upright for that direction.
  const c = document.createElement('canvas');
  c.width = 1280; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = ink;
  g.font = '600 104px Inter, "Helvetica Neue", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let d = 0; d < 10; d++) {
    g.save();
    g.translate(d * 128 + 64, 64);
    g.rotate(Math.PI / 2);
    g.fillText(String(d), 0, 6);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A 1.5 mL microtube (or a 0.2 mL strip tube when small), open; outer shell only. */
function tubeProfile(small) {
  const s = small ? 0.55 : 1;
  const H = small ? 21 : 40;
  const pts = [V2(0.01, 0), V2(1.2 * s, 0.3), V2(1.8 * s, 2), V2(4.9 * s, H * 0.45), V2(5.1 * s, H - 2), V2(5.6 * s, H - 1), V2(5.6 * s, H), V2(4.6 * s, H), V2(4.5 * s, H - 2), V2(4.3 * s, H * 0.46), V2(1.3 * s, 2.4), V2(0.01, 1)];
  return { pts, H, rIn: 4.3 * s, coneTop: H * 0.46, s };
}

export function createPipetteWorld({ envTex, aspect }) {
  const scene = new THREE.Scene();
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(30, aspect, 1, 20000);
  const rand = mulberry32(41);

  // ------------------------------------------------------------ materials
  const plastic = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.r ?? 0.5, clearcoat: o.cc ?? 0.2, clearcoatRoughness: 0.45,
    envMapIntensity: o.env ?? 0.32, transparent: true, ...o.extra });
  const bodyMat = plastic('#9aa2af', { r: 0.48 });
  const greyMat = plastic('#5d6472', { r: 0.5 });
  const darkMat = plastic('#20242c', { r: 0.6, cc: 0.1 });
  const yellowMat = plastic('#e8a90e', { r: 0.36, cc: 0.5 });
  const knurlMat = plastic('#7d8593', { r: 0.5 });
  const tipMat = new THREE.MeshPhysicalMaterial({ color: '#f2cf55', roughness: 0.2, transparent: true, opacity: 0.3, clearcoat: 0.6,
    envMapIntensity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const tubeMat = new THREE.MeshPhysicalMaterial({ color: '#c9d6ea', roughness: 0.25, transparent: true, opacity: 0.2, clearcoat: 0.5,
    envMapIntensity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const liquid = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 0.8, transparent: true, opacity: 0.92,
    emissive: c, emissiveIntensity: 0.55, envMapIntensity: 0.4 });
  const BLUE = '#2f8fff', AMBER = '#ffad3a';
  const blueMat = liquid(BLUE), amberMat = liquid(AMBER);
  const fadeMats = [bodyMat, greyMat, darkMat, yellowMat, knurlMat];

  // ------------------------------------------------------------ the pipette (local: y = 0 at the tip's end)
  const pip = new THREE.Group();
  const lathe = (pts, mat, seg = 64) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat); pip.add(m); return m; };
  // disposable tip (y 0-58) and the liquid column inside it
  const tipGroup = new THREE.Group();
  pip.add(tipGroup);
  const tipProfile = [V2(0.32, 0), V2(0.45, 0), V2(1.1, 12), V2(2.0, 34), V2(3.1, 52), V2(3.6, 55), V2(3.7, 58), V2(3.3, 58)];
  const tipMesh = new THREE.Mesh(new THREE.LatheGeometry(tipProfile, 48), tipMat);
  tipMesh.renderOrder = 6;
  tipGroup.add(tipMesh);
  // liquid: a cone from the tip's end; uniform scale keeps it matching the tip's taper
  const TIP_SLOPE = (2.0 - 0.45) / 34; // radius per mm, lower tip
  const tipLiquidGeo = new THREE.CylinderGeometry(0.45 + TIP_SLOPE * 40, 0.3, 40, 32, 1, false);
  tipLiquidGeo.translate(0, 20, 0);
  const tipLiquid = new THREE.Mesh(tipLiquidGeo, blueMat.clone());
  tipLiquid.renderOrder = 5;
  tipGroup.add(tipLiquid);
  /** liquid height (mm) in the tip for a volume (µL): calibrated so 200 µL fills ~34 mm */
  const tipHeight = (ul) => (ul <= 0 ? 0 : 34 * Math.cbrt(ul / 200));
  // nozzle (tip cone) and shaft
  lathe([V2(0.01, 50), V2(2.6, 50), V2(3.2, 58), V2(3.6, 70), V2(4.4, 76), V2(5.2, 100), V2(7.6, 136), V2(9.6, 146), V2(0.01, 146)], bodyMat);
  // tip-ejector collar (slides down to push the tip off) and its arm
  const ejector = new THREE.Group();
  pip.add(ejector);
  const collar = new THREE.Mesh(new THREE.LatheGeometry([V2(4.2, 62), V2(6.4, 62), V2(6.6, 68), V2(5.4, 80), V2(4.6, 80)], 48), greyMat);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 70, 2.4), greyMat);
  arm.position.set(6.6, 112, 0); arm.rotation.z = -0.045;
  ejector.add(collar, arm);
  // handle: a gently waisted body, with a finger hook at the back
  lathe([V2(0.01, 144), V2(10.5, 144), V2(13.2, 152), V2(14.2, 170), V2(13.4, 192), V2(14.6, 214), V2(13.8, 226), V2(11.5, 230), V2(0.01, 230)], bodyMat, 72);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(7.5, 3.6, 16, 32, Math.PI * 1.15), bodyMat);
  hook.position.set(0, 218, -15.5); hook.rotation.set(0, Math.PI / 2, Math.PI * 0.95);
  pip.add(hook);
  // volume adjustment knob: a knurled ring on top of the handle
  const knob = new THREE.Group();
  const knobCore = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 11.8, 10, 48), knurlMat);
  knob.add(knobCore);
  const ridge = new THREE.BoxGeometry(1.1, 9.4, 1.4);
  for (let k = 0; k < 36; k++) { const r = new THREE.Mesh(ridge, knurlMat); const a = (k / 36) * Math.PI * 2; r.position.set(Math.cos(a) * 11.8, 0, Math.sin(a) * 11.8); r.rotation.y = -a; knob.add(r); }
  knob.position.y = 235.5;
  pip.add(knob);
  // plunger: rod and the yellow push button (moves down to the first and second stops)
  const plunger = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 22, 24), greyMat); rod.position.y = 246;
  const button = new THREE.Mesh(new THREE.LatheGeometry([V2(0.01, 252), V2(7.4, 252), V2(7.8, 254), V2(7.8, 262), V2(6.6, 264.5), V2(0.01, 265.5)], 48), yellowMat);
  plunger.add(rod, button);
  pip.add(plunger);
  // tip-ejector button beside the plunger
  const ejBtn = new THREE.Group();
  const ejStem = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 16, 16), greyMat); ejStem.position.set(0, 236, 0);
  const ejCap = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 6, 32), greyMat); ejCap.position.set(0, 245, 0);
  ejBtn.add(ejStem, ejCap);
  ejBtn.position.set(15.5, 0, -3);
  pip.add(ejBtn);
  // volume indicator: a window on the front of the handle, three digit wheels behind glass
  // bezel: a dark plate with a slot that shows one digit per wheel
  const bezelShape = new THREE.Shape();
  bezelShape.moveTo(-12, -6); bezelShape.lineTo(12, -6); bezelShape.lineTo(12, 6); bezelShape.lineTo(-12, 6); bezelShape.lineTo(-12, -6);
  const slot = new THREE.Path(); slot.moveTo(-9.6, -2.7); slot.lineTo(9.6, -2.7); slot.lineTo(9.6, 2.7); slot.lineTo(-9.6, 2.7); slot.lineTo(-9.6, -2.7);
  bezelShape.holes.push(slot);
  const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(bezelShape, { depth: 2.2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3 }), darkMat);
  bezel.position.set(0, 184, 13.6);
  pip.add(bezel);
  const recess = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 0.5), darkMat); recess.position.set(0, 184, 7.6); pip.add(recess);
  const digitTex = digitTexture();
  const wheelMat = new THREE.MeshStandardMaterial({ map: digitTex, roughness: 0.5, emissive: '#ffffff', emissiveMap: digitTex, emissiveIntensity: 0.18, transparent: true });
  const wheels = [-6.3, 0, 6.3].map((x) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 5.6, 48, 1, true), wheelMat);
    w.rotation.z = Math.PI / 2; // axis along x
    const holder = new THREE.Group();
    holder.position.set(x, 184, 8.4);
    holder.add(w);
    pip.add(holder);
    return holder;
  });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false });
  const warnMat = new THREE.MeshBasicMaterial({ color: '#ff3b47', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 5.6), glassMat); glass.position.set(0, 184, 16.0);
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 5.6), warnMat); warn.position.set(0, 184, 16.1);
  pip.add(glass, warn);
  // tenths of a µL: their own small window under the ones, red digits, a decimal point beside it
  const TY = 172;
  const tShape = new THREE.Shape();
  tShape.moveTo(1.0, TY - 5.6); tShape.lineTo(10.2, TY - 5.6); tShape.lineTo(10.2, TY + 5.3); tShape.lineTo(1.0, TY + 5.3); tShape.lineTo(1.0, TY - 5.6);
  const tSlot = new THREE.Path(); tSlot.moveTo(3.4, TY - 2.6); tSlot.lineTo(9.2, TY - 2.6); tSlot.lineTo(9.2, TY + 2.6); tSlot.lineTo(3.4, TY + 2.6); tSlot.lineTo(3.4, TY - 2.6);
  tShape.holes.push(tSlot);
  const tBezel = new THREE.Mesh(new THREE.ExtrudeGeometry(tShape, { depth: 2.2, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.4, bevelSegments: 3 }), darkMat);
  tBezel.position.z = 13.6;
  const tRecess = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 0.5), darkMat); tRecess.position.set(6.3, TY, 7.6);
  const tenthsMat = new THREE.MeshStandardMaterial({ map: digitTexture('#c4262e'), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.18, transparent: true });
  tenthsMat.emissiveMap = tenthsMat.map;
  const tWheel = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 5.6, 48, 1, true), tenthsMat);
  tWheel.rotation.z = Math.PI / 2;
  const tenthsWheel = new THREE.Group(); tenthsWheel.position.set(6.3, TY, 8.4); tenthsWheel.add(tWheel);
  const dotMat = new THREE.MeshBasicMaterial({ color: '#e9edf3', transparent: true });
  const point = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), dotMat); point.position.set(2.3, TY - 1.9, 16.25);
  const tGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.2), glassMat); tGlass.position.set(6.3, TY, 16.0);
  pip.add(tBezel, tRecess, tenthsWheel, point, tGlass);
  // plunger-stop gauge (teaching aid beside the button): rest, first stop, second stop
  const gauge = new THREE.Group();
  const gaugeMat = new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0, depthWrite: false });
  const G0 = 86, GK = 1.6; // gauge top (rest) and scale
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, STOP2 * GK + 3, 8), gaugeMat); rail.position.y = G0 - (STOP2 * GK) / 2;
  gauge.add(rail);
  const notchGeo = new THREE.TorusGeometry(1.5, 0.3, 8, 24);
  const notches = [0, STOP1, STOP2].map((d) => { const n = new THREE.Mesh(notchGeo, gaugeMat); n.position.y = G0 - d * GK; n.rotation.x = Math.PI / 2; gauge.add(n); return n; });
  const gaugeDot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false }));
  gauge.add(gaugeDot);
  gauge.position.set(-13, 0, 4);
  pip.add(gauge);
  scene.add(pip);

  // a spent tip, falling into the waste when ejected
  const oldTip = new THREE.Mesh(tipMesh.geometry, tipMat.clone());
  const oldLiquid = new THREE.Mesh(tipLiquidGeo, amberMat.clone());
  oldTip.add(oldLiquid);
  scene.add(oldTip);

  // ------------------------------------------------------------ bench, rack, tubes
  const bench = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshStandardMaterial({ color: '#10151f', roughness: 0.82, envMapIntensity: 0.06, transparent: true }));
  bench.rotation.x = -Math.PI / 2; bench.position.y = -0.2;
  scene.add(bench);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(130, 5, 24), new THREE.MeshStandardMaterial({ color: '#2a4f9e', roughness: 0.6, envMapIntensity: 0.15, transparent: true }));
  rack.position.set(0, 2.5, 0);
  scene.add(rack);
  const TUBES = {
    V: { x: -50, vol: 1000, mat: amberMat, small: false },   // glycerol (viscous)
    S: { x: -32, vol: 1000, mat: blueMat, small: false },    // source
    D: { x: -14, vol: 0, mat: blueMat, small: false },       // forward-mode destination
    R: { x: 4, vol: 0, mat: amberMat, small: false },        // reverse-mode destination
    W0: { x: 22, vol: 0, mat: blueMat, small: true }, W1: { x: 32, vol: 0, mat: blueMat, small: true },
    W2: { x: 42, vol: 0, mat: blueMat, small: true }, W3: { x: 52, vol: 0, mat: blueMat, small: true },
  };
  const tubeShells = [];
  for (const t of Object.values(TUBES)) {
    const pr = tubeProfile(t.small);
    t.H = pr.H; t.rIn = pr.rIn; t.coneTop = pr.coneTop;
    const shell = new THREE.Mesh(new THREE.LatheGeometry(pr.pts, 40), tubeMat);
    shell.position.set(t.x, 0, 0);
    shell.renderOrder = 7;
    scene.add(shell);
    tubeShells.push(shell);
    // liquid: a cone (bottom) and a cylinder whose height follows the volume
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(pr.rIn - 0.15, 1.1 * pr.s, pr.coneTop - 1.2, 28), t.mat);
    cone.position.set(t.x, 1.2 + (pr.coneTop - 1.2) / 2, 0);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(pr.rIn - 0.15, pr.rIn - 0.15, 1, 28), t.mat);
    scene.add(cone, cyl);
    t.cone = cone; t.cyl = cyl;
    t.coneVol = t.small ? 40 : 250; // µL held by the conical part
    t.area = Math.PI * (pr.rIn - 0.15) ** 2; // mm² -> µL per mm
  }
  /** liquid level (mm above the tube's bottom) for a volume in µL */
  const level = (t, ul) => (ul <= 0 ? 0 : ul < t.coneVol ? 1.2 + (t.coneTop - 1.2) * Math.cbrt(ul / t.coneVol) : t.coneTop + (ul - t.coneVol) / t.area);
  function setTube(t, ul) {
    t.vol = ul;
    const coneK = ul <= 0 ? 0 : ul < t.coneVol ? Math.cbrt(ul / t.coneVol) : 1;
    t.cone.visible = coneK > 0.01;
    t.cone.scale.setScalar(Math.max(coneK, 1e-3));
    t.cone.position.y = 1.2 + ((t.coneTop - 1.2) * coneK) / 2;
    const h = ul > t.coneVol ? (ul - t.coneVol) / t.area : 0;
    t.cyl.visible = h > 0.05;
    t.cyl.scale.y = Math.max(h, 1e-3);
    t.cyl.position.set(t.x, t.coneTop + h / 2, 0);
  }
  // falling drops while dispensing
  const DROPS = 6;
  const drops = Array.from({ length: DROPS }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), blueMat); scene.add(m); return m; });

  // ------------------------------------------------------------ the script
  const H = { x: 0, y: 46, z: 150 }; // hero position (tip end), in front of the rack
  const above = (t) => t.H + 14; // tip end just above a tube
  const dip = (t, ul) => level(t, ul) - 4; // tip end 4 mm below the surface
  const T = TUBES;
  const tr = tracks({
    // tip end position and tilt
    px: [[0, H.x], [5.1, H.x], [5.35, T.S.x], [6.08, T.S.x], [6.25, T.D.x + 2.6], [7.0, T.D.x + 2.6], [7.4, T.V.x], [8.08, T.V.x], [8.25, T.R.x + 2.6], [9.0, T.R.x + 2.6], [9.3, T.S.x], [10.05, T.S.x],
      [10.15, T.W0.x + 1.2], [10.33, T.W0.x + 1.2], [10.39, T.W1.x + 1.2], [10.53, T.W1.x + 1.2], [10.59, T.W2.x + 1.2], [10.73, T.W2.x + 1.2], [10.79, T.W3.x + 1.2]],
    py: [[0, H.y], [5.1, H.y], [5.35, above(T.S)], [5.5, above(T.S)], [5.62, dip(T.S, 1000)], [5.88, dip(T.S, 900)], [6.0, above(T.S)],
      [6.25, 8], [6.8, 8], [6.92, 30], [7.0, 34], [7.4, above(T.V)], [7.55, above(T.V)], [7.66, dip(T.V, 1000)], [7.94, dip(T.V, 870)], [8.04, above(T.V)],
      [8.25, 8], [8.7, 8], [8.86, 36], [9.3, above(T.S)], [9.45, above(T.S)], [9.56, dip(T.S, 900)], [9.84, dip(T.S, 780)], [10.0, above(T.S)],
      [10.15, 9], [10.33, 9], [10.36, 13], [10.39, 9], [10.53, 9], [10.56, 13], [10.59, 9], [10.73, 9], [10.76, 13], [10.79, 9], [10.92, 9], [11.0, 16]],
    pz: [[0, H.z], [5.1, H.z], [5.35, 0]],
    tilt: [[0, 0], [6.1, 0], [6.25, 0.16], [6.9, 0.16], [7.0, 0], [8.1, 0], [8.25, 0.16], [8.86, 0.16], [9.0, 0]],
    // plunger depth (mm)
    plunger: [[0, 0], [5.38, 0], [5.5, STOP1], [5.62, STOP1], [5.88, 0], [6.28, 0], [6.48, STOP1], [6.62, STOP1], [6.74, STOP2], [6.92, STOP2], [6.98, 0],
      [7.42, 0], [7.55, STOP2], [7.66, STOP2], [7.94, 0], [8.28, 0], [8.6, STOP1], [9.0, STOP1], [9.06, 0], [9.32, 0], [9.45, STOP2], [9.56, STOP2], [9.84, 0],
      [10.16, 0], [10.3, STOP1 * 0.25], [10.39, STOP1 * 0.25], [10.5, STOP1 * 0.5], [10.59, STOP1 * 0.5], [10.7, STOP1 * 0.75], [10.79, STOP1 * 0.75], [10.9, STOP1]],
    // µL in the tip
    tip: [[0, 0], [5.62, 0], [5.88, 100], [6.48, 100], [6.62, 4], [6.74, 0], [7.66, 0], [7.94, 130], [8.28, 130], [8.6, 30], [9.12, 30], [9.13, 0], [9.56, 0], [9.84, 120],
      [10.16, 120], [10.3, 95], [10.39, 95], [10.5, 70], [10.59, 70], [10.7, 45], [10.79, 45], [10.9, 20]],
    // tube volumes
    S: [[0, 1000], [5.62, 1000], [5.88, 900], [9.56, 900], [9.84, 780]],
    D: [[0, 0], [6.48, 0], [6.62, 96], [6.74, 100]],
    V: [[0, 1000], [7.66, 1000], [7.94, 870]],
    R: [[0, 0], [8.28, 0], [8.6, 100]],
    W0: [[0, 0], [10.16, 0], [10.3, 25]], W1: [[0, 0], [10.39, 0], [10.5, 25]], W2: [[0, 0], [10.59, 0], [10.7, 25]], W3: [[0, 0], [10.79, 0], [10.9, 25]],
    // indicator (µL) and the knob turning with it
    vol: [[0, 20], [3.25, 20], [3.9, 150], [4.25, 150], [4.85, 250], [5.05, 250], [5.32, 100], [9.25, 100], [9.42, 25]],
    // tip ejector: pressed to swap tips after forward mode and after reverse mode
    eject: [[0, 0], [7.04, 0], [7.1, 1], [7.16, 0], [9.04, 0], [9.1, 1], [9.16, 0]],
  });
  // liquid colour of the tip: blue (forward, repeat), amber glycerol (reverse)
  const tipColour = (L) => (L > 7.3 && L < 9.12 ? AMBER : BLUE);
  // which tube receives drops, when: [start, end, tube, colour]
  const POURS = [[6.48, 6.74, 'D', BLUE], [8.28, 8.6, 'R', AMBER], [10.16, 10.3, 'W0', BLUE], [10.39, 10.5, 'W1', BLUE], [10.59, 10.7, 'W2', BLUE], [10.79, 10.9, 'W3', BLUE]];
  // tip swaps: the spent tip falls, a fresh tip appears
  const SWAPS = [[7.1, 7.35, BLUE, 0], [9.1, 9.35, AMBER, 30]];

  // ------------------------------------------------------------ live instrument (presenter state)
  const MODES = ['forward', 'reverse', 'repeat'];
  const LEVEL = [0, STOP1, STOP2];
  let live = false;
  const liveIn = { mode: 'forward', plunger: 0, volumeUL: 20 };
  const sim = {
    depth: 0, vol: 20, wheelA: [0, 2, 0, 0], content: 0, colour: BLUE, k: 0, delivered: 0,
    lastMode: 'forward', lastPlace: 'air', swap: 1, swapContent: 0, swapColour: BLUE, pourT: 0, pourTube: 'D', clock: 0,
    pose: null, L: 0, tubes: { V: 1000, S: 1000, D: 0, R: 0, W0: 0, W1: 0, W2: 0, W3: 0 },
  };
  /** accept one presenter payload; anything malformed or out of range is ignored (the last good value stays) */
  function setLive(p) {
    if (!p || typeof p !== 'object') return;
    live = true;
    if (MODES.includes(p.mode)) liveIn.mode = p.mode;
    if ([0, 1, 2].includes(p.plunger)) liveIn.plunger = p.plunger;
    const ul = p.volumeUL;
    if (Number.isFinite(ul) && ul >= 20 && ul <= 200 && Math.abs(ul * 5 - Math.round(ul * 5)) < 1e-6) liveIn.volumeUL = Math.round(ul * 5) / 5;
  }
  const readout = (ul) => { const [whole, frac] = ul.toFixed(1).split('.'); return { indicator: whole.padStart(3, '0'), tenths: '.' + frac }; };
  // the extra drawn past the first stop, and how many aliquots one repeat fill holds (a 200 µL tip)
  const extraOf = (V) => 0.3 * V;
  const aliquotsOf = (V) => Math.max(1, Math.min(4, Math.floor(200 / V)));
  /** volume displaced by the plunger at a depth: the first stop is the set volume */
  function stroke(depth, V, mode) {
    const full = mode === 'repeat' ? aliquotsOf(V) * V + extraOf(V) : V + extraOf(V);
    return depth <= STOP1 ? (depth / STOP1) * V : V + ((depth - STOP1) / (STOP2 - STOP1)) * (full - V);
  }
  /** where the tip is at a local story position: in the source, at the destination, or in the air */
  function placeAt(L) {
    const k = Math.round(L);
    if (k < 6 || k > 11 || Math.abs(L - k) > 0.12) return 'air';
    return k % 2 === 0 ? 'source' : 'dest';
  }
  const sourceKey = () => (liveIn.mode === 'reverse' ? 'V' : 'S');
  const destKey = () => (liveIn.mode === 'forward' ? 'D' : liveIn.mode === 'reverse' ? 'R' : 'W' + sim.k);
  const CAP = { V: 1400, S: 1400, D: 1400, R: 1400, W0: 160, W1: 160, W2: 160, W3: 160 };
  /** the tip's pose at a demonstration stop (6-11), for the live mode */
  function poseAt(k) {
    if (k % 2 === 0) { const key = sourceKey(), t = TUBES[key]; return { x: t.x, y: dip(t, sim.tubes[key]), z: 0, tilt: 0, hi: above(t) }; }
    if (liveIn.mode === 'repeat') { const t = TUBES['W' + sim.k]; return { x: t.x + 1.2, y: 9, z: 0, tilt: 0, hi: above(t) }; }
    const t = liveIn.mode === 'forward' ? TUBES.D : TUBES.R;
    return { x: t.x + 2.6, y: 8, z: 0, tilt: 0.16, hi: above(t) };
  }
  /** the live pose along the story: lift out of one tube, move across, lower into the next */
  function livePose(L) {
    if (L <= 5.1) return { x: H.x, y: H.y, z: H.z, tilt: 0 };
    if (L < 6) {
      const b = poseAt(6), f = smoother(range(L, 5.1, 5.4)), down = smooth(range(L, 5.5, 5.85));
      return { x: lerp(H.x, b.x, f), y: lerp(lerp(H.y, b.hi, f), b.y, down), z: lerp(H.z, b.z, f), tilt: 0 };
    }
    if (L >= 11) return poseAt(11);
    const a = Math.floor(L), f = L - a, pa = poseAt(a), pb = poseAt(a + 1);
    const top = Math.max(pa.hi, pb.hi), move = smoother(range(f, 0.25, 0.75));
    const y = f < 0.5 ? lerp(pa.y, top, smooth(range(f, 0, 0.3))) : lerp(top, pb.y, smooth(range(f, 0.7, 1)));
    return { x: lerp(pa.x, pb.x, move), y, z: 0, tilt: lerp(pa.tilt, pb.tilt, move) };
  }
  const approach = (cur, target, dt, tau) => cur + (target - cur) * (1 - Math.exp(-dt / tau));
  /** advance the live instrument by real time (it keeps answering while the scene is frozen) */
  function tick(dt, L) {
    if (!live) return;
    dt = Math.min(Math.max(dt, 0), 0.1);
    sim.clock += dt; sim.L = L;
    const mode = liveIn.mode, V = liveIn.volumeUL;
    // a new mode, or going back from a destination to a source, means a fresh tip
    const place = placeAt(L);
    if ((mode !== sim.lastMode && sim.content > 0.05) || (place === 'source' && sim.lastPlace === 'dest')) {
      sim.swap = 0; sim.swapContent = sim.content; sim.swapColour = sim.colour; sim.content = 0; sim.k = 0; sim.delivered = 0;
    }
    sim.lastMode = mode;
    if (place !== 'air') sim.lastPlace = place;
    if (sim.swap < 1) sim.swap = Math.min(1, sim.swap + dt / 0.8);
    // plunger: eases to the live stop, never jumps
    const target = LEVEL[liveIn.plunger], before = sim.depth;
    sim.depth = Math.abs(target - sim.depth) < 0.003 ? target : approach(sim.depth, target, dt, 0.07);
    const du = stroke(sim.depth, V, mode) - stroke(before, V, mode); // same V and mode for both ends
    if (sim.swap >= 1 && du !== 0) {
      if (place === 'source') {
        const key = sourceKey();
        if (du > 0) { const out = Math.min(sim.content, du); sim.content -= out; sim.tubes[key] += out; } // pressing in the liquid: back to the source
        else { sim.content += -du; sim.tubes[key] -= -du; sim.colour = key === 'V' ? AMBER : BLUE; if (mode === 'repeat') { sim.k = 0; sim.delivered = 0; } }
      } else if (place === 'dest' && du > 0) {
        const key = destKey(), out = Math.min(sim.content, du);
        if (out > 0) { sim.content -= out; sim.tubes[key] += out; sim.pourT = 0.35; sim.pourTube = key; if (mode === 'repeat') sim.delivered += out; }
      }
    }
    // repeat mode: once a press has delivered an aliquot and the plunger is back, move to the next tube
    if (mode === 'repeat' && place === 'dest' && sim.depth < 0.4 && sim.delivered >= 0.5 * V) { sim.k = Math.min(3, sim.k + 1); sim.delivered = 0; }
    for (const key of Object.keys(sim.tubes)) sim.tubes[key] = Math.min(CAP[key], Math.max(0, sim.tubes[key]));
    sim.content = Math.max(0, sim.content);
    sim.pourT = Math.max(0, sim.pourT - dt);
    // indicator: each wheel rolls to its own digit by the shorter way round
    sim.vol = Math.abs(V - sim.vol) < 1e-3 ? V : approach(sim.vol, V, dt, 0.12);
    const tenths = Math.round(V * 10), want = [Math.floor(tenths / 1000) % 10, Math.floor(tenths / 100) % 10, Math.floor(tenths / 10) % 10, tenths % 10];
    sim.wheelA = sim.wheelA.map((a, i) => { const t = want[i] + 10 * Math.round((a - want[i]) / 10); return Math.abs(t - a) < 1e-3 ? t : approach(a, t, dt, 0.09); });
    // the tip's pose: the story's path, eased so a live change (mode, next tube) glides
    const goal = livePose(L);
    if (!sim.pose) sim.pose = { ...goal };
    for (const k of ['x', 'y', 'z', 'tilt']) sim.pose[k] = approach(sim.pose[k], goal[k], dt, 0.14);
  }
  /** the live values for captions (null when the page runs on its own) */
  function liveInfo() {
    if (!live) return null;
    const V = liveIn.volumeUL;
    return { mode: liveIn.mode, plunger: liveIn.plunger, volumeUL: V, ...readout(V), content: sim.content, tubes: sim.tubes, k: sim.k,
      aliquots: aliquotsOf(V), wellsFilled: ['W0', 'W1', 'W2', 'W3'].filter((w) => sim.tubes[w] > 0.05).length };
  }

  // ------------------------------------------------------------ lights, camera
  const key = new THREE.DirectionalLight('#fff4e8', 1.25); key.position.set(-300, 600, 500);
  const rim = new THREE.DirectionalLight('#9cc8ff', 1.4); rim.position.set(500, 300, -600);
  const fill = new THREE.HemisphereLight('#3a4a6a', '#0a0c12', 0.4);
  scene.add(key, rim, fill);
  const hero = v(H.x, H.y + 130, H.z);
  const win = v(H.x, H.y + 184, H.z + 14);
  const rackC = v(0, 30, 0);
  const keys = keyPath([
    { L: 0.3, pos: hero.clone().add(v(-160, 120, 1100)), tgt: hero.clone() },
    { L: 1, stop: true, pos: hero.clone().add(v(-60, 40, 590)), tgt: hero.clone().add(v(-40, -6, 0)) },
    { L: 2, stop: true, pos: hero.clone().add(v(150, 40, 560)), tgt: hero.clone().add(v(0, 8, 0)) },
    { L: 3, stop: true, pos: win.clone().add(v(14, 8, 92)), tgt: win.clone().add(v(0, 1, 0)) },
    { L: 4, stop: true, pos: win.clone().add(v(40, 50, 170)), tgt: win.clone().add(v(0, 22, 0)) },
    { L: 5, stop: true, pos: win.clone().add(v(30, 18, 120)), tgt: win.clone().add(v(0, 8, 0)) },
    { L: 5.5, pos: rackC.clone().add(v(-120, 200, 620)), tgt: rackC.clone().add(v(-20, 60, 0)) },
    { L: 6, stop: true, pos: v(T.S.x - 26, 96, 330), tgt: v(T.S.x + 22, 62, 0) },
    { L: 7, stop: true, pos: v(T.D.x - 24, 86, 320), tgt: v(T.D.x + 22, 52, 0) },
    { L: 8, stop: true, pos: v(T.V.x - 26, 96, 330), tgt: v(T.V.x + 22, 62, 0) },
    { L: 9, stop: true, pos: v(T.R.x - 24, 90, 320), tgt: v(T.R.x + 22, 56, 0) },
    { L: 10, stop: true, pos: v(T.S.x - 22, 96, 330), tgt: v(T.S.x + 24, 62, 0) },
    { L: 11, stop: true, pos: v(T.W1.x - 14, 80, 300), tgt: v(T.W1.x + 16, 40, 0) },
  ]);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  let state = { L: 0 };

  function update(time, L, user) {
    keys(Math.max(0.3, Math.min(11, L)), camPos, camTgt);
    poseCamera(camera, camPos, camTgt, user);
    const appear = smooth(range(L, 0.3, 0.75));
    for (const m of fadeMats) { m.opacity = appear; m.depthWrite = appear > 0.98; }
    tipMat.opacity = 0.34 * appear;
    // hero turntable (eases out once the parts are named)
    const turn = window4(L, 0.3, 0.8, 1.15, 1.75);
    const spin = Math.sin(time * 0.35) * 0.75 * turn - 0.35 * window4(L, 1.2, 1.9, 2.4, 2.9);
    if (live && sim.pose) {
      pip.position.set(sim.pose.x, sim.pose.y, sim.pose.z);
      pip.rotation.set(0, spin, -sim.pose.tilt);
    } else {
      pip.position.set(tr.px(L), tr.py(L), tr.pz(L));
      pip.rotation.set(0, spin, -tr.tilt(L));
    }
    // plunger, ejector
    const depth = live ? sim.depth : tr.plunger(L);
    plunger.position.y = -depth;
    const ej = live ? window4(sim.swap, 0, 0.12, 0.2, 0.36) : tr.eject(L);
    ejBtn.position.y = -ej * 4; ejector.position.y = -ej * 6;
    // indicator: hundreds, tens, ones of µL in the main window; tenths in their own window
    const ul = live ? sim.vol : tr.vol(L);
    if (live) {
      sim.wheelA.slice(0, 3).forEach((d, k) => (wheels[k].rotation.x = WHEEL0 + (d / 10) * Math.PI * 2));
      tenthsWheel.rotation.x = WHEEL0 + (sim.wheelA[3] / 10) * Math.PI * 2;
    } else {
      const digits = [ul / 100, (ul / 10) % 10, ul % 10];
      // a lower wheel carries over smoothly only while the next one rolls: show whole digits except during the roll
      wheels.forEach((w, k) => { const d = k === 2 ? digits[2] : Math.floor(digits[k] + 1e-6) + smooth(clamp01((digits[k] % 1) * 10 - 9)); w.rotation.x = WHEEL0 + (d / 10) * Math.PI * 2; });
      tenthsWheel.rotation.x = WHEEL0; // the scripted demonstration uses whole microlitres
    }
    knob.rotation.y = -(ul / 100) * Math.PI * 2;
    // the scripted demonstration shows 250 in red; live settings outside 20-200 never arrive (the presenter refuses them)
    const out = !live && ul > 200.5 ? smooth(range(ul, 200, 230)) : 0;
    warnMat.opacity = out * (0.35 + 0.15 * Math.sin(time * 5));
    // gauge: while the stops are being taught, and whenever the live plunger is pressed
    const g = Math.max(window4(L, 5.3, 5.5, 10.95, 11.4), live ? smooth(clamp01(depth / 2)) : 0) * appear;
    gaugeMat.opacity = g * 0.75;
    gaugeDot.material.opacity = g;
    gaugeDot.position.y = G0 - depth * GK;
    // liquid in the tip
    const tipUl = live ? sim.content : tr.tip(L);
    const col = live ? sim.colour : tipColour(L);
    const h = tipHeight(tipUl);
    tipLiquid.visible = h > 0.05;
    tipLiquid.scale.setScalar(Math.max(h, 1e-3) / 40);
    tipLiquid.material.color.set(col); tipLiquid.material.emissive.set(col);
    // tip swap: hide the mounted tip briefly; drop the spent one
    let mounted = 1;
    oldTip.visible = false;
    const dropOld = (f, resid, c) => {
      oldTip.visible = f < 0.999;
      const base = pip.position.clone();
      oldTip.position.set(base.x + f * 18, base.y - f * f * 60, base.z + f * 10);
      oldTip.rotation.set(f * 0.6, 0, -f * 0.9);
      oldTip.material.opacity = 0.34 * (1 - f);
      oldLiquid.visible = resid > 0.05;
      oldLiquid.scale.setScalar(Math.max(tipHeight(resid), 1e-3) / 40);
      oldLiquid.material.color.set(c); oldLiquid.material.opacity = 0.88 * (1 - f);
    };
    if (live) {
      if (sim.swap < 1) { dropOld(smooth(range(sim.swap, 0.1, 0.7)), sim.swapContent, sim.swapColour); mounted = smooth(range(sim.swap, 0.6, 1)); }
    } else {
      for (const [a, b, c, resid] of SWAPS) {
        if (L > a && L < b + 0.12) { dropOld(range(L, a, b), resid, c); mounted = smooth(range(L, b - 0.06, b + 0.08)); } // fresh tip slides on
      }
    }
    tipGroup.position.y = (1 - mounted) * -30;
    tipGroup.visible = mounted > 0.02;
    tipMat.opacity = 0.34 * appear * mounted;
    // tubes
    for (const [k, t] of Object.entries(TUBES)) setTube(t, live ? sim.tubes[k] : tr[k](L));
    // drops
    drops.forEach((d) => (d.visible = false));
    const pour = (t, c, f0) => drops.forEach((d, k) => {
      const ph = (f0 + k / DROPS) % 1;
      d.visible = true;
      d.material = c === AMBER ? amberMat : blueMat;
      const top = pip.position.y, bottom = level(t, t.vol) + 0.5;
      d.position.set(pip.position.x - 0.6, lerp(top, bottom, ph * ph), 0.4);
      d.scale.setScalar(0.7 + 0.3 * Math.sin(ph * Math.PI));
    });
    if (live) {
      if (sim.pourT > 0 && TUBES[sim.pourTube].vol > 0) pour(TUBES[sim.pourTube], sim.colour, sim.clock * 3);
    } else {
      for (const [a, b, tk, c] of POURS) {
        if (L <= a || L >= b + 0.03) continue;
        const f = ((L - a) / (b + 0.03 - a)) * 3;
        if (f <= 3) pour(TUBES[tk], c, f);
      }
    }
    // the rack and bench recede during the hero stops
    const benchVis = smooth(range(L, 5.0, 5.4));
    rack.material.opacity = benchVis; bench.material.opacity = benchVis;
    rack.visible = bench.visible = benchVis > 0.002;
    tubeMat.opacity = 0.2 * benchVis;
    for (const t of Object.values(TUBES)) { t.cone.material.opacity = 0.92 * benchVis; }
    for (const m of tubeShells) m.visible = benchVis > 0.002;
    state.L = L;
  }

  function anchor(name) {
    pip.updateMatrixWorld();
    const local = (x, y, z) => pip.localToWorld(v(x, y, z));
    switch (name) {
      case 'plunger': return local(0, 265 - (live ? sim.depth : tr.plunger(state.L)), 0);
      case 'ejector': return local(15.5, 248 - (live ? 0 : tr.eject(state.L)) * 4, -3);
      case 'knob': return local(-11, 236, 4);
      case 'indicator': return local(9, 184, 15);
      case 'indicatorL': return local(-9, 184, 15);
      case 'tenths': return local(9.6, TY, 15);
      case 'tip': return local(-1.4, 18, 0);
      case 'tipLiquid': return local(-1.2, Math.max(2, tipHeight(live ? sim.content : tr.tip(state.L)) * 0.6), 0);
      case 'tipEnd': return local(0, 1, 0);
      case 'stop1': return local(-14.5, G0 - STOP1 * GK, 4);
      case 'stop2': return local(-14.5, G0 - STOP2 * GK, 4);
      case 'source': return v(TUBES.S.x - 5, 30, 4);
      case 'glycerol': return v(TUBES.V.x - 5, 30, 4);
      case 'dest': return v(TUBES.D.x + 4, 10, 4);
      case 'destR': return v(TUBES.R.x + 4, 10, 4);
      case 'wells': return v(TUBES.W2.x + 3, 8, 3);
      case 'dest-live': { const t = TUBES[live ? destKey() : 'D']; return v(t.x + 4, 10, 4); }
      default: return new THREE.Vector3();
    }
  }

  return {
    scene, camera, update, anchor, setLive, tick, live: liveInfo,
    background(L) {
      // a calm lab: slate blue
      const k = smooth(range(L, 0.2, 0.8));
      return { inner: new THREE.Color().setRGB(lerp(0.05, 0.085, k), lerp(0.05, 0.1, k), lerp(0.09, 0.14, k)), outer: new THREE.Color().setRGB(0.008, 0.012, 0.024) };
    },
    bloomTrim: () => -0.24,
  };
}
