// Few, large, precise English labels. Each label is anchored to a 3D point and drawn as
// HTML (crisp type at any screen size) with a thin leader line.
import * as THREE from 'three';

const SVGNS = 'http://www.w3.org/2000/svg';

export function createLabels(root, svg) {
  const items = new Map();
  const v = new THREE.Vector3();

  function project(p, camera, w, h) {
    v.copy(p).project(camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, behind: v.z > 1 };
  }

  const classOf = (spec) => spec.kind === 'title' ? 'title' : spec.kind === 'question' ? 'question' : spec.kind === 'choice' ? 'choice' + (spec.long ? ' long' : '') + (spec.wide ? ' wide' : '')
    : 'tag' + (spec.small ? ' small' : '') + (spec.letter ? ' letter' : '') + (spec.accent ? ' accent' : '') + (spec.warn ? ' warn' : '');
  const markupOf = (spec) => spec.kind === 'choice' ? spec.html : spec.kind === 'title'
    ? `${spec.eyebrow ? `<div class="eyebrow">${spec.eyebrow}</div>` : ''}<div class="t">${spec.text}</div>${spec.sub ? `<div class="s">${spec.sub}</div>` : ''}`
    : spec.kind === 'question'
      ? `<div class="eyebrow">Question</div><div class="qt">${spec.text}</div>`
      : `<div>${spec.text}</div>${spec.sub ? `<div class="s">${spec.sub}</div>` : ''}`;

  function ensure(spec) {
    let it = items.get(spec.id);
    if (it) return it;
    const el = document.createElement('div');
    el.className = classOf(spec);
    el.innerHTML = markupOf(spec);
    if (spec.color) el.style.color = spec.color;
    el.style.opacity = 0;
    root.appendChild(el);
    it = { el, spec, html: spec.html, cls: el.className, mk: markupOf(spec) };
    if (spec.kind === 'tag' && !spec.noLeader) {
      it.line = document.createElementNS(SVGNS, 'line');
      it.dot = document.createElementNS(SVGNS, 'circle');
      svg.append(it.line, it.dot);
    }
    items.set(spec.id, it);
    return it;
  }

  /** specs: [{id, kind: 'title'|'tag'|'question'|'choice', html (choice; may change, e.g. at the reveal), reveal (choice, 0-1), long, wide, text, sub, small, letter, center, color, opacity, anchor(): Vector3, camera, offset: [x, y] in vh}] */
  function update(specs) {
    const w = window.innerWidth, h = window.innerHeight, vh = h / 100;
    const seen = new Set();
    for (const spec of specs) {
      const it = ensure(spec);
      seen.add(spec.id);
      const o = Math.max(0, Math.min(1, spec.opacity));
      it.el.style.opacity = o.toFixed(3);
      const rise = (1 - o) * 0.9 * vh;
      if (spec.kind === 'choice' && spec.html !== it.html) { it.el.innerHTML = it.html = spec.html; } // the answer enters the DOM only at the reveal
      if (spec.kind === 'title' || spec.kind === 'tag') {
        // live values (Part 2) can change a label's words or its warning colour: update in place
        const mk = markupOf(spec), cls = classOf(spec);
        if (mk !== it.mk) it.el.innerHTML = it.mk = mk;
        if (cls !== it.cls) it.el.className = it.cls = cls;
      }
      if (spec.kind === 'choice') it.el.style.setProperty('--r', Math.max(0, Math.min(1, spec.reveal ?? 0)).toFixed(3));
      if (spec.kind === 'title' || spec.kind === 'question' || spec.kind === 'choice') {
        it.el.style.transform = spec.kind === 'title' ? `translate3d(0, ${rise.toFixed(1)}px, 0)` : `translate3d(-50%, ${rise.toFixed(1)}px, 0)`;
        continue;
      }
      if (o <= 0.001) { hideLines(it); continue; }
      const p = project(spec.anchor(), spec.camera, w, h);
      if (p.behind) { it.el.style.opacity = 0; hideLines(it); continue; }
      const [ox, oy] = spec.offset ?? [6, -6];
      const tx = p.x + ox * vh, ty = p.y + oy * vh;
      const right = ox >= 0;
      const ax = spec.center ? '-50%' : right ? '0' : '-100%';
      it.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${(ty + rise).toFixed(1)}px, 0) translate(${ax}, -50%)`;
      if (it.line) {
        const gap = 0.9 * vh;
        const ex = tx + (right ? -gap : gap);
        setLine(it.line, p.x, p.y, ex, ty, o);
        it.dot.setAttribute('cx', p.x.toFixed(1));
        it.dot.setAttribute('cy', p.y.toFixed(1));
        it.dot.setAttribute('r', (0.42 * vh).toFixed(2));
        it.dot.style.opacity = o;
      }
    }
    for (const [id, it] of items) if (!seen.has(id)) { it.el.style.opacity = 0; hideLines(it); }
  }

  function setLine(l, x1, y1, x2, y2, o) {
    l.setAttribute('x1', x1.toFixed(1)); l.setAttribute('y1', y1.toFixed(1));
    l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1));
    l.style.opacity = o;
  }
  function hideLines(it) {
    for (const k of ['line', 'dot']) if (it[k]) it[k].style.opacity = 0;
  }

  return { update };
}
