import { label } from './journey.js'
import { record } from '../questions/records.js'

const el = (id) => document.getElementById(id)
const channel = new BroadcastChannel('stage-' + location.hash.slice(1))
const send = (data) => channel.postMessage(data)
let stage, link, shown, poll
function overlay() {
  const invite = stage === 1 || (poll && !poll.reveal) ? link : null
  const tag = JSON.stringify([stage, poll, invite])
  if (shown === tag) return
  shown = tag
  const q = poll && record(poll.id)
  const revealing = !!poll?.reveal
  el('answer').hidden = !q && !invite
  el('card').hidden = !q
  document.body.classList.toggle('asking', !!q && !revealing)
  document.body.classList.toggle('revealing', revealing)
  el('join').hidden = !invite
  el('questionCode').textContent = q?.code ?? ''
  el('stem').textContent = q && !revealing ? q.stem_en : ''
  el('context').textContent = q && !revealing ? (q.context_en ?? '') : ''
  el('explanation').textContent = revealing ? q.reveal_en : ''
  el('choices').replaceChildren(
    ...(q?.options_en ?? []).flatMap((option, i) => {
      if (revealing && i !== q.correct_index) return []
      const row = document.createElement('div')
      row.textContent = label(option, i)
      row.classList.toggle('correct', revealing)
      return [row]
    }),
  )
  if (invite) {
    const qr = qrcode(0, 'M')
    qr.addData(link)
    qr.make()
    const canvas = el('qr')
    canvas.width = canvas.height = (qr.getModuleCount() + 8) * 6
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#000'
    for (let y = 0; y < qr.getModuleCount(); y++)
      for (let x = 0; x < qr.getModuleCount(); x++)
        if (qr.isDark(y, x)) ctx.fillRect((x + 4) * 6, (y + 4) * 6, 6, 6)
    el('code').textContent = 'Scan to join · ' + new URL(link).hash.slice(1)
  }
}
function arrived() {
  overlay()
  send({ arrived: stage })
}
addEventListener('presentation:stop', arrived)
function fullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen()
}
document.addEventListener('dblclick', fullscreen)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') fullscreen()
  else if (!e.metaKey && !e.ctrlKey && !e.altKey) send({ key: e.key, repeat: e.repeat })
})
// Only the presenter interprets input, including keys forwarded from this window.
window.opener = null
const url = new URL(location.href)
url.searchParams.set('input', 'none')
history.replaceState(null, '', url)
try {
  await import('/visual/src/main.js')
  // Send timing to the private window. Keep the scene's diagnostic HUD off.
  let since,
    count = 0
  function sample(now) {
    since ??= now
    const elapsed = now - since
    if (elapsed >= 1000) {
      send({
        render: { ...window.presentation.renderInfo(), fps: Math.round((count * 10000) / elapsed) / 10 },
      })
      since = now
      count = 0
    }
    count++
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
  channel.onmessage = ({ data }) => {
    if (data.ping) send({ alive: true })
    if (!data.state) return
    const change = stage !== data.state.stage
    stage = data.state.stage
    link = data.link
    poll = data.poll
    window.presentation.applyState(data.state)
    if (window.presentation.state().transitioning) {
      // Show the answer as soon as Next starts the existing fly-to.
      if (poll?.reveal) overlay()
      else {
        el('answer').hidden = true
        shown = null
        document.body.classList.remove('asking', 'revealing')
      }
    } else if (change) arrived()
    else overlay()
  }
  send({ ready: true })
} catch (error) {
  send({ failed: true })
  console.error(error)
}
