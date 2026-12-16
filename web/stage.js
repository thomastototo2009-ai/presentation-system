import { view } from './view.js'
const render = view(document.querySelector('canvas'))
const channel = new BroadcastChannel('stage-' + location.hash.slice(1))
channel.onmessage = ({ data }) => {
  if (data.state) render(data.state)
  if (data.ping) channel.postMessage({ alive: true })
}
channel.postMessage({ ready: true })
function fullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen()
}
document.addEventListener('dblclick', fullscreen)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') fullscreen()
  else if (!e.metaKey && !e.ctrlKey && !e.altKey) channel.postMessage({ key: e.key, repeat: e.repeat })
})
