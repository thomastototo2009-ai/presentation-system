// Stops, transitions and the public stage API. Story position `s` is a float: integer values
// are stops, fractions are inside a fly-to. Forward transitions play at full length; going
// back replays the same path in reverse, faster.
import { UserView } from './camera.js';
import { range, smooth, easeInOutCubic, window4 } from './ease.js';

export const STOPS = [
  { id: 'blood-flow', name: 'Blood flow' },
  { id: 'red-blood-cell', name: 'Red blood cell' },
  { id: 'haemoglobin', name: 'Haemoglobin' },
  { id: 'haem-o2', name: 'Oxygen binding' },
  { id: 'sequence', name: 'Amino-acid sequence' },
];
// seconds for the fly-to that ARRIVES at stop i (index 0 unused)
const DURATION = [0, 4.4, 6.2, 3.8, 5.8];
const BACK_SPEED = 1.8;
const RESET_TIME = 1.1;

export function createDirector({ onStop } = {}) {
  let s = 0, from = 0, to = 0, t = 0, dur = 1;
  let transitioning = false;
  let user = new UserView(), userStart = new UserView(), resetFrom = null, resetT = 0;
  let frozen = false;
  // absolute-state mode (Phase 1 presenter sends whole states): ease the view toward `target`
  let target = null;

  function go(target) {
    target = Math.max(0, Math.min(STOPS.length - 1, target));
    const current = Math.round(s);
    if (target === current && !transitioning) return false;
    from = s; to = target; t = 0;
    const forward = to > from;
    const span = Math.abs(to - from);
    dur = (forward ? DURATION[Math.ceil(to)] : DURATION[Math.ceil(from)] / BACK_SPEED) * Math.max(1, span);
    userStart = user.clone();
    resetFrom = null;
    transitioning = true;
    return true;
  }

  function tick(dt) {
    if (transitioning) {
      t += dt;
      const p = Math.min(1, t / dur);
      s = from + (to - from) * p;
      user = userStart.decayed(easeInOutCubic(Math.min(1, p / 0.55)));
      if (p >= 1) { s = to; transitioning = false; user = new UserView(); onStop?.(to); }
    } else if (target) {
      const k = 1 - Math.exp(-dt * 9); // ~110 ms time constant: smooth, still responsive
      user.az += (target.az - user.az) * k;
      user.pol += (target.pol - user.pol) * k;
      user.zoom = Math.exp(Math.log(user.zoom) + (Math.log(target.zoom) - Math.log(user.zoom)) * k);
      user.panX += (target.panX - user.panX) * k;
      user.panY += (target.panY - user.panY) * k;
    } else if (resetFrom) {
      resetT += dt;
      const k = easeInOutCubic(Math.min(1, resetT / RESET_TIME));
      user = resetFrom.decayed(k);
      if (k >= 1) { resetFrom = null; user = new UserView(); }
    }
  }

  /** Small bounded "breathing" camera drift at the hero stops: alive, never runs away. */
  function viewFor(time) {
    const u = user.clone();
    const amp = window4(s, 0.85, 1.0, 1.0, 1.15) * 0.09 + window4(s, 1.9, 2.0, 2.0, 2.1) * 0.12;
    u.az += Math.sin(time * 0.21) * amp;
    u.pol += Math.sin(time * 0.17 + 1.3) * amp * 0.35;
    return u;
  }

  const inputAllowed = () => !transitioning;

  return {
    STOPS,
    tick, viewFor,
    get s() { return s; },
    set s(v) { s = v; transitioning = false; },
    get stop() { return Math.round(s); },
    get transitioning() { return transitioning; },
    get frozen() { return frozen; },
    // ---- public API (keyboard now; Codex's gesture/voice layer calls the same functions)
    next: () => go(Math.round(transitioning ? to : s) + 1),
    previous: () => go(Math.round(transitioning ? to : s) - 1),
    goTo: (i) => go(i),
    reset() { if (transitioning) return; resetFrom = user.clone(); resetT = 0; },
    rotate(dAz, dPol) { if (!inputAllowed()) return; resetFrom = null; user.az += dAz; user.pol += dPol; },
    zoom(factor) { if (!inputAllowed()) return; resetFrom = null; user.zoom = Math.min(3.5, Math.max(0.45, user.zoom * factor)); },
    pan(dx, dy) { if (!inputAllowed()) return; resetFrom = null; user.panX = clampPan(user.panX + dx); user.panY = clampPan(user.panY + dy); },
    setFrozen(v) { frozen = !!v; },
    /** absolute view target (radians / zoom factor / view fractions); null = imperative mode */
    setTarget(t) {
      target = t && { ...t, zoom: Math.min(3.5, Math.max(0.45, t.zoom)), panX: clampPan(t.panX), panY: clampPan(t.panY) };
    },
  };
}
const clampPan = (v) => Math.max(-0.8, Math.min(0.8, v));

/** Labels on screen for story position s. Fade in on arrival, out as soon as we leave. */
export function labelSpecs(s, blood, mol) {
  const at = (k, lead = 0.07, tail = 0.06) => smooth(range(s, k - lead, k)) * (1 - smooth(range(s, k, k + tail)));
  const mc = mol.camera;
  const specs = [
    { id: 't0', kind: 'title', text: 'Blood flow', sub: 'Inside a small artery', opacity: at(0) },
    { id: 't1', kind: 'title', text: 'Red blood cell', sub: '≈ 8 µm across', opacity: at(1) },
    { id: 't2', kind: 'title', text: 'Haemoglobin', sub: '≈ 280 million in every red blood cell', opacity: at(2, 0.05) },
    { id: 'a2', kind: 'tag', text: 'α chain', opacity: at(2, 0.04), camera: mc, anchor: () => mol.anchor('alpha'), offset: [-8, 6] },
    { id: 'b2', kind: 'tag', text: 'β chain', opacity: at(2, 0.04), camera: mc, anchor: () => mol.anchor('beta'), offset: [8, -6] },
    { id: 't3', kind: 'title', text: 'Oxygen binding', sub: 'Each haem holds one O₂ on its iron — four per haemoglobin', opacity: at(3, 0.08) },
    { id: 'h3', kind: 'tag', text: 'Haem', opacity: at(3, 0.06), camera: mc, anchor: () => mol.anchor('haemRing'), offset: [-15, 12] },
    { id: 'f3', kind: 'tag', text: 'Fe²⁺', opacity: at(3, 0.06), camera: mc, anchor: () => mol.anchor('fe'), offset: [18, 9] },
    { id: 'o3', kind: 'tag', text: 'O₂', opacity: at(3, 0.06), camera: mc, anchor: () => mol.anchor('o2'), offset: [-15, -13] },
    { id: 't4', kind: 'title', text: 'Amino-acid sequence', sub: 'β chain · 146 amino acids in a fixed order', opacity: at(4, 0.05) },
  ];
  const names = { V: 'Val', H: 'His', L: 'Leu', T: 'Thr', P: 'Pro', E: 'Glu' };
  for (let i = 0; i < 6; i++) {
    specs.push({ id: 'q' + i, kind: 'tag', small: true, text: names[mol.sequence[i]] ?? mol.sequence[i],
      opacity: at(4, 0.03 + 0.004 * i), camera: mc, anchor: () => mol.anchor('bead' + i), offset: [0.6, -(9 - i * 0.95)] });
  }
  return specs;
}
