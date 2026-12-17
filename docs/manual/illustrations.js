/*
 * Line-art gesture illustrations for the user manual.
 * Every hand is drawn here from simple geometry (finger chains + palm outlines),
 * so the artwork is original to this project. No traced or copied artwork.
 *
 * Drawing model: a hand is a list of parts (palm, fingers, thumb). Each part is
 * rendered as a white shape with an outward blue band of constant width, so
 * overlapping parts merge into one clean silhouette while the parts flagged
 * `sep` keep their own edge (finger gaps, thumb over fist).
 */
;(function () {
  const BLUE = '#1D3DE8'
  const ORANGE = '#FF6B1F'
  const LW = 3 // visible line width in drawing units
  const DETAIL = 2.4 // nails, creases

  // ---------- vector helpers ----------
  const V = (x, y) => ({ x, y })
  const add = (a, b) => V(a.x + b.x, a.y + b.y)
  const sub = (a, b) => V(a.x - b.x, a.y - b.y)
  const mul = (a, k) => V(a.x * k, a.y * k)
  const len = (a) => Math.hypot(a.x, a.y)
  const norm = (a) => {
    const l = len(a) || 1
    return V(a.x / l, a.y / l)
  }
  const perp = (a) => V(-a.y, a.x)
  const n2 = (n) => Math.round(n * 100) / 100
  const P = (p) => `${n2(p.x)} ${n2(p.y)}`
  let K = 1 // pose scale: geometry grows, line width stays constant
  const withScale = (k, fn) => { const old = K; K = k; try { return fn() } finally { K = old } }
  const pts = (arr) => arr.map(([x, y]) => V(x * K, y * K))

  // Catmull-Rom through points, emitted as cubic segments (current point = p[0]).
  function curve(p, closed) {
    const n = p.length
    const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
    let d = ''
    const segs = closed ? n : n - 1
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
      const c1 = add(p1, mul(sub(p2, p0), 1 / 6))
      const c2 = sub(p2, mul(sub(p3, p1), 1 / 6))
      d += ` C${P(c1)} ${P(c2)} ${P(p2)}`
    }
    return d
  }
  const blob = (arr) => {
    const p = pts(arr)
    return `M${P(p[0])}${curve(p, true)} Z`
  }
  const sweep = (a, b, c) => {
    const u = sub(a, c), v = sub(b, c)
    return u.x * v.y - u.y * v.x > 0 ? 1 : 0
  }
  const arc = (from, to, c, r) => ` A${n2(r)} ${n2(r)} 0 0 ${sweep(from, to, c)} ${P(to)}`

  // A finger / thumb: centre-line through points with radius per point.
  function chain(arr, radii, opts = {}) {
    const p = pts(arr)
    const n = p.length
    const R = (i) => (Array.isArray(radii) ? radii[i] : radii) * K
    const L = [], Rt = []
    for (let i = 0; i < n; i++) {
      let d, k = 1
      if (i === 0) d = norm(sub(p[1], p[0]))
      else if (i === n - 1) d = norm(sub(p[n - 1], p[n - 2]))
      else {
        const a = norm(sub(p[i], p[i - 1])), b = norm(sub(p[i + 1], p[i]))
        d = norm(add(a, b))
        k = Math.min(1 / Math.max(0.6, a.x * d.x + a.y * d.y), 1.5)
      }
      const nn = perp(d)
      L.push(add(p[i], mul(nn, R(i) * k)))
      Rt.push(sub(p[i], mul(nn, R(i) * k)))
    }
    const tipDir = norm(sub(p[n - 1], p[n - 2]))
    const baseDir = norm(sub(p[0], p[1]))
    const rt = R(n - 1), rb = R(0)
    const tipPt = add(p[n - 1], mul(tipDir, rt))
    const basePt = add(p[0], mul(baseDir, rb))
    const Lrev = L.slice().reverse(), Rrev = Rt.slice().reverse()
    const side1 = `M${P(L[0])}${curve(L)}`
    const tip = arc(L[n - 1], tipPt, p[n - 1], rt) + arc(tipPt, Rt[n - 1], p[n - 1], rt)
    const side2 = curve(Rrev)
    const u = side1 + tip + side2
    const d = u + arc(Rt[0], basePt, p[0], rb) + arc(basePt, L[0], p[0], rb) + ' Z'
    const part = { d, u: opts.closed ? d : u, sep: opts.sep !== false, details: [] }
    if (opts.nail !== false) part.details.push(nail(p[n - 1], tipDir, rt, opts.nailScale || 1))
    ;(opts.creases || []).forEach((i) => part.details.push(crease(p[i], norm(sub(p[i + 1], p[i - 1])), R(i))))
    return part
  }

  function nail(tip, dir, r, s) {
    const hw = r * 0.5 * s, hl = r * 0.62 * s
    const c = sub(tip, mul(dir, r * 0.42))
    const deg = (Math.atan2(dir.y, dir.x) * 180) / Math.PI + 90
    return `<rect x="${n2(-hw)}" y="${n2(-hl)}" width="${n2(hw * 2)}" height="${n2(hl * 2)}" rx="${n2(hw * 0.95)}" transform="translate(${P(c)}) rotate(${n2(deg)})" fill="#fff" stroke="${BLUE}" stroke-width="${DETAIL}"/>`
  }
  function crease(p, dir, r) {
    const v = perp(dir), w = r * 0.42
    const a = add(p, mul(v, w)), b = sub(p, mul(v, w)), c = add(p, mul(dir, r * 0.28))
    return `<path d="M${P(a)} Q${P(c)} ${P(b)}" fill="none" stroke="${BLUE}" stroke-width="${DETAIL}" stroke-linecap="round"/>`
  }
  const line = (d, w = DETAIL) => `<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const shape = (d, sep = false, details = []) => ({ d, u: d, sep, details })

  // Render a hand: union outline, white body, then separated parts front-most last.
  function hand(parts, transform = '', qa = 'hand') {
    let s = `<g transform="${transform}" data-qa="${qa}">`
    s += `<g fill="${BLUE}" stroke="${BLUE}" stroke-width="${LW * 2}" stroke-linejoin="round">${parts.map((p) => `<path d="${p.d}"/>`).join('')}</g>`
    s += `<g fill="#fff">${parts.map((p) => `<path d="${p.d}"/>`).join('')}</g>`
    parts.forEach((p) => {
      if (p.sep) {
        s += `<path d="${p.u}" fill="none" stroke="${BLUE}" stroke-width="${LW * 2}" stroke-linecap="round" stroke-linejoin="round"/>`
        s += `<path d="${p.d}" fill="#fff"/>`
      }
      s += p.details.join('')
    })
    return s + '</g>'
  }

  // Shirt cuff (short band, as in classic line-art icons): dark lining behind the wrist,
  // then the cuff front drawn over it.
  function cuff({ cx = 3, cy = 8, rx = 40, ry = 9.5, depth = 30, rot = 0 } = {}, transform = '') {
    const t = `${transform} rotate(${rot} ${cx} ${cy})`
    const back = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${BLUE}" stroke="${BLUE}" stroke-width="${LW * 2}"/>`
    const front = `M${cx - rx} ${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L${cx + rx + 3} ${cy + depth} Q${cx} ${cy + depth + ry * 1.5} ${cx - rx - 3} ${cy + depth} Z`
    return {
      back: `<g transform="${t}">${back}</g>`,
      front: `<g transform="${t}">${hand([shape(front)], '', 'cuff')}</g>`,
    }
  }

  // ---------- hand poses (right hand, back of hand toward viewer, wrist at origin) ----------
  function openHand() {
    return [
      shape(blob([[-28, 8], [28, 8], [38, -28], [46, -70], [42, -92], [24, -101], [0, -104], [-24, -101], [-40, -92], [-46, -68], [-40, -40], [-34, -14]])),
      chain([[36, -84], [44, -114], [50, -142]], [9.5, 9, 8.5], { creases: [1] }),
      chain([[16, -96], [20, -132], [23, -168]], [11, 10.5, 10], { creases: [1] }),
      chain([[-6, -100], [-6, -140], [-6, -180]], [11.5, 11, 10.5], { creases: [1] }),
      chain([[-28, -94], [-33, -130], [-37, -165]], [11, 10.5, 10], { creases: [1] }),
      chain([[-36, -46], [-54, -66], [-68, -92], [-76, -116]], [14, 13, 12, 11], { creases: [2] }),
    ]
  }
  function fist() {
    const folds = [[39, -124], [17.5, -140], [-5.5, -146], [-29, -138]]
    const parts = [
      shape(blob([[-28, 8], [28, 8], [38, -30], [47, -70], [44, -98], [0, -106], [-40, -100], [-50, -72], [-42, -34]])),
      chain([[38, -86], [40, -124]], 11, { closed: true, nail: false }),
      chain([[17, -94], [18, -140]], 12, { closed: true, nail: false }),
      chain([[-5, -96], [-6, -146]], 12.5, { closed: true, nail: false }),
      chain([[-28, -92], [-30, -138]], 12.5, { closed: true, nail: false }),
      chain([[-50, -38], [-46, -78], [-24, -95], [8, -99]], [14, 13, 12, 11], { closed: true, creases: [2] }),
    ]
    folds.forEach(([x, top], i) => parts[i + 1].details.push(line(`M${x - 6} ${top + 14} Q${x} ${top + 18} ${x + 6} ${top + 14}`)))
    return parts
  }
  // Thumb and index tips touching in a ring; the other three fingers relaxed upright.
  function pinch() {
    return [
      shape(blob([[-28, 8], [28, 8], [38, -28], [46, -70], [42, -92], [22, -101], [0, -103], [-22, -99], [-38, -84], [-44, -56], [-38, -22]])),
      chain([[36, -84], [45, -112], [52, -136]], [9.5, 9, 8.5], { creases: [1] }),
      chain([[16, -96], [21, -132], [25, -164]], [11, 10.5, 10], { creases: [1] }),
      chain([[-5, -100], [-4, -140], [-2, -176]], [11.5, 11, 10.5], { creases: [1] }),
      chain([[-25, -94], [-35, -128], [-56, -138], [-76, -120]], [11, 10.5, 10, 9.5], { creases: [1] }),
      chain([[-34, -48], [-55, -80], [-71, -100]], [14, 12.5, 11], { creases: [1] }),
    ]
  }
  // Index finger extended, other fingers curled, thumb across them (pointing up).
  function point() {
    const parts = [
      shape(blob([[-28, 8], [28, 8], [38, -30], [47, -70], [44, -98], [0, -106], [-40, -100], [-50, -72], [-42, -34]])),
      chain([[38, -86], [40, -124]], 11, { closed: true, nail: false }),
      chain([[17, -94], [18, -140]], 12, { closed: true, nail: false }),
      chain([[-4, -96], [-5, -146]], 12.5, { closed: true, nail: false }),
      chain([[-28, -96], [-30, -152], [-31, -204]], [11.5, 11, 10.5], { creases: [1] }),
      chain([[-50, -38], [-46, -78], [-26, -94], [4, -98]], [14, 13, 12, 11], { closed: true, creases: [2] }),
    ]
    ;[[39, -124], [17.5, -140], [-4.5, -146]].forEach(([x, top], i) => parts[i + 1].details.push(line(`M${x - 6} ${top + 14} Q${x} ${top + 18} ${x + 6} ${top + 14}`)))
    return parts
  }
  // Open hand at rest: fingers loosely together, thumb relaxed.
  function relaxedHand() {
    return [
      shape(blob([[-28, 8], [28, 8], [38, -28], [44, -70], [40, -92], [22, -101], [0, -104], [-24, -101], [-40, -92], [-46, -68], [-40, -40], [-34, -14]])),
      chain([[33, -86], [37, -112], [39, -136]], [9.5, 9, 8.5], { creases: [1] }),
      chain([[14, -96], [16, -130], [17, -162]], [11, 10.5, 10], { creases: [1] }),
      chain([[-7, -100], [-8, -138], [-9, -174]], [11.5, 11, 10.5], { creases: [1] }),
      chain([[-28, -94], [-31, -128], [-33, -160]], [11, 10.5, 10], { creases: [1] }),
      chain([[-36, -46], [-50, -68], [-58, -94], [-61, -116]], [14, 13, 12, 11], { creases: [2] }),
    ]
  }
  // Right hand of the reset triangle, in figure coordinates (apex on x = 0).
  function triangleRight() {
    return [
      shape(blob([[64, 22], [102, 22], [112, -14], [114, -56], [104, -92], [80, -110], [54, -100], [42, -70], [50, -40], [62, -20]])),
      chain([[100, -90], [94, -116], [86, -140]], [9, 8.5, 8], { creases: [1] }),
      chain([[86, -102], [74, -136], [62, -164]], [10.5, 10, 9.5], { creases: [1] }),
      chain([[70, -106], [54, -142], [40, -176]], [11, 10.5, 10], { creases: [1] }),
      chain([[52, -98], [32, -134], [11, -168]], [10.5, 10, 9.5], { creases: [1] }),
      chain([[58, -38], [36, -44], [13, -46]], [13, 12, 11], { creases: [1] }),
    ]
  }

  // ---------- orange motion language ----------
  function arrow(d, end, dir, { w = 3.2 } = {}) {
    const u = norm(dir), h = 12
    const rot = (v, a) => V(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a))
    const a = add(end, mul(rot(u, Math.PI - 0.5), h)), b = add(end, mul(rot(u, Math.PI + 0.5), h))
    return `<g fill="none" stroke="${ORANGE}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/><path d="M${P(a)} L${P(end)} L${P(b)}"/></g>`
  }
  const qArrow = (p0, c, p1, o) => arrow(`M${p0[0]} ${p0[1]} Q${c[0]} ${c[1]} ${p1[0]} ${p1[1]}`, V(p1[0], p1[1]), V(p1[0] - c[0], p1[1] - c[1]), o)
  const hArrow = (x0, x1, y) => qArrow([x0, y], [(x0 + x1) / 2, y], [x1, y])
  function marks(cx, cy, r1, r2, angles) {
    return `<g stroke="${ORANGE}" stroke-width="3.2" stroke-linecap="round">${angles
      .map((a) => {
        const t = (a * Math.PI) / 180
        return `<line x1="${n2(cx + r1 * Math.cos(t))}" y1="${n2(cy + r1 * Math.sin(t))}" x2="${n2(cx + r2 * Math.cos(t))}" y2="${n2(cy + r2 * Math.sin(t))}"/>`
      })
      .join('')}</g>`
  }
  // Hold timer: ring with an orange progress arc and a label.
  function timer(cx, cy, r, label, frac = 0.8) {
    const a0 = -Math.PI / 2, a1 = a0 + frac * 2 * Math.PI
    const p0 = V(cx + r * Math.cos(a0), cy + r * Math.sin(a0)), p1 = V(cx + r * Math.cos(a1), cy + r * Math.sin(a1))
    return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#E3E7F5" stroke-width="3"/>
      <path d="M${P(p0)} A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${P(p1)}" fill="none" stroke="${ORANGE}" stroke-width="3.6" stroke-linecap="round"/>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" class="svg-label" fill="${ORANGE}">${label}</text></g>`
  }
  const tag = (x, y, text, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="svg-tag">${text}</text>`
  const sign = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" class="svg-sign" fill="${ORANGE}">${s}</text>`
  const pill = (x, y, text, color = ORANGE) => {
    const w = 92
    return `<g><rect x="${x - w / 2}" y="${y - 14}" width="${w}" height="28" rx="14" fill="#fff" stroke="${color}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="svg-pill" fill="${color}">${text}</text></g>`
  }

  // Place a pose: translate, rotate, mirror (left hand), with its cuff.
  function place(pose, { x, y, rot = 0, left = false, cuff: c = {}, qa = 'hand' }) {
    const t = `translate(${x} ${y}) rotate(${rot}) scale(${left ? -1 : 1} 1)`
    if (c === false) return hand(pose, t, qa)
    const cf = cuff(c, t)
    return cf.back + hand(pose, t, qa) + cf.front
  }

  // ---------- figures (viewBox 440 x 380; hand labels sit on a common baseline) ----------
  const W = 440, H = 380, BASE = 366
  const svg = (inner) => `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img">${inner}</svg>`

  const figures = {
    clutch: () =>
      svg(
        marks(212, 138, 42, 60, [-150, -120, -90, -60, -30]) +
          place(fist(), { x: 212, y: 300, left: true, rot: 3 }) +
          pill(356, 208, 'ON 握住') +
          pill(356, 250, 'OFF 放開', '#8A93B5') +
          tag(212, BASE, 'L 左手')
      ),
    rotate: () =>
      svg(
        marks(106, 152, 36, 50, [-140, -110, -80]) +
          place(fist(), { x: 108, y: 300, left: true, rot: 4 }) +
          place(pinch(), { x: 322, y: 300, rot: -3 }) +
          arrow('M226 120 A 96 40 -12 1 1 408 92', V(408, 92), V(8, 30)) +
          tag(108, BASE, 'L 左手') +
          tag(322, BASE, 'R 右手')
      ),
    pan: () =>
      svg(
        marks(106, 152, 36, 50, [-140, -110, -80]) +
          place(fist(), { x: 108, y: 300, left: true, rot: 4 }) +
          place(openHand(), { x: 320, y: 300 }) +
          qArrow([314, 92], [314, 78], [314, 56]) +
          hArrow(392, 424, 172) +
          hArrow(240, 208, 172) +
          tag(108, BASE, 'L 左手') +
          tag(320, BASE, 'R 右手')
      ),
    zoom: () =>
      svg(
        place(pinch(), { x: 112, y: 300, left: true }) +
          place(pinch(), { x: 328, y: 300 }) +
          hArrow(198, 120, 46) + sign(220, 56, '+') + hArrow(242, 320, 46) +
          hArrow(132, 196, 96) + sign(220, 104, '−') + hArrow(308, 244, 96) +
          tag(112, BASE, 'L 左手') +
          tag(328, BASE, 'R 右手')
      ),
    // Both index fingers down for 0.5 s. The hands hang from above (vertical flip keeps the thumb inward).
    next: () =>
      svg(
        place(point(), { x: 116, y: 60, rot: 180 }) +
          place(point(), { x: 324, y: 60, rot: 180, left: true }) +
          qArrow([144, 288], [144, 300], [144, 326]) +
          qArrow([296, 288], [296, 300], [296, 326]) +
          timer(220, 176, 30, '0.5 s') +
          tag(116, BASE, 'L 左手') +
          tag(324, BASE, 'R 右手')
      ),
    back: () =>
      svg(
        place(point(), { x: 116, y: 300, left: true }) +
          place(point(), { x: 324, y: 300 }) +
          qArrow([144, 80], [144, 68], [144, 42]) +
          qArrow([296, 80], [296, 68], [296, 42]) +
          timer(220, 200, 30, '0.5 s') +
          tag(116, BASE, 'L 左手') +
          tag(324, BASE, 'R 右手')
      ),
    lockout: () =>
      svg(
        lock(220, 84) +
          place(relaxedHand(), { x: 112, y: 290, left: true, rot: -8 }) +
          place(relaxedHand(), { x: 328, y: 290, rot: 8 }) +
          qArrow([176, 96], [176, 110], [176, 132]) +
          qArrow([264, 96], [264, 110], [264, 132]) +
          tag(220, BASE, '雙手放鬆 · 回到中立')
      ),
    reset: () => {
      const k = 1.22
      const pose = withScale(k, triangleRight)
      const c = { cx: 83 * k, cy: 22 * k, rx: 30, ry: 8, rot: 0 }
      return svg(
        `<path d="M220 84 L264 192 L176 192 Z" fill="#FFF1E8" stroke="${ORANGE}" stroke-width="2.6" stroke-dasharray="2 8" stroke-linecap="round" stroke-linejoin="round"/>` +
          place(pose, { x: 220, y: 274, left: true, cuff: c }) +
          place(pose, { x: 220, y: 274, cuff: c }) +
          timer(394, 56, 30, 'hold') +
          tag(220, BASE, '食指相觸 · 拇指相觸')
      )
    },
  }
  // Padlock, shackle closed: the navigation lock after a stage change.
  function lock(cx, cy) {
    const w = 64, h = 50, x = cx - w / 2, y = cy - 4
    const body = `M${x + 12} ${y} H${x + w - 12} Q${x + w} ${y} ${x + w} ${y + 12} V${y + h - 12} Q${x + w} ${y + h} ${x + w - 12} ${y + h} H${x + 12} Q${x} ${y + h} ${x} ${y + h - 12} V${y + 12} Q${x} ${y} ${x + 12} ${y} Z`
    const arc = `M${cx - 19} ${y + 4} V${y - 18} A19 19 0 0 1 ${cx + 19} ${y - 18} V${y + 4}`
    return `<path d="${arc}" fill="none" stroke="${BLUE}" stroke-width="${LW * 2 + 8}"/><path d="${arc}" fill="none" stroke="#fff" stroke-width="8"/>` +
      hand([shape(body)], '', 'lock') +
      `<circle cx="${cx}" cy="${y + 20}" r="5" fill="${BLUE}"/><path d="M${cx} ${y + 24} V${y + 34}" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>`
  }

  // ---------- room setup, top view (page 3) ----------
  function setupPlan() {
    const w = 600, h = 186, cx = 44, cy = 74
    const r1 = 120, r2 = 300, th = (13 * Math.PI) / 180 // 1 m and 2.5 m to scale; camera field ±13°
    const at = (r, a) => `${n2(cx + r * Math.cos(a))} ${n2(cy + r * Math.sin(a))}`
    let s = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">`
    // camera field and the gesture zone (1 – 2.5 m)
    s += `<path d="M${cx} ${cy} L${at(r1, -th)} M${cx} ${cy} L${at(r1, th)}" stroke="${BLUE}" stroke-opacity=".3" stroke-width="1.6"/>`
    s += `<path d="M${at(r1, -th)} A${r1} ${r1} 0 0 1 ${at(r1, th)} L${at(r2, th)} A${r2} ${r2} 0 0 0 ${at(r2, -th)} Z" fill="#EEF1FF" stroke="${BLUE}" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>`
    s += `<text x="${cx + r1 + 58}" y="${cy + 5}" text-anchor="middle" class="svg-zone">手勢區</text>`
    // presenter, top view (shoulders and head), facing the MacBook
    const px = cx + 236
    s += hand([shape(blob([[px - 6, cy - 34], [px - 14, cy], [px - 6, cy + 34], [px + 10, cy + 30], [px + 14, cy], [px + 10, cy - 30]])), shape(`M${px - 2} ${cy} m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0`, true)], '', 'person')
    // MacBook, top view, camera on the edge facing the presenter
    s += hand([shape(`M${cx - 30} ${cy - 40} H${cx - 4} Q${cx + 2} ${cy - 40} ${cx + 2} ${cy - 34} V${cy + 34} Q${cx + 2} ${cy + 40} ${cx - 4} ${cy + 40} H${cx - 30} Q${cx - 36} ${cy + 40} ${cx - 36} ${cy + 34} V${cy - 34} Q${cx - 36} ${cy - 40} ${cx - 30} ${cy - 40} Z`)], '', 'mac')
    s += `<circle cx="${cx - 3}" cy="${cy}" r="3" fill="${BLUE}"/>`
    // big screen behind the presenter, with its backlight
    const sx = w - 40
    s += hand([shape(`M${sx + 6} 8 H${sx + 18} Q${sx + 24} 8 ${sx + 24} 14 V${cy * 2 - 14} Q${sx + 24} ${cy * 2 - 8} ${sx + 18} ${cy * 2 - 8} H${sx + 6} Q${sx} ${cy * 2 - 8} ${sx} ${cy * 2 - 14} V14 Q${sx} 8 ${sx + 6} 8 Z`)], '', 'screen')
    s += marks(sx + 12, cy, 30, 46, [150, 170, 190, 210])
    // scale bar, 1 m to 2.5 m
    const tick = (r, label) => `<path d="M${cx + r} ${h - 34} V${h - 22}" stroke="${ORANGE}" stroke-width="2.6" stroke-linecap="round"/><text x="${cx + r}" y="${h - 10}" text-anchor="middle" class="svg-dist">${label}</text>`
    s += `<path d="M${cx + r1} ${h - 28} H${cx + r2}" stroke="${ORANGE}" stroke-width="2.6" stroke-linecap="round"/>` + tick(r1, '1 m') + tick(r2, '2.5 m')
    s += `<text x="6" y="${h - 10}" class="svg-tag">MacBook</text>`
    s += `<text x="${sx + 12}" y="${h - 10}" text-anchor="middle" class="svg-tag">大屏幕</text>`
    return s + '</svg>'
  }

  window.renderIllustrations = function () {
    document.querySelectorAll('[data-figure]').forEach((el) => {
      const name = el.getAttribute('data-figure')
      el.innerHTML = name === 'setup' ? setupPlan() : figures[name]()
    })
  }
})()
