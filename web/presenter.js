import { record, records } from '../questions/records.js'
import { current, projection, pollAt } from './journey.js'
import { answering } from './room.js'
import { initial, apply, keys, last } from './controls.js'
import { Gestures } from './gestures.js'
import { indicators } from './diagnostics.js'
import { camera } from './camera.js'
import { voice } from './voice.js'

const el = (id) => document.getElementById(id)
const pad = el('pad')
const id = crypto.randomUUID()
const channel = new BroadcastChannel('stage-' + id)
const gestures = new Gestures()
const events = []
const voiceDetections = []
const frames = []
const rendering = []
let lastSample = -Infinity
const distances = []
let lastDistance = -Infinity
let state = initial,
  pointer,
  alive = 0
let flight = 0,
  link = null
let poll = null
function publish() {
  channel.postMessage({ state: projection(state), link, poll })
}
const moveRoom = answering((url) => {
  if (link === url) return
  link = url
  publish()
})
el('total').textContent = last
const selector = el('questionSelect')
for (const q of records) selector.add(new Option(q.code + ' · ' + q.stem_en, q.id))
selector.onchange = () => {
  if (!current(state.stage).code || flight || state.frozen) return
  poll = { id: record(selector.value).id, reveal: false }
  moveRoom(poll)
  selector.blur()
  render()
  publish()
}
function render() {
  const stop = current(state.stage)
  const asking = !!stop.code
  el('questionPicker').hidden = !asking
  selector.disabled = !!flight || state.frozen
  if (asking) selector.value = poll.id
  el('number').textContent = String(state.stage).padStart(2, '0')
  el('current').textContent = asking ? record(poll.id).stem_en : stop.name
  el('nextStop').textContent = current(state.stage + 1)
    ? 'Next  ·  ' + (asking ? 'Reveal and continue to ' : '') + current(state.stage + 1).name
    : 'End of journey'
  el('flight').textContent = flight ? 'In flight' : asking ? 'Question · view held' : ''
  el('transform').textContent =
    'Zoom ' +
    Math.round(state.scale * 100) +
    '%   /   Rotation ' +
    [state.yaw, state.pitch].map((v) => Math.round((v * 180) / Math.PI) + '°').join('  ') +
    '   /   Pan ' +
    [state.x, state.y].map((v) => Math.round(v * 100) + '%').join('  ')
}
render()
function dispatch(source, action) {
  const direction = action[0] === 'next' ? 1 : action[0] === 'previous' ? -1 : 0
  if (direction && direction === flight) return
  if ((current(state.stage).code || flight) && ['rotate', 'pan', 'zoom', 'reset'].includes(action[0]))
    return
  const next = apply(state, action)
  if (next === state) return
  if (['next', 'previous', 'reset', 'freeze', 'resume'].includes(action[0])) {
    gestures.cancel()
    el('gesture').textContent = next.frozen ? 'Paused' : gestures.status
    pointer = null
  }
  if (['next', 'previous'].includes(action[0]) && document.querySelector('video').srcObject)
    gestures.locked = true
  if (direction) poll = pollAt(next.stage, state.stage, poll)
  state = next
  if (direction && alive) flight = direction
  if (direction) moveRoom(poll)
  render()
  publish()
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
  if (e.repeat && e.target.matches('button') && ['Enter', ' '].includes(e.key)) return e.preventDefault()
  if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('textarea,input,select')) return
  if (key(e.key, e.repeat)) e.preventDefault()
})
for (const button of document.querySelectorAll('[data-key]'))
  button.onclick = () => key(button.dataset.key, false, 'Mouse')
pad.onpointerdown = (e) => {
  if ((e.button !== 0 && e.button !== 2) || state.frozen) return
  pad.setPointerCapture(e.pointerId)
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    mode: e.shiftKey || e.button === 2 ? 'pan' : 'rotate',
  }
}
pad.oncontextmenu = (e) => e.preventDefault()
pad.onlostpointercapture = () => {
  pointer = null
}
pad.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId || !e.buttons) return
  dispatch('Mouse', [
    pointer.mode,
    (2 * (e.clientX - pointer.x)) / pad.clientWidth,
    (2 * (e.clientY - pointer.y)) / pad.clientHeight,
  ])
  pointer.x = e.clientX
  pointer.y = e.clientY
}
pad.onwheel = (e) => {
  e.preventDefault()
  dispatch('Mouse', ['zoom', Math.exp(Math.max(-0.2, Math.min(0.2, -e.deltaY * 0.002)))])
}
el('launch').onclick = () => {
  const win = window.open(
    'stage.html?input=none&stop=' + (state.stage - 1) + '#' + id,
    id,
    'popup,width=960,height=600',
  )
  el('link').textContent = win ? 'Connecting…' : 'Allow pop-ups'
}
channel.onmessage = ({ data }) => {
  if (data.ready) publish()
  if (data.render) {
    const { fps, width, height } = data.render
    el('cadence').textContent = fps.toFixed(1) + ' fps · ' + width + ' × ' + height
    rendering.push({ ms: Math.round(performance.now()), stage: state.stage, ...data.render })
  }
  if (data.arrived === state.stage || data.failed) {
    flight = 0
    render()
  }
  if (data.failed) el('link').textContent = 'Stage failed · reopen'
  if (data.alive || data.ready) {
    alive = performance.now()
    el('link').textContent = 'Stage connected'
  }
  if (data.key) key(data.key, data.repeat)
}
setInterval(() => {
  channel.postMessage({ ping: true })
  if (alive && performance.now() - alive > 3500) {
    el('link').textContent = 'Stage disconnected'
    el('cadence').textContent = ''
    alive = flight = 0
    render()
  }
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
        pointHoldMs:
          !gestures.locked && ['down', 'up'].includes(gestures.kind)
            ? Math.floor(time - gestures.since)
            : 0,
        locked: gestures.locked,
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
          {
            elapsedMs: Math.round(performance.now()),
            events,
            voiceDetections,
            frames,
            rendering,
            distances,
          },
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
