// Stage camera: each stop defines a scripted pose (position + look target). Presenter input
// (mouse now; gestures/voice via Codex later) is stored as offsets ON TOP of that pose, so a
// fly-to can always start from wherever the presenter left the view and "reset" is exact.
import * as THREE from 'three';

export class UserView {
  constructor() { this.az = 0; this.pol = 0; this.zoom = 1; this.panX = 0; this.panY = 0; }
  copy(o) { this.az = o.az; this.pol = o.pol; this.zoom = o.zoom; this.panX = o.panX; this.panY = o.panY; return this; }
  clone() { return new UserView().copy(this); }
  isIdentity(eps = 1e-4) {
    return Math.abs(this.az) < eps && Math.abs(this.pol) < eps && Math.abs(this.zoom - 1) < eps &&
      Math.abs(this.panX) < eps && Math.abs(this.panY) < eps;
  }
  /** Blend toward identity: k = 0 keeps the offsets, k = 1 is the scripted pose. */
  decayed(k) {
    const u = this.clone();
    u.az *= 1 - k; u.pol *= 1 - k; u.panX *= 1 - k; u.panY *= 1 - k;
    u.zoom = Math.exp(Math.log(this.zoom) * (1 - k));
    return u;
  }
}

const _v = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3();
const _q = new THREE.Quaternion();

/** Orbit `pos` around `target` by the user offsets, then look at the (panned) target. */
export function poseCamera(camera, pos, target, user, worldUp = new THREE.Vector3(0, 1, 0)) {
  _v.copy(pos).sub(target);
  // azimuth around world up, polar around the camera's right axis
  _q.setFromAxisAngle(worldUp, user.az);
  _v.applyQuaternion(_q);
  // camera right = up x back (back = target -> camera)
  _right.copy(worldUp).cross(_v).normalize();
  if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
  // pol > 0 lifts the camera over the top; keep it off the poles
  const currentPol = Math.acos(THREE.MathUtils.clamp(_v.clone().normalize().dot(worldUp), -1, 1));
  const pol = THREE.MathUtils.clamp(user.pol, currentPol - (Math.PI - 0.12), currentPol - 0.12);
  _q.setFromAxisAngle(_right, -pol);
  _v.applyQuaternion(_q);
  _v.multiplyScalar(1 / user.zoom);
  const dist = _v.length();
  _up.copy(_v).cross(_right).normalize();
  // pan > 0 moves the content right / up on screen
  const t = target.clone()
    .addScaledVector(_right, -user.panX * dist * 0.5)
    .addScaledVector(_up, -user.panY * dist * 0.5);
  camera.position.copy(t).add(_v);
  camera.up.copy(worldUp);
  camera.lookAt(t);
}

/**
 * Camera path through keyframes {L, pos, tgt, stop?}: cubic Hermite in L. Stop keys have zero
 * velocity (the move eases in and out of them); other keys are fly-through waypoints with
 * Catmull-Rom tangents, so speed stays continuous through them.
 */
export function keyPath(keys) {
  const tan = (i, k) => {
    if (keys[i].stop || i === 0 || i === keys.length - 1) return new THREE.Vector3();
    const a = keys[i - 1], b = keys[i + 1];
    return b[k].clone().sub(a[k]).divideScalar(b.L - a.L);
  };
  const T = keys.map((_, i) => ({ pos: tan(i, 'pos'), tgt: tan(i, 'tgt') }));
  return function sample(L, outPos, outTgt) {
    let i = 0;
    while (i < keys.length - 2 && L > keys[i + 1].L) i++;
    const a = keys[i], b = keys[i + 1];
    const d = b.L - a.L;
    const t = Math.min(1, Math.max(0, (L - a.L) / d));
    const t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    for (const [k, out] of [['pos', outPos], ['tgt', outTgt]]) {
      out.copy(a[k]).multiplyScalar(h00)
        .addScaledVector(T[i][k], h10 * d)
        .addScaledVector(b[k], h01)
        .addScaledVector(T[i + 1][k], h11 * d);
    }
  };
}
