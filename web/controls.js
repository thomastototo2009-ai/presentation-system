import { stops, usesPipette } from './journey.js'
import { p200, changePipette } from './pipette.js'
export const commands = {
  'forward mode': ['mode', 'forward'],
  'reverse mode': ['mode', 'reverse'],
  'repeat mode': ['mode', 'repeat'],
  'music on': ['music', true],
  'music off': ['music', false],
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
  0: ['plunger', 0],
  1: ['plunger', 1],
  2: ['plunger', 2],
  4: commands['forward mode'],
  5: commands['reverse mode'],
  6: commands['repeat mode'],
  7: ['volume', 20],
  8: ['volume', 100],
  9: ['volume', 200],
  '[': ['adjust', -1],
  ']': ['adjust', 1],
  i: commands['music on'],
  o: commands['music off'],
  m: ['music'],
  ',': ['gain', -5],
  '.': ['gain', 5],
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
export const last = stops.length
const home = { yaw: 0, pitch: 0, x: 0, y: 0, scale: 1 }
export const initial = { ...home, stage: 1, frozen: false, pipette: p200 }
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
export function apply(state, [action, a, b], lesson = stops) {
  if (action === 'resume') return { ...state, frozen: false }
  if (state.frozen) return state
  switch (action) {
    case 'mode':
    case 'plunger':
    case 'volume':
    case 'adjust': {
      const stop = lesson[state.stage - 1]
      if (!state.rehearsal && !usesPipette(stop)) return state
      const pipette = changePipette(state.pipette, [action, a])
      return pipette === state.pipette ? state : { ...state, pipette }
    }
    case 'freeze':
      return { ...state, frozen: true, pipette: { ...state.pipette, plunger: 0 } }
    case 'reset':
      return { ...state, ...home }
    case 'previous':
    case 'next': {
      const stage = state.stage + (action === 'next' ? 1 : -1)
      if (state.rehearsal || stage < 1 || stage > lesson.length) return state
      let pipette = { ...state.pipette, plunger: 0 }
      const stop = lesson[stage - 1]
      if (usesPipette(stop) && stop.pipetteMode)
        pipette = changePipette(pipette, ['mode', stop.pipetteMode])
      return { ...state, ...home, stage, pipette }
    }
    case 'zoom':
      return { ...state, scale: clamp(state.scale * a, 0.45, 3) }
    case 'pan':
      return { ...state, x: clamp(state.x + a, -0.8, 0.8), y: clamp(state.y + b, -0.8, 0.8) }
    case 'rotate':
      return { ...state, yaw: state.yaw + a * 2, pitch: state.pitch + b * 2 }
    default:
      return state
  }
}
