// Synthetic landmark fixtures in mirrored camera space. Raw detector labels
// reproduce the reversed clutch Thomas observed on the built-in camera.
export function points(shape, x) {
  const p = Array.from({ length: 21 }, () => ({ x, y: 0.6, z: 0 }))
  for (let i = 0; i < 4; i++) {
    const ys = shape === 'fist' ? [0.5, 0.46, 0.48, 0.54] : [0.5, 0.46, 0.43, 0.4]
    ys.forEach((y, j) => {
      p[5 + i * 4 + j] = { x: x + 0.02 * (i - 1), y, z: 0 }
    })
  }
  p[4] = shape === 'pinch' ? p[8] : { x: x - 0.06, y: 0.5, z: 0 }
  return p
}

// Approximate the supplied roof reference in 554 × 554 image coordinates.
// MCP, PIP, DIP, tip for each grouped finger, with thumb tips across the base.
export function roof() {
  const xy = [
    [77, 348],
    [137, 327],
    [183, 317],
    [226, 317],
    [273, 322],
    [185, 267],
    [224, 225],
    [250, 185],
    [273, 157],
    [187, 242],
    [218, 213],
    [242, 185],
    [259, 166],
    [173, 237],
    [199, 213],
    [223, 190],
    [245, 177],
    [154, 232],
    [183, 218],
    [199, 203],
    [219, 188],
  ]
  return [false, true].map((mirror) =>
    xy.map(([x, y]) => ({ x: mirror ? 1 - x / 554 : x / 554, y: y / 554, z: 0 })),
  )
}
export function raw(landmarks) {
  return {
    landmarks,
    aspect: 1,
    labels: [
      { categoryName: 'Right', score: 0.98 },
      { categoryName: 'Left', score: 0.97 },
    ].slice(0, landmarks.length),
  }
}

// Synthetic index point with the other three fingers bent. Rotate the
// whole hand around the wrist to represent different teaching directions.
export function point(degrees, x = 0.5, y = 0.5, size = 1) {
  const p = points('fist', 0.5)
  p.splice(5, 4, ...points('open', 0.5).slice(5, 9))
  const theta = (degrees * Math.PI) / 180
  return p.map((pt) => {
    const dx = pt.x - 0.5,
      dy = pt.y - 0.6
    return {
      x: x + size * (dx * Math.cos(theta) - dy * Math.sin(theta)),
      y: y + size * (dy * Math.cos(theta) + dx * Math.sin(theta)),
      z: 0,
    }
  })
}
