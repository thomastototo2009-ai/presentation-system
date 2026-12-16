import { dwell } from './gestures.js'

const el = (id) => document.getElementById(id)
export function indicators(input, g, time, frozen) {
  const detected = input.detected ?? []
  el('gesture').textContent = frozen ? 'Paused' : g.status
  el('diagnostics').classList.toggle('armed', !frozen && g.armedUntil >= time)
  el('shapes').textContent =
    detected.map((h) => h.side + (h.reliable ? ' ' : '? ') + h.shape).join(' · ') || 'Waiting for hands'
  const leftFist = detected.some((h) => h.side === 'Left' && h.reliable && h.shape === 'fist')
  const needs = {
    rotate: leftFist ? 'Pinch right hand' : 'Close left fist',
    pan: leftFist ? 'Open right palm' : 'Close left fist',
    zoom: 'Pinch both hands',
    together: 'Wrists close · fingers up',
    triangle: 'Shape not matched',
  }
  for (const [id, hint] of Object.entries(needs)) {
    const match =
      id === 'together' ? g.kind === 'together' || g.armedUntil !== undefined : input.kind === id
    const row = el(id)
    row.classList.toggle('match', match)
    let message = input.kind === 'lost' ? '—' : hint
    if (match) {
      if (frozen) message = 'Detected · paused'
      else if (g.locked) message = 'Detected · locked'
      else if (id === 'together' && g.armedUntil !== undefined) {
        const left = g.armedUntil - time
        message = left < 0 ? 'Expired' : 'Armed · ' + (Math.ceil(left / 100) / 10).toFixed(1) + ' s'
      } else {
        const held = Math.round(time - g.since)
        message = held < dwell[id] ? 'Hold ' + held + ' / ' + dwell[id] + ' ms' : 'Active'
      }
    }
    row.textContent = message
  }
  const count = input.handCount ?? 0
  const wrist = input.wristDistance == null ? '—' : input.wristDistance.toFixed(2)
  const up = detected.filter((h) => h.upright).length
  el('prayerDetail').textContent =
    'Prayer · ' +
    count +
    (count === 1 ? ' hand' : ' hands') +
    ' · ' +
    up +
    ' upright · Wrist gap ' +
    wrist
  const t = input.triangle
  el('triangleDetail').textContent = t
    ? (t.missing[0] ?? 'Triangle matched') +
      ' · Top gap ' +
      t.roofGap.toFixed(2) +
      ' · Thumb gap ' +
      t.thumbGap.toFixed(2)
    : 'Triangle · needs both hands'
}
