import { triangle } from './triangle.js'

// All geometry is measured in image widths, in selfie coordinates.
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const length3 = (a, b) => Math.hypot(distance(a, b), a.z - b.z)
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const dwell = {
  down: 500,
  up: 500,
  triangle: 650,
  zoom: 200,
  rotate: 100,
  pan: 150,
  neutral: 200,
}
const maxGap = 220
const discrete = { down: 'next', up: 'previous', triangle: 'reset' }

export function hand(points, aspect) {
  const p = points.map(({ x, y, z }) => ({ x, y: y / aspect, z: z ?? 0 }))
  const scale = Math.max(distance(p[0], p[9]), distance(p[5], p[17]))
  if (scale < 0.025) return null
  const fingers = [8, 12, 16, 20].map((i) => {
    const reach = length3(p[i], p[0]) / length3(p[i - 2], p[0])
    const straight =
      length3(p[i], p[i - 3]) /
      (length3(p[i], p[i - 1]) + length3(p[i - 1], p[i - 2]) + length3(p[i - 2], p[i - 3]))
    return {
      straight,
      extended: reach > 1.14 && straight > 0.85,
      curled: reach < 0.99 && straight < 0.85,
    }
  })
  const fist = fingers.every((f) => f.curled)
  const pinch = !fist && length3(p[4], p[8]) < 0.35 * scale
  const open = !pinch && fingers.every((f) => f.extended)
  // Compare index knuckle to fingertip in aspect-corrected image space.
  // A bent wrist can aim down even when the fingertip is near the wrist.
  const dx = p[8].x - p[5].x,
    dy = p[8].y - p[5].y
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI
  const other = fingers.slice(1)
  const pointing =
    !pinch &&
    !fist &&
    fingers[0].straight > 0.87 &&
    distance(p[8], p[5]) >= 0.5 * scale &&
    other.every((f) => !f.extended) &&
    other.filter((f) => f.curled || f.straight < 0.85).length >= 2
  let direction = null
  if (pointing && Math.abs(angle) <= 35) direction = 'up'
  if (pointing && Math.abs(angle) >= 145) direction = 'down'
  return {
    scale,
    width: distance(p[5], p[17]),
    fist,
    pinch,
    open,
    palm: midpoint(p[0], p[9]),
    grip: midpoint(p[4], p[8]),
    pointing,
    direction,
    indexDegrees: Math.round(angle),
    wrist: p[0],
    points: p,
  }
}

function describeHand(h) {
  if (!h) return 'small'
  if (h.pointing) return 'point ' + (h.direction ?? 'sideways')
  if (h.fist) return 'fist'
  if (h.pinch) return 'pinch'
  return h.open ? 'open' : 'relaxed'
}

// The worker mirrors the incoming frame. On Thomas's camera the detector
// reports Right for his left hand in that frame. Invert labels exactly once,
// keeping the preview and drag coordinates unchanged. No x-order clutch.
export function cameraPose({ labels, landmarks, aspect }, swap = false) {
  const hands = {}
  const tracked = []
  const detected = landmarks.map((points, i) => {
    const { categoryName, score = 0 } = labels[i] ?? {}
    const side = swap ? categoryName : { Left: 'Right', Right: 'Left' }[categoryName]
    const h = hand(points, aspect)
    if (h) tracked.push(h)
    const reliable = !!h && !!side && score >= 0.65
    if (reliable) hands[side] = h
    return {
      side: side ?? 'Unknown',
      score,
      reliable,
      indexDegrees: h?.indexDegrees ?? null,
      direction: h?.direction ?? null,
      shape: describeHand(h),
    }
  })
  const diagnostics = tracked.length === 2 ? triangle(...tracked) : undefined
  return {
    ...pose(hands, diagnostics, tracked),
    detected,
    triangle: diagnostics,
    handCount: landmarks.length,
  }
}

export function pose(
  { Left: l, Right: r },
  diagnostics = l && r && triangle(l, r),
  tracked = [l, r].filter(Boolean),
) {
  // Direction and triangle are symmetric. Reserve anatomical labels for the clutch.
  if (diagnostics && !diagnostics.missing.length) return { kind: 'triangle' }
  if (tracked.length !== 2) return { kind: 'lost' }
  const [a, b] = tracked
  const s = (a.scale + b.scale) / 2
  if (Math.max(a.scale, b.scale) > 1.65 * Math.min(a.scale, b.scale)) return { kind: 'lost' }
  // A duplicate track of a single hand cannot supply the second point.
  if (a.direction && a.direction === b.direction && distance(a.wrist, b.wrist) > 0.6 * s)
    return { kind: a.direction }
  if (!l || !r) return { kind: 'lost' }
  if (l.open && r.pinch && r.width >= 0.3 * r.scale)
    return { kind: 'plunger', y: r.grip.y, width: r.width }
  if (l.fist && r.pinch) return { kind: 'rotate', point: r.grip }
  if (l.fist && r.open) return { kind: 'pan', point: r.palm }
  const span = distance(l.grip, r.grip)
  if (l.pinch && r.pinch && span > 0.72 * s) return { kind: 'zoom', span }
  if (l.fist === r.fist && !l.pinch && !r.pinch && !l.pointing && !r.pointing) return { kind: 'neutral' }
  return { kind: 'idle' }
}

export class Gestures {
  locked = false
  status = 'Idle'
  cancel() {
    this.last = this.kind = this.anchor = undefined
    this.status = this.locked ? 'Return to neutral' : 'Idle'
  }
  step(input, time) {
    const { kind, point, span } = input
    if (kind === 'lost' || time - this.last > maxGap || time <= this.last) this.cancel()
    if (kind === 'lost') return
    this.last = time
    if (this.kind !== kind) {
      this.kind = kind
      this.since = time
      this.anchor = undefined
    }
    const elapsed = time - this.since
    if (this.locked) {
      this.status = 'Return to neutral'
      if (kind === 'neutral' && elapsed >= dwell.neutral) {
        this.locked = false
        this.cancel()
      }
      return
    }
    if (kind === 'neutral' || !Object.hasOwn(dwell, kind)) {
      this.status = 'Idle'
      return
    }
    if (elapsed < dwell[kind]) {
      this.status =
        kind === 'up' || kind === 'down' ? 'Point both index fingers ' + kind : 'Hold · ' + kind
      return
    }
    if (Object.hasOwn(discrete, kind)) {
      this.locked = true
      this.cancel()
      return [discrete[kind]]
    }
    this.status = 'Active · ' + kind
    const prev = this.anchor
    if (!prev) {
      this.anchor = point ?? span
      return
    }
    // Dead bands accumulate slow deliberate movement. Rebase outliers without motion.
    if (kind === 'zoom') {
      const factor = span / prev
      if (Math.abs(Math.log(factor)) < 0.022) return
      this.anchor = span
      if (factor > 0.7 && factor < 1.43) return ['zoom', factor]
    } else {
      const dx = point.x - prev.x,
        dy = point.y - prev.y
      const delta = Math.hypot(dx, dy)
      if (delta < 0.005) return
      this.anchor = point
      if (delta < 0.12) return [kind, dx * 4, dy * 4]
    }
  }
}
