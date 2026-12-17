import { current, label } from './journey.js'

const el = (id) => document.getElementById(id)
const channel = new BroadcastChannel('stage-' + location.hash.slice(1))
const send = (data) => channel.postMessage(data)
let stage, link, shown
function overlay() {
  const stop = current(stage)
  const invite = stage === 1 || stop.question ? link : null
  const tag = stage + ':' + invite
  if (shown === tag) return
  shown = tag
  el('answer').hidden = !stop.question && !invite
  el('join').hidden = !invite
  el('choices').replaceChildren(
    ...(stop.options ?? []).map((option, i) => {
      const row = document.createElement('div')
      row.textContent = label(option, i)
      return row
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
    window.presentation.applyState(data.state)
    if (window.presentation.state().transitioning) {
      el('answer').hidden = true
      shown = null
    } else if (change) arrived()
    else overlay()
  }
  send({ ready: true })
} catch (error) {
  send({ failed: true })
  console.error(error)
}
