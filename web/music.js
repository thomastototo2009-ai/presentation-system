// A File object stays in this presenter tab. No file path, bytes or URL enter room state.
const file = document.querySelector('#musicFile')
const player = document.querySelector('#music')
const status = document.querySelector('#musicStatus')
let source
player.volume = 0.2
file.onchange = () => {
  const track = file.files[0]
  if (!track) return
  player.pause()
  if (source) URL.revokeObjectURL(source)
  source = URL.createObjectURL(track)
  player.src = source
  player.hidden = false
  status.textContent = ''
}
player.onerror = () => {
  status.textContent = 'Cannot play this file. Choose another local audio track.'
}
