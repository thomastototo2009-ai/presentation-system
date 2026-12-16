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
  // In prayer the fingers are edge-on. Use their projected MCP-to-tip axes
  // rather than requiring a front-facing palm or four extended 3D fingers.
  const directions = [8, 12, 16, 20].map((i) => {
    const dx = p[i].x - p[i - 3].x,
      rise = p[i - 3].y - p[i].y
    const degrees = (Math.atan2(dx, rise) * 180) / Math.PI
    return { degrees: Math.round(degrees), up: rise > 0.32 * scale && Math.abs(degrees) <= 40 }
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
    directions,
    profile: distance(p[5], p[17]) < 0.46 * scale && distance(p[8], p[16]) < 0.5 * scale,
    spread:
      !pinch && !fist && fingers.filter((f, i) => f.extended && p[8 + i * 4].y <= p[0].y).length >= 2,
    wrist: p[0],
    upright: !pinch && !fist && directions.filter((d) => d.up).length >= 3,
    points: p,
  }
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
      fingerDegrees: h?.directions.map((d) => d.degrees) ?? null,
      upright: h?.upright ?? false,
      profile: h?.profile ?? false,
      shape: !h ? 'small' : h.fist ? 'fist' : h.pinch ? 'pinch' : h.open ? 'open' : 'relaxed',
    }
  })
  const diagnostics = tracked.length === 2 ? triangle(...tracked) : undefined
  const prayer = prayerPose(tracked)
  return {
    ...pose(hands, diagnostics, prayer),
    detected,
    triangle: diagnostics,
    handCount: landmarks.length,
    wristDistance: prayer?.gap ?? null,
  }
}

// Prayer is symmetric. It can use two tracks even when overlapping hands
// receive ambiguous or duplicate labels. Never infer a clutch from this.
function prayerPose(tracked) {
  if (tracked.length === 1 && tracked[0].upright) {
    const { wrist, scale, profile } = tracked[0]
    return { kind: 'single', wrist, scale, profile }
  }
  if (tracked.length !== 2) return
  const [a, b] = tracked
  const scale = (a.scale + b.scale) / 2
  const gap = distance(a.wrist, b.wrist) / scale
  if (Math.max(a.scale, b.scale) > 1.65 * Math.min(a.scale, b.scale)) return { gap }
  const bothUp = a.upright && b.upright
  if (bothUp && gap <= 1.35 && Math.abs(a.wrist.y - b.wrist.y) <= 0.8 * scale)
    return { kind: 'together', gap, scale, wrist: midpoint(a.wrist, b.wrist) }
  if ((a.upright || a.spread) && (b.upright || b.spread) && Math.abs(a.wrist.x - b.wrist.x) >= 2 * scale)
    return {
      kind: 'apart',
      gap,
      scale,
      lowX: Math.min(a.wrist.x, b.wrist.x),
      highX: Math.max(a.wrist.x, b.wrist.x),
    }
  return { kind: bothUp ? 'opening' : undefined, gap }
}

export function pose(
  { Left: l, Right: r },
  diagnostics = l && r && triangle(l, r),
  prayer = prayerPose([l, r].filter(Boolean)),
) {
  // The roof is symmetric. Handedness can be uncertain when the tips touch.
  // Never use this shortcut to assign a clutch or drag.
  if (diagnostics && !diagnostics.missing.length) return { kind: 'triangle' }
  if (prayer?.kind) return prayer
  if (!l || !r) return { kind: 'lost' }
  const s = (l.scale + r.scale) / 2
  if (Math.max(l.scale, r.scale) > 1.65 * Math.min(l.scale, r.scale)) return { kind: 'lost' }
  if (l.fist && r.pinch) return { kind: 'rotate', point: r.grip }
  if (l.fist && r.open) return { kind: 'pan', point: r.palm }
  const span = distance(l.grip, r.grip)
  if (l.pinch && r.pinch && span > 0.72 * s) return { kind: 'zoom', span }
  if (!l.pinch && !r.pinch && !l.upright && !r.upright) return { kind: 'neutral' }
  return { kind: 'idle' }
}

export class Gestures {
  locked = false
  status = 'Idle'
  cancel() {
    this.last = this.kind = this.armedUntil = this.anchor = this.contact = undefined
    this.status = this.locked ? 'Return to neutral' : 'Idle'
  }
  step(input, time) {
    const { point, span } = input
    let { kind } = input
    if (kind === 'lost' || time - this.last > maxGap || time <= this.last) this.cancel()
    if (kind === 'lost') return
    // A single upright hand can bridge a known close pair. Without prior
    // wrist evidence, accept only a stationary, edge-on prayer silhouette.
    if (kind === 'single') {
      const near = this.contact && distance(input.wrist, this.contact.wrist) <= 0.85 * this.contact.scale
      if (this.armedUntil !== undefined) kind = near ? 'together' : 'opening'
      else if (this.contact ? near && (this.contact.pair || input.profile) : input.profile)
        kind = 'together'
      else kind = 'idle'
    }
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
    if (this.armedUntil === undefined) {
      if (kind !== 'together') this.contact = undefined
      else if (input.wrist && (!this.contact || (input.kind === 'together' && !this.contact.pair)))
        this.contact = { wrist: input.wrist, scale: input.scale, pair: input.kind === 'together' }
    }
    // One fixed window per uninterrupted hold. Jitter while opening must
    // neither extend the deadline nor force an immediate separation.
    if (kind === 'together' && this.armedUntil === undefined) {
      if (elapsed < dwell.together) {
        this.status = 'Hold prayer · fingers up'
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
          // For a hold inferred entirely from one profile, a second hand
          // simply entering the frame beside a stationary hand is insufficient.
          if (this.contact && !this.contact.pair) {
            const x = this.contact.wrist.x,
              margin = 0.35 * this.contact.scale
            if (!(input.lowX < x - margin && input.highX > x + margin)) {
              this.status = 'Armed · separate both hands'
              return
            }
          }
          this.locked = true
          this.cancel()
          return ['next']
        }
        if (['together', 'opening', 'idle', 'neutral'].includes(kind)) {
          this.status = 'Armed · open within 3 s'
          return
        }
      }
      this.armedUntil = this.contact = undefined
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
