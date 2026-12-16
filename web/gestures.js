import { triangle } from './triangle.js'

// All geometry is measured in image widths, in selfie coordinates.
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const length3 = (a, b) => Math.hypot(distance(a, b), a.z - b.z)
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const dwell = { together: 500, triangle: 650, zoom: 200, rotate: 100, pan: 150, neutral: 200 }
const maxGap = 220
export const armedWindow = 3000

export function hand(points, aspect) {
  const p = points.map(({ x, y, z }) => ({ x, y: y / aspect, z: z ?? 0 }))
  const scale = Math.max(distance(p[0], p[9]), distance(p[5], p[17]))
  if (scale < 0.025) return null
  const fingers = [8, 12, 16, 20].map((i) => {
    const reach = length3(p[i], p[0]) / length3(p[i - 2], p[0])
    const straight =
      length3(p[i], p[i - 3]) /
      (length3(p[i], p[i - 1]) + length3(p[i - 1], p[i - 2]) + length3(p[i - 2], p[i - 3]))
    return { extended: reach > 1.14 && straight > 0.85, curled: reach < 0.99 && straight < 0.85 }
  })
  const fist = fingers.every((f) => f.curled)
  const pinch = !fist && length3(p[4], p[8]) < 0.35 * scale
  const open = !pinch && fingers.every((f) => f.extended)
  return {
    scale,
    fist,
    pinch,
    open,
    palm: midpoint(p[0], p[9]),
    grip: midpoint(p[4], p[8]),
    middle: p[12],
    wrist: p[0],
    upright: open && p[0].y - p[12].y > 1.15 * scale,
    points: p,
  }
}

// The worker mirrors the incoming frame. On Thomas's camera the detector
// reports Right for his left hand in that frame. Invert labels exactly once,
// keeping the preview and drag coordinates unchanged. No x-order clutch.
export function cameraPose({ labels, landmarks, aspect }, swap = false) {
  const hands = {}
  const tracked = []
  const detected = labels.map(({ categoryName, score }, i) => {
    const side = swap ? categoryName : { Left: 'Right', Right: 'Left' }[categoryName]
    const h = hand(landmarks[i], aspect)
    if (h) tracked.push(h)
    const reliable = !!h && !!side && score >= 0.65
    if (reliable) hands[side] = h
    return {
      side,
      score,
      reliable,
      shape: !h ? 'small' : h.fist ? 'fist' : h.pinch ? 'pinch' : h.open ? 'open' : 'relaxed',
    }
  })
  const diagnostics = tracked.length === 2 ? triangle(...tracked) : undefined
  return { ...pose(hands, diagnostics), detected, triangle: diagnostics }
}

export function pose({ Left: l, Right: r }, diagnostics = l && r && triangle(l, r)) {
  // The roof is symmetric. Handedness can be uncertain when the tips touch.
  // Never use this shortcut to assign a clutch or drag.
  if (diagnostics && !diagnostics.missing.length) return { kind: 'triangle' }
  if (!l || !r) return { kind: 'lost' }
  const s = (l.scale + r.scale) / 2
  if (Math.max(l.scale, r.scale) > 1.65 * Math.min(l.scale, r.scale)) return { kind: 'lost' }
  if (l.fist && r.pinch) return { kind: 'rotate', point: r.grip }
  if (l.fist && r.open) return { kind: 'pan', point: r.palm }
  const span = distance(l.grip, r.grip)
  if (l.pinch && r.pinch && span > 0.72 * s) return { kind: 'zoom', span }
  if (l.upright && r.upright) {
    if (distance(l.middle, r.middle) < 0.86 * s && distance(l.palm, r.palm) < 1.12 * s)
      return { kind: 'together' }
    if (r.palm.x - l.palm.x > 1.75 * s) return { kind: 'apart' }
    return { kind: 'opening' }
  }
  if (!l.pinch && !r.pinch && !l.upright && !r.upright) return { kind: 'neutral' }
  return { kind: 'idle' }
}

export class Gestures {
  locked = false
  status = 'Idle'
  cancel() {
    this.last = this.kind = this.armedUntil = this.anchor = undefined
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
    // One fixed window per uninterrupted hold. Jitter while opening must
    // neither extend the deadline nor force an immediate separation.
    if (kind === 'together' && this.armedUntil === undefined) {
      if (elapsed < dwell.together) {
        this.status = 'Hold palms together'
        return
      }
      this.armedUntil = this.since + dwell.together + armedWindow
    }
    if (this.armedUntil !== undefined) {
      if (time > this.armedUntil && kind === 'together') {
        this.status = 'Expired · separate palms'
        return
      }
      if (time <= this.armedUntil) {
        if (kind === 'apart') {
          this.locked = true
          this.cancel()
          return ['next']
        }
        if (['together', 'opening', 'idle', 'neutral'].includes(kind)) {
          this.status = 'Armed · open palms'
          return
        }
      }
      this.armedUntil = undefined
    }
    if (!['zoom', 'rotate', 'pan', 'triangle'].includes(kind)) {
      this.status = 'Idle'
      return
    }
    if (elapsed < dwell[kind]) {
      this.status = 'Hold · ' + kind
      return
    }
    if (kind === 'triangle') {
      this.locked = true
      this.cancel()
      return ['reset']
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
