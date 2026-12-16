export const commands = {
  'next stage': ['next'],
  'previous stage': ['previous'],
  'zoom in': ['zoom', 1.2],
  'zoom out': ['zoom', 1 / 1.2],
  'reset view': ['reset'],
  freeze: ['freeze'],
  resume: ['resume'],
}
export const grammar = JSON.stringify([
  ...Object.keys(commands).flatMap((c) => ['friday ' + c, c]),
  'friday',
  '[unk]',
])
export function speech({ text, result }) {
  const words = text.trim().toLowerCase().split(/\s+/)
  if (words.shift() !== 'friday') return
  const phrase = words.join(' ')
  if (!Object.hasOwn(commands, phrase)) return
  if (
    !result ||
    result.length !== words.length + 1 ||
    !result.every((w, i) => w.word === (i ? words[i - 1] : 'friday') && w.conf >= (i ? 0.7 : 0.9))
  )
    return
  return commands[phrase]
}

export const keys = {
  ArrowLeft: ['rotate', -0.12, 0],
  ArrowRight: ['rotate', 0.12, 0],
  ArrowUp: ['rotate', 0, -0.12],
  ArrowDown: ['rotate', 0, 0.12],
  a: ['pan', -0.06, 0],
  d: ['pan', 0.06, 0],
  w: ['pan', 0, -0.06],
  s: ['pan', 0, 0.06],
  '+': commands['zoom in'],
  '=': commands['zoom in'],
  '-': commands['zoom out'],
  n: ['next'],
  p: ['previous'],
  PageDown: ['next'],
  PageUp: ['previous'],
  r: ['reset'],
  f: ['freeze'],
  u: ['resume'],
}
// Eleven numbered test stops allow ten consecutive advances without wrapping.
export const last = 11
const home = { yaw: 0, pitch: 0, x: 0, y: 0, scale: 1 }
export const initial = { ...home, stage: 1, frozen: false }
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export function apply(state, [action, a, b]) {
  if (action === 'resume') return { ...state, frozen: false }
  if (state.frozen) return state
  switch (action) {
    case 'freeze':
      return { ...state, frozen: true }
    case 'reset':
      return { ...state, ...home }
    case 'previous':
    case 'next': {
      const stage = state.stage + (action === 'next' ? 1 : -1)
      return stage < 1 || stage > last ? state : { ...state, ...home, stage }
    }
    case 'zoom':
      return { ...state, scale: clamp(state.scale * a, 0.35, 3) }
    case 'pan':
      return { ...state, x: clamp(state.x + a, -0.8, 0.8), y: clamp(state.y + b, -0.8, 0.8) }
    case 'rotate':
      return { ...state, yaw: state.yaw + a * 2, pitch: state.pitch + b * 2 }
    default:
      return state
  }
}
