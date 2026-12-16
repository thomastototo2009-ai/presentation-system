// 2D distances are normalised by mean palm size. The selfie image determines
// the two slopes of the roof, independent of detector order or dominant hand.
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const tips = [8, 12, 16, 20]

function side(p, inward, scale) {
  const spread = Math.max(...tips.slice(1).map((i) => gap(p[i], p[i - 4])))
  // The two longest fingers define the roof. The pinky may be partly hidden.
  const run = (inward * (p[8].x + p[12].x - p[5].x - p[9].x)) / 2
  const rise = (p[5].y + p[9].y - p[8].y - p[12].y) / 2
  return {
    roofRun: run / scale,
    roofRise: rise / scale,
    fingerGap: spread / scale,
    thumbRun: (inward * (p[4].x - p[2].x)) / scale,
    thumbRise: Math.abs(p[4].y - p[2].y) / scale,
  }
}

export function triangle(a, b) {
  const scale = (a.scale + b.scale) / 2
  const [l, r] = a.wrist.x < b.wrist.x ? [a.points, b.points] : [b.points, a.points]
  // Either index or middle tip can reach the apex first.
  const pairs = [
    [8, 8],
    [8, 12],
    [12, 8],
    [12, 12],
  ]
  const [i, j] = pairs.reduce((best, pair) =>
    gap(l[pair[0]], r[pair[1]]) < gap(l[best[0]], r[best[1]]) ? pair : best,
  )
  const left = side(l, 1, scale),
    right = side(r, -1, scale)
  const sides = [left, right]
  const roofGap = gap(l[i], r[j]) / scale
  const thumbGap = gap(l[4], r[4]) / scale
  const height = (l[4].y + r[4].y - l[i].y - r[j].y) / (2 * scale)
  const offset = Math.abs(l[4].x + r[4].x - l[i].x - r[j].x) / (2 * scale)
  const width = (r[2].x - l[2].x) / scale
  const checks = [
    [Math.max(a.scale, b.scale) <= 1.65 * Math.min(a.scale, b.scale), 'Keep hands at similar depth'],
    [sides.every((s) => s.roofRun >= 0.2 && s.roofRise >= 0.2), 'Angle fingers inward and up'],
    [sides.every((s) => s.fingerGap <= 0.59), 'Bring fingers together'],
    [roofGap <= 0.48, 'Touch fingertips at the top'],
    [
      sides.every((s) => s.thumbRun >= 0.25 && s.thumbRise <= 0.16 + 0.42 * s.thumbRun),
      'Extend thumbs horizontally',
    ],
    [thumbGap <= 0.44, 'Touch thumb tips'],
    [height >= 0.55 && width >= 0.85 && offset <= 0.55, 'Open the triangular window'],
  ]
  const missing = checks.filter(([ok]) => !ok).map(([, hint]) => hint)
  return { roofGap, thumbGap, height, width, offset, left, right, missing }
}
