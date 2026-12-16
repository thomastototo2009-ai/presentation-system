import { view } from './view.js'
import { initial, apply, keys } from './controls.js'
import { Gestures } from './gestures.js'
import { indicators } from './diagnostics.js'
import { camera } from './camera.js'
import { voice } from './voice.js'

const el = (id) => document.getElementById(id)
const canvas = document.querySelector('canvas')
const render = view(canvas)
const id = crypto.randomUUID()
const channel = new BroadcastChannel('stage-' + id)
const gestures = new Gestures()
const events = []
const voiceDetections = []
const frames = []
let lastSample = -Infinity
const distances = []
let lastDistance = -Infinity
let state = initial,
  pointer,
  alive = 0
function dispatch(source, action) {
  const next = apply(state, action)
  if (next === state) return
  if (['next', 'previous', 'reset', 'freeze', 'resume'].includes(action[0])) {
    gestures.cancel()
    el('gesture').textContent = next.frozen ? 'Paused' : gestures.status
    pointer = null
  }
  if (['next', 'previous'].includes(action[0]) && document.querySelector('video').srcObject)
    gestures.locked = true
  state = next
  render(state)
  channel.postMessage({ state })
  const name = action[0] === 'zoom' ? (action[1] > 1 ? 'zoom in' : 'zoom out') : action[0]
  events.push({ ms: Math.round(performance.now()), source, name, stage: state.stage })
  el('counts').textContent = events.length + ' events'
  el('action').textContent = source + ' · ' + name
  el('mode').textContent = state.frozen ? 'Frozen' : 'Live'
  el('mode').classList.toggle('frozen', state.frozen)
}
function key(k, repeat = false, source = 'Keyboard') {
  const action = Object.hasOwn(keys, k) ? keys[k] : keys[k.toLowerCase()]
  if (!Array.isArray(action)) return
  if (!repeat || ['pan', 'rotate', 'zoom'].includes(action[0])) dispatch(source, action)
  return true
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('textarea,input,select')) return
  if (key(e.key, e.repeat)) e.preventDefault()
})
for (const button of document.querySelectorAll('[data-key]'))
  button.onclick = () => key(button.dataset.key, false, 'Mouse')
canvas.onpointerdown = (e) => {
  if ((e.button !== 0 && e.button !== 2) || state.frozen) return
  canvas.setPointerCapture(e.pointerId)
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    mode: e.shiftKey || e.button === 2 ? 'pan' : 'rotate',
  }
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onlostpointercapture = () => {
  pointer = null
}
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId || !e.buttons) return
  dispatch('Mouse', [
    pointer.mode,
    (2 * (e.clientX - pointer.x)) / canvas.clientWidth,
    (2 * (e.clientY - pointer.y)) / canvas.clientHeight,
  ])
  pointer.x = e.clientX
  pointer.y = e.clientY
}
canvas.onwheel = (e) => {
  e.preventDefault()
  dispatch('Mouse', ['zoom', Math.exp(Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.002)))])
}
el('launch').onclick = () => {
  const win = window.open('stage.html#' + id, id, 'popup,width=960,height=600')
  el('link').textContent = win ? 'Connecting…' : 'Allow pop-ups'
}
channel.onmessage = ({ data }) => {
  if (data.ready) channel.postMessage({ state })
  if (data.alive || data.ready) {
    alive = performance.now()
    el('link').textContent = 'Stage connected'
  }
  if (data.key) key(data.key, data.repeat)
}
setInterval(() => {
  channel.postMessage({ ping: true })
  if (alive && performance.now() - alive > 3500) el('link').textContent = 'Stage disconnected'
}, 1000)
const stopCamera = camera({
  video: document.querySelector('video'),
  picker: el('picker'),
  swap: el('swap'),
  button: el('camera'),
  status: el('tracking'),
  frame(input, time) {
    if (time - lastSample >= 500) {
      frames.push({ ms: Math.round(time), pose: input.kind, tracking: el('tracking').textContent })
      lastSample = time
    }
    const action = !state.frozen && gestures.step(input, time)
    if (action) dispatch('Gesture', action)
    indicators(input, gestures, time, state.frozen)
    // Capture failed attempts too. Never retain images or raw landmark coordinates.
    if (time - lastDistance >= 100) {
      distances.push({
        ms: Math.round(time),
        pose: input.kind,
        status: el('gesture').textContent,
        handCount: input.handCount ?? 0,
        wristDistance: input.wristDistance ?? null,
        prayerHoldMs: gestures.kind === 'together' ? Math.round(time - gestures.since) : 0,
        armedRemainingMs:
          gestures.armedUntil === undefined ? null : Math.max(0, Math.round(gestures.armedUntil - time)),
        hands: input.detected ?? [],
        swap: el('swap').checked,
        triangle: input.triangle ?? null,
      })
      lastDistance = time
      if (distances.length > 1200) distances.shift()
    }
  },
})
const stopVoice = voice(el('voice'), el('speech'), (action) => {
  voiceDetections.push({ ms: Math.round(performance.now()), action, frozen: state.frozen })
  dispatch('Voice', action)
})
window.addEventListener('pagehide', () => {
  stopCamera()
  stopVoice()
})
el('export').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { elapsedMs: Math.round(performance.now()), events, voiceDetections, frames, distances },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  )
  a.download = 'controls-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
