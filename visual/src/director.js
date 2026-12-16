// Stops, transitions and the public stage API. Story position `s` is a float: integer values
// are stops, fractions are inside a fly-to. Forward transitions play at full length; going
// back replays the same path in reverse, faster.
import { UserView } from './camera.js';
import { easeInOutCubic, window4 } from './ease.js';
import { STOPS, sceneL } from './story.js';

export { STOPS };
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
    // sum the fly-to lengths of every stop crossed (jumps play the whole path, faster)
    const lo = Math.min(from, to), hi = Math.max(from, to);
    let total = 0;
    for (let i = Math.floor(lo) + 1; i <= Math.ceil(hi); i++) total += STOPS[i].dur * Math.min(1, Math.min(hi, i) - Math.max(lo, i - 1));
    const jump = Math.abs(to - from) > 1.01 ? 0.55 : 1;
    dur = Math.max(0.3, total * jump / (forward ? 1 : BACK_SPEED));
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
    const L = sceneL(s);
    const amp = window4(L, 2.85, 3.0, 3.0, 3.15) * 0.09 + window4(L, 3.9, 4.0, 4.0, 4.1) * 0.12 +
      window4(L, 7.85, 8.0, 8.0, 8.15) * 0.08 + window4(L, 8.9, 9.0, 9.0, 9.1) * 0.07 + window4(L, 14.9, 15.0, 15.0, 15.1) * 0.1;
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
