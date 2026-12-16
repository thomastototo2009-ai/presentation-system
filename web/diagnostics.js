import { dwell } from './gestures.js'

const el = (id) => document.getElementById(id)
export function indicators(input, g, time, frozen) {
  const detected = input.detected ?? []
  el('gesture').textContent = frozen ? 'Paused' : g.status
  el('diagnostics').classList.toggle(
    'pointing',
    !frozen && !g.locked && ['up', 'down'].includes(input.kind),
  )
  el('shapes').textContent =
    detected.map((h) => h.side + (h.reliable ? ' ' : '? ') + h.shape).join(' · ') || 'Waiting for hands'
  const leftFist = detected.some((h) => h.side === 'Left' && h.reliable && h.shape === 'fist')
  function pointCount(direction) {
    const count = detected.filter((h) => h.direction === direction).length
    return count === 2 ? 'Check hand spacing' : count + ' / 2 pointing ' + direction
  }
  const needs = {
    rotate: leftFist ? 'Pinch right hand' : 'Close left fist',
    pan: leftFist ? 'Open right palm' : 'Close left fist',
    zoom: 'Pinch both hands',
    down: pointCount('down'),
    up: pointCount('up'),
    triangle: 'Shape not matched',
  }
  for (const [id, hint] of Object.entries(needs)) {
    const match = input.kind === id
    const row = el(id)
    row.classList.toggle('match', match)
    let message = input.kind === 'lost' && !['up', 'down'].includes(id) ? '—' : hint
    if (match) {
      if (frozen) message = 'Detected · paused'
      else if (g.locked) message = 'Detected · locked'
      else {
        const held = Math.floor(time - g.since)
        message = held < dwell[id] ? 'Hold ' + held + ' / ' + dwell[id] + ' ms' : 'Active'
      }
    }
    row.textContent = message
  }
  const t = input.triangle
  el('triangleDetail').textContent = t
    ? (t.missing[0] ?? 'Triangle matched') +
      ' · Top gap ' +
      t.roofGap.toFixed(2) +
      ' · Thumb gap ' +
      t.thumbGap.toFixed(2)
    : 'Triangle · needs both hands'
}
