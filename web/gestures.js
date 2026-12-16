// All geometry is measured in image widths, in selfie coordinates.
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const length3 = (a, b) => Math.hypot(distance(a, b), a.z - b.z)
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
export const dwell = { together: 500, triangle: 650, zoom: 200, rotate: 100, pan: 150, neutral: 200 }
const maxGap = 220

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
    index: p[8],
    thumb: p[4],
    middle: p[12],
    wrist: p[0],
    upright: open && p[0].y - p[12].y > 1.15 * scale,
    pointing: fingers[0].extended,
  }
}

// Reject incomplete and ambiguous pairs instead of assigning hands by screen position.
export function pose(hands) {
  const { Left: l, Right: r } = hands
  if (!l || !r) return { kind: 'lost' }
  const s = (l.scale + r.scale) / 2
  if (Math.max(l.scale, r.scale) > 1.65 * Math.min(l.scale, r.scale)) return { kind: 'lost' }
  if (l.fist && r.pinch) return { kind: 'rotate', point: r.grip }
  if (l.fist && r.open) return { kind: 'pan', point: r.palm }
  const span = distance(l.grip, r.grip)
  if (l.pinch && r.pinch && span > 0.72 * s) return { kind: 'zoom', span }
  const top = midpoint(l.index, r.index)
  const base = midpoint(l.thumb, r.thumb)
  if (
    l.pointing &&
    r.pointing &&
    distance(l.index, r.index) < 0.53 * s &&
    distance(l.thumb, r.thumb) < 0.53 * s &&
    base.y - top.y > 0.78 * s &&
    Math.abs(top.x - base.x) < 0.55 * s &&
    r.wrist.x - l.wrist.x > 1.25 * s &&
    l.index.x - l.wrist.x > 0.46 * s &&
    r.wrist.x - r.index.x > 0.46 * s
  )
    return { kind: 'triangle' }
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
    this.last = this.kind = this.armed = this.anchor = undefined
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
    if (kind === 'together') {
      if (elapsed >= dwell.together) this.armed = time
      this.status = this.armed !== undefined ? 'Armed · open palms' : 'Hold palms together'
      return
    }
    if (this.armed !== undefined && time - this.armed <= 1200 && ['opening', 'apart'].includes(kind)) {
      if (kind === 'opening') return
      this.locked = true
      this.cancel()
      return ['next']
    }
    this.armed = undefined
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
