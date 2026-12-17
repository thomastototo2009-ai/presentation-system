// Audience view for the red blood cell -> haemoglobin direction slice.
// URL options: ?stop=N start at a stop · ?q=0.75 render scale · ?hud=1 stats
//              ?input=none (no keyboard/mouse; host app drives window.presentation)
//              ?capture=1 deterministic frame stepping for recordings (tools/capture.mjs)
//              ?adaptive=0 fixed resolution · ?maxpx=N internal pixel cap
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadHemoglobin } from './hemoglobin.js';
import { createBloodWorld } from './bloodWorld.js';
import { createMoleculeWorld } from './moleculeWorld.js';
import { loadBody, createBodyWorld } from './bodyWorld.js';
import { createCellWorld } from './cellWorld.js';
import { loadNano, createNanoWorld } from './nanoWorld.js';
import { createGriffithWorld } from './griffithWorld.js';
import { createRnaWorld } from './rnaWorld.js';
import { createTermWorld } from './termWorld.js';
import { createPipetteWorld } from './pipetteWorld.js';
import { createPost } from './post.js';
import { createLabels } from './labels.js';
import { createDirector, STOPS } from './director.js';
import { sceneL, stillness, cardOpacity, publicStop, CHAPTERS } from './story.js';
import { captionSpecs } from './captions.js';
import { range, smooth, window4 } from './ease.js';

const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');
const QUALITY = Number(params.get('q') ?? 1);
// Internal render cap (labels are HTML and stay native-sharp). 1440p keeps the M4 Air smooth on
// a 4K screen; ?maxpx=8.3e6 renders native 4K.
const MAX_PIXELS = Number(params.get('maxpx') ?? 2560 * 1440);
// Adaptive resolution: if the GPU cannot hold ~60 fps for a sustained second, the internal render
// scale steps down (never below 0.7) and stays there. Down-only, so the picture never "pumps".
// ?adaptive=0 disables it; capture mode never uses it.
const ADAPTIVE = !CAPTURE && params.get('adaptive') !== '0';
let renderScale = 1;

const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: CAPTURE });
renderer.toneMapping = THREE.NeutralToneMapping; // keeps hue + saturation (reds stay red)
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const aspect = innerWidth / innerHeight;
const [hb, bodyData, nanoData] = await Promise.all([loadHemoglobin(), loadBody(), loadNano()]);
const body = createBodyWorld({ body: bodyData, envTex, aspect });
const bloodRaw = createBloodWorld({ envTex, aspect });
const blood = { ...bloodRaw, update: (t, L, u) => bloodRaw.update(t, Math.min(1.5, L - 2), u), anchor: () => bloodRaw.anchor() };
const mol = createMoleculeWorld({ hb, envTex, aspect });
const cell = createCellWorld({ envTex, aspect });
const nano = createNanoWorld({ nano: nanoData, envTex, aspect });
const griffith = createGriffithWorld({ envTex, aspect });
const rnaW = createRnaWorld({ nano: nanoData, envTex, aspect });
const term = createTermWorld({ nano: nanoData, envTex, aspect });
const pipette = createPipetteWorld({ envTex, aspect });
const worlds = { body, blood, mol, cell, nano, griffith, rna: rnaW, term, pipette };
// Which world draws which stretch of the lesson (global L, see story.js CHAPTERS); neighbours
// overlap where they cross-fade. Each world is updated with its own local L = L - off.
const SPANS = CHAPTERS.map((c) => ({ w: worlds[c.world], a: c.a, b: c.b, off: c.off }));
function worldsAt(L) {
  let k = SPANS.findIndex((sp) => L >= sp.a && L <= sp.b);
  if (k < 0) k = L < SPANS[0].a ? 0 : SPANS.length - 1;
  const cur = SPANS[k], next = SPANS[k + 1];
  if (next && L >= next.a) return { A: cur.w, B: next.w, LA: L - cur.off, LB: L - next.off, mix: smooth(range(L, next.a, cur.b)) };
  return { A: cur.w, B: cur.w, LA: L - cur.off, LB: L - cur.off, mix: 0 };
}
/** bloom trim per world at its local L: the nucleus and the DNA's glossy close-ups glare under full bloom */
function bloomTrim(w, l) {
  if (w === cell) return -0.14 * smooth(range(l, 8.3, 8.7));
  if (w === nano) return -0.14 * (1 - smooth(range(l, 14.2, 14.4)));
  return w.bloomTrim ? w.bloomTrim(l) : 0;
}
const post = createPost(renderer);
const labels = createLabels(document.getElementById('labels'), document.getElementById('leaders'));
const director = createDirector({
  // public data only: a question stop carries its student view; a reveal stop carries the key, now that it is reached
  onStop: (i) => dispatchEvent(new CustomEvent('presentation:stop', { detail: { index: i, ...publicStop(STOPS[i], { revealed: true }) } })),
});

function resize() {
  const w = innerWidth, h = innerHeight;
  const maxPr = Math.sqrt(MAX_PIXELS / (w * h));
  const pr = Math.min(devicePixelRatio || 1, 2, maxPr) * QUALITY * renderScale;
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  for (const wd of Object.values(worlds)) { wd.camera.aspect = w / h; wd.camera.updateProjectionMatrix(); }
  post.setSize(w, h, pr);
}
addEventListener('resize', resize);
resize();

let govClock = 0, govAvg = 1 / 60, govCooldown = 3; // ignore the first seconds (warm-up, page load)
function governor(dt) {
  if (!ADAPTIVE || renderScale <= 0.7) return;
  govClock += dt;
  govAvg += (dt - govAvg) * Math.min(1, dt * 2.5); // ~0.4 s time constant
  govCooldown -= dt;
  if (govCooldown <= 0 && govAvg > 1 / 54) {
    renderScale = Math.max(0.7, renderScale * 0.88);
    resize();
    govAvg = 1 / 60; govCooldown = 1.5;
    console.info(`[presentation] render scale -> ${renderScale.toFixed(2)} (${renderer.domElement.width}x${renderer.domElement.height})`);
  }
}

const PIPETTE_OFF = CHAPTERS.find((c) => c.world === 'pipette').off;
let time = 0;
function frame(dt) {
  director.tick(dt);
  const S = director.s;
  const L = sceneL(S);
  // ambient motion holds still while a question is on screen (and when the presenter freezes)
  if (!director.frozen) time += dt * (1 - stillness(S));
  const user = director.viewFor(time);

  // the live instrument answers in real time, even while the scene is frozen (no-op until the presenter sends it)
  worlds.pipette.tick(dt, L - PIPETTE_OFF);
  const { A, B, LA, LB, mix } = worldsAt(L);
  if (mix < 0.999) A.update(time, LA, user);
  if (mix > 0.001 && B !== A) B.update(time, LB, user);
  post.mixPass.worldA = A;
  post.mixPass.worldB = B;
  post.mixPass.mix = A === B ? 0 : mix;
  post.mixPass.LA = LA; post.mixPass.LB = LB;
  post.mixPass.material.uniforms.uDim.value = cardOpacity(S) * 0.55;

  // bloom: gentle on the cells, stronger when the haem glows and the heart beats
  post.bloom.strength = 0.32 + window4(L, 4.3, 4.8, 5.0, 5.3) * 0.1 + window4(L, -1, 0, 0.6, 1.2) * 0.12
    + bloomTrim(A, LA) * (1 - mix) + bloomTrim(B, LB) * mix;
  post.final.uniforms.uTime.value = time;
  post.final.uniforms.uFlash.value = window4(L, 3.4, 3.46, 3.46, 3.56) * 0.12 + window4(L, 1.38, 1.44, 1.44, 1.52) * 0.1;
  post.render(dt);
  labels.update(captionSpecs(S, L, worlds));
  if (hud) hudTick(dt);
}

// ---------------------------------------------------------------- HUD (dev only, never on the audience screen by default)
const hudEl = document.getElementById('hud');
let hud = params.get('hud') === '1', hudAcc = 0, hudFrames = 0, fps = 0;
hudEl.hidden = !hud;
function hudTick(dt) {
  hudAcc += dt; hudFrames++;
  if (hudAcc > 0.5) { fps = hudFrames / hudAcc; hudAcc = 0; hudFrames = 0; }
  const i = renderer.info.render;
  hudEl.textContent = `${fps.toFixed(0)} fps  S=${director.s.toFixed(3)} L=${sceneL(director.s).toFixed(3)}  ${STOPS[director.stop].name}\n` +
    `${renderer.domElement.width}x${renderer.domElement.height} (x${renderScale.toFixed(2)})  ${(i.triangles / 1e6).toFixed(2)}M tris  ${i.calls} calls`;
}

// ---------------------------------------------------------------- public API for the control layer
let lastStage = null;
window.presentation = {
  stops: STOPS.map((x) => publicStop(x)), // never includes a key
  next: () => director.next(),
  previous: () => director.previous(),
  goTo: (i) => director.goTo(i),
  reset: () => director.reset(),
  /** radians; positive dAz orbits right, positive dPol lifts the camera */
  rotate: (dAz, dPol) => director.rotate(dAz, dPol),
  /** multiplicative; >1 moves closer */
  zoom: (factor) => director.zoom(factor),
  /** fraction of view; positive moves content right / up */
  pan: (dx, dy) => director.pan(dx, dy),
  setFrozen: (v) => director.setFrozen(v),
  /**
   * Drop-in for the Phase 1 stage renderer: accepts its whole presenter state
   * { stage (1-based), yaw, pitch, scale, x, y, frozen } and maps it onto this scene.
   * Stage changes fly; view changes ease; frozen pauses ambient motion. A stage change animates
   * one leg only: to an adjacent stage it flies; to a distant one it cuts to the neighbouring
   * stop and flies the last leg. Re-sent identical states never move anything.
   */
  applyState(st) {
    const stop = Math.max(0, Math.min(STOPS.length - 1, (st.stage ?? 1) - 1));
    if (lastStage === null) director.s = stop;
    else if (st.stage !== lastStage) director.goTo(stop);
    lastStage = st.stage;
    // Phase 1 conventions: +yaw turns the object's front to the right (= camera orbits left),
    // +pitch tips the front down (= camera rises), +y moves content down the screen.
    director.setTarget({ az: -(st.yaw ?? 0), pol: st.pitch ?? 0, zoom: st.scale ?? 1, panX: st.x ?? 0, panY: -(st.y ?? 0) });
    director.setFrozen(!!st.frozen);
    // Part 2: the presenter's live instrument {mode, plunger, volumeUL, ...}; from then on it drives the pipette
    if (st.pipette) worlds.pipette.setLive(st.pipette);
  },
  renderInfo: () => ({ width: renderer.domElement.width, height: renderer.domElement.height, scale: renderScale }),
  state: () => ({ stop: director.stop, id: STOPS[director.stop].id, name: STOPS[director.stop].name, question: !!STOPS[director.stop].question, reveal: !!STOPS[director.stop].reveal, qid: STOPS[director.stop].qid, s: director.s, transitioning: director.transitioning, frozen: director.frozen, pipette: worlds.pipette.live() }),
};

// ---------------------------------------------------------------- keyboard / mouse backup
if (params.get('input') !== 'none') {
  addEventListener('keydown', (e) => {
    // a held key auto-repeats keydown: only the first press of a key counts
    if (e.repeat) { if (['ArrowRight', 'PageDown', ' ', 'ArrowLeft', 'PageUp'].includes(e.key)) e.preventDefault(); return; }
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); director.next(); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); director.previous(); }
    else if (e.key === 'r' || e.key === 'R') director.reset();
    else if (e.key === 'h' || e.key === 'H') { hud = !hud; hudEl.hidden = !hud; }
    else if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if (e.key === 'Home') director.goTo(0);
    else if (e.key === 'End') director.goTo(STOPS.length - 1);
  });
  let drag = null;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / innerHeight, dy = (e.clientY - drag.y) / innerHeight;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) director.pan(dx * 1.6, -dy * 1.6);
    else director.rotate(-dx * 3.2, dy * 2.4);
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); director.zoom(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
}

// ---------------------------------------------------------------- start
// Warm-up: render every phase once so all shaders compile and all geometry uploads before the
// audience sees anything (first-use compiles were causing 80-140 ms hitches at 4K).
for (let ws = 0; ws <= STOPS.length - 1; ws += 0.25) { director.s = ws; frame(0); }
// Load-time benchmark: time the heaviest phases with a GPU sync and pick the render scale now,
// so any resolution drop happens before the audience sees the show rather than mid-flight.
// Threshold is calibrated on the M4: sync-timed cost under-reads the live loop (compositing a 4K
// canvas + HTML labels), and ~8.5 ms here is what held 60 fps live.
if (ADAPTIVE) {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  // worst phase; each phase timed twice and the faster pass kept, so one OS hiccup cannot
  // knock the resolution down for the whole show
  const cost = () => {
    let worst = 0;
    for (const ws of [0, 4.5, 5, 6, ...['q-B2', 'many-polymerases', 'splicing', 'prokaryotes', 'mrna-export', 'ribosome', 'polysome', 'folding', 'part-2', 'repeat-dispense'].map((id) => STOPS.findIndex((st) => st.id === id))]) {
      director.s = ws; frame(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let best = Infinity;
      for (let pass = 0; pass < 2; pass++) {
        const t0 = performance.now();
        for (let k = 0; k < 5; k++) frame(0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        best = Math.min(best, (performance.now() - t0) / 5);
      }
      worst = Math.max(worst, best);
    }
    return worst;
  };
  let ms = cost();
  while (ms > 8.5 && renderScale > 0.7) {
    renderScale = Math.max(0.7, renderScale * 0.88); resize(); ms = cost();
  }
  console.info(`[presentation] benchmark ${ms.toFixed(1)} ms/frame -> render scale ${renderScale.toFixed(2)} (${renderer.domElement.width}x${renderer.domElement.height})`);
}
labels.update([]);
const startStop = Number(params.get('stop') ?? 0);
director.s = startStop;
if (CAPTURE) {
  window.__capture = {
    mol, blood, worlds, sceneL,
    step: (dt) => frame(dt),
    setS: (v) => { director.s = v; },
    next: () => director.next(),
    previous: () => director.previous(),
    transitioning: () => director.transitioning,
  };
  frame(0);
  window.__ready = true;
} else {
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const raw = (now - last) / 1000;
    last = now;
    frame(Math.min(0.05, raw));
    governor(Math.min(0.1, raw));
  });
  window.__ready = true;
}
