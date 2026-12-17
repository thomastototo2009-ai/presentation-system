// All dial arithmetic uses integer tenths. Reject invalid requests without rounding or clamping.
export const p200 = Object.freeze({ mode: 'forward', plunger: 0, volumeUL: 20 })
export const modes = ['forward', 'reverse', 'repeat']
export function volumeError(ul) {
  if (!Number.isFinite(ul) || ul < 20 || ul > 200) return 'Outside the P200 range · enter 20–200 µL'
  if (!Number.isInteger(ul * 5)) return 'Use 0.2 µL increments'
  return ''
}
export function readout(ul) {
  const [whole, fraction] = ul.toFixed(1).split('.')
  return { indicator: whole.padStart(3, '0'), tenths: '.' + fraction }
}
export function changePipette(p, [action, value]) {
  switch (action) {
    case 'mode':
      return modes.includes(value) ? { ...p, mode: value, plunger: 0 } : p
    case 'plunger':
      return [0, 1, 2].includes(value) ? { ...p, plunger: value } : p
    case 'volume':
      return volumeError(value) ? p : { ...p, volumeUL: value }
    case 'adjust':
      return changePipette(p, ['volume', (p.volumeUL * 10 + 2 * value) / 10])
    default:
      return p
  }
}

// Only a deliberate open left hand plus a right pinch can drive the plunger.
// Measure travel in the right palm's width at engagement, in aspect-corrected coordinates.
export class Plunger {
  clear() {
    this.anchor = undefined
    this.level = 0
    this.last = undefined
  }
  step(input, time) {
    const previous = this.level || 0
    const valid = input.kind === 'plunger' && input.width > 0
    if (!valid || time - this.last > 220 || time <= this.last) this.clear()
    if (valid) {
      this.last = time
      this.anchor ??= { y: input.y, width: input.width }
      // Coordinate subtraction can leave a one-width displacement a few ulps short.
      const depth = (input.y - this.anchor.y) / this.anchor.width + 1e-9
      // Hysteresis keeps jitter near a stop from repeatedly changing it.
      this.level =
        depth >= 2 || (this.level === 2 && depth >= 1.8)
          ? 2
          : depth >= 1 || (this.level >= 1 && depth >= 0.8)
            ? 1
            : 0
    }
    if (previous !== this.level) return ['plunger', this.level]
  }
}
