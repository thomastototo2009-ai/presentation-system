import { Plunger } from './pipette.js'
import { pipettePanel } from './panel.js'
import { current, projection, usesPipette } from './journey.js'
import { Music } from './music.js'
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
const music = new Music()
const plunger = new Plunger()
const panel = pipettePanel(dispatch)
const enabled = () => state.rehearsal || usesPipette(current(state.stage))
let saved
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
  link = null,
  roomOpen = false,
  result = null
function publish() {
  if (!state.rehearsal)
    channel.postMessage({
      state: projection(state),
      link,
      roomOpen,
      result:
        !flight && current(state.stage).reveal && current(state.stage).qid === result?.code
          ? result
          : null,
    })
}
const moveRoom = answering((url, open, final) => {
  if (link === url && roomOpen === open && JSON.stringify(result) === JSON.stringify(final)) return
  result = final
  roomOpen = open
  link = url
  publish()
})
el('total').textContent = last
function render() {
  const stop = current(state.stage)
  music.scene(!!state.rehearsal || stop.musicDuck)
  panel.draw(enabled(), state.pipette, !!flight || state.frozen)
  el('practice').hidden = !!alive || usesPipette(stop)
  el('practice').textContent = state.rehearsal ? 'End P200 rehearsal' : 'Rehearse P200 controls'
  el('launch').disabled = !!state.rehearsal
  for (const control of document.querySelectorAll('[data-key="n"],[data-key="p"]'))
    control.disabled = !!state.rehearsal
  el('audiencePoll').hidden = !!state.rehearsal
  el('number').textContent = String(state.stage).padStart(2, '0')
  el('current').textContent = stop.question ?? stop.name
  el('part').textContent = state.rehearsal ? 'Rehearsal' : 'Part ' + stop.part
  el('nextStop').textContent = current(state.stage + 1)
    ? 'Next  ·  ' + current(state.stage + 1).name
    : 'End of journey'
  el('flight').textContent = flight
    ? 'In flight'
    : stop.question
      ? 'Question · view held'
      : stop.reveal
        ? 'Answer · view held'
        : ''
  const next = current(state.stage + 1)
  if (next && next.part !== stop.part) {
    el('nextStop').textContent = 'Break · Next starts Part ' + next.part + ' · ' + next.name
  }
  if (state.rehearsal) {
    el('current').textContent = 'P200 · Presenter rehearsal'
    el('nextStop').textContent = 'Lesson paused · controls only'
    el('flight').textContent = ''
  }
  el('transform').textContent =
    'Zoom ' +
    Math.round(state.scale * 100) +
    '%   /   Rotation ' +
    [state.yaw, state.pitch].map((v) => Math.round((v * 180) / Math.PI) + '°').join('  ') +
    '   /   Pan ' +
    [state.x, state.y].map((v) => Math.round(v * 100) + '%').join('  ')
}
render()
function practice() {
  if (saved) {
    state = saved
    saved = undefined
  } else {
    if (alive || flight) return
    saved = state
    state = { ...initial, rehearsal: true }
  }
  pointer = null
  gestures.cancel()
  gestures.locked = false
  plunger.clear()
  el('mode').textContent = state.frozen ? 'Frozen' : 'Live'
  el('mode').classList.toggle('frozen', state.frozen)
  render()
  publish()
}
el('practice').onclick = practice
function dispatch(source, action) {
  if (action[0] === 'music') return music.set(action[1])
  if (action[0] === 'gain') return music.adjust(action[1])
  if (['plunger', 'mode', 'volume', 'adjust'].includes(action[0])) {
    if (!enabled() || flight || state.frozen || !panel.validate(state.pipette, action)) return
    if (action[0] === 'mode' || (action[0] === 'plunger' && source !== 'Gesture')) plunger.clear()
  }
  const direction = action[0] === 'next' ? 1 : action[0] === 'previous' ? -1 : 0
  if (direction && direction === flight) return
  if (
    ((!state.rehearsal && current(state.stage).poll) || flight) &&
    ['rotate', 'pan', 'zoom', 'reset'].includes(action[0])
  )
    return
  const next = apply(state, action)
  if (next === state) return
  if (['next', 'previous', 'reset', 'freeze', 'resume'].includes(action[0])) {
    gestures.cancel()
    if (action[0] !== 'reset') plunger.clear()
    el('gesture').textContent = next.frozen ? 'Paused' : gestures.status
    pointer = null
  }
  if (['next', 'previous'].includes(action[0]) && document.querySelector('video').srcObject)
    gestures.locked = true
  state = next
  if (direction && alive) flight = direction
  // Close voting on departure. Never release a key while the audience is still in flight.
  if (direction) moveRoom(flight ? null : current(state.stage).poll)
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
  if (!repeat || ['pan', 'rotate', 'zoom', 'gain', 'adjust'].includes(action[0]))
    dispatch(source, action)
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
  if ((data.alive || data.ready) && state.rehearsal) practice()
  if (data.ready) publish()
  if (data.render) {
    const { fps, width, height } = data.render
    el('cadence').textContent = fps.toFixed(1) + ' fps · ' + width + ' × ' + height
    rendering.push({ ms: Math.round(performance.now()), stage: state.stage, ...data.render })
  }
  if (data.arrived === state.stage) moveRoom(current(state.stage).poll)
  if (data.arrived === state.stage || data.failed) {
    flight = 0
    render()
  }
  if (data.failed) el('link').textContent = 'Stage failed · reopen'
  if (data.alive || data.ready) {
    alive = performance.now()
    el('practice').hidden = true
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
    const canPress = enabled() && !state.frozen && !flight && !gestures.locked
    const depth = plunger.step(canPress ? input : { kind: 'lost' }, time)
    if (depth) dispatch('Gesture', depth)
    const action = !state.frozen && gestures.step(input, time)
    if (canPress && input.kind === 'plunger') gestures.status = 'P200 · ' + el('pDepth').textContent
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
