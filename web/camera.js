import { hand, pose } from './gestures.js'
export function camera({ video, picker, button, status, swap, frame }) {
  let active
  async function devices() {
    const list = await navigator.mediaDevices.enumerateDevices()
    const selected = video.srcObject?.getVideoTracks()[0]?.getSettings().deviceId || picker.value
    picker.replaceChildren(new Option('Default camera', ''))
    for (const cam of list.filter((x) => x.kind === 'videoinput' && x.deviceId))
      picker.add(new Option(cam.label || 'Camera ' + picker.length, cam.deviceId))
    picker.value = selected
  }
  const lost = () => frame({ kind: 'lost' }, performance.now())
  function stop(reason = 'Camera off') {
    const old = active
    active = null
    clearInterval(old?.timer)
    old?.worker?.terminate()
    old?.stream?.getTracks().forEach((t) => t.stop())
    video.srcObject = null
    button.textContent = 'Start camera'
    status.textContent = reason
    lost()
  }
  async function start() {
    stop('Starting tracker…')
    const run = (active = {})
    button.textContent = 'Stop camera'
    const fail = (e) => {
      if (active === run) stop('Camera · ' + e.message)
    }
    try {
      const deviceId = picker.value
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          ...(deviceId && { deviceId: { exact: deviceId } }),
        },
      })
      if (active !== run) return stream.getTracks().forEach((t) => t.stop())
      run.stream = stream
      const track = stream.getVideoTracks()[0]
      track.onended = () => fail(Error('Disconnected'))
      video.srcObject = stream
      await video.play()
      if (active !== run) return
      devices().catch(() => {})
      const worker = (run.worker = new Worker('tracker.js'))
      let pending = false,
        last = performance.now(),
        count = 0,
        tick = last,
        fps = 0
      function capture() {
        if (active !== run) return
        video.requestVideoFrameCallback(capture)
        if (pending || track.muted) return
        pending = true
        const time = performance.now()
        createImageBitmap(video)
          .then((bitmap) => {
            if (active === run) worker.postMessage({ frame: bitmap, time }, [bitmap])
            else bitmap.close()
          })
          .catch(fail)
      }
      run.timer = setInterval(() => {
        if (performance.now() - last > 400) {
          lost()
          status.textContent = 'Waiting for frames'
        }
      }, 200)
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        if (active !== run) return
        if (data.error) return fail(Error(data.error))
        if (data.ready) return capture()
        pending = false
        last = performance.now()
        if (last - data.time > 220 || track.muted) {
          status.textContent = 'Stale frame'
          return lost()
        }
        const hands = {},
          labels = []
        data.labels.forEach(({ categoryName, score }, i) => {
          const side = swap.checked ? (categoryName === 'Left' ? 'Right' : 'Left') : categoryName
          labels.push(side)
          if (score >= 0.65) hands[side] = hand(data.landmarks[i], data.aspect)
        })
        const input = pose(hands)
        count++
        if (last - tick >= 1000) {
          fps = Math.round((1000 * count) / (last - tick))
          tick = last
          count = 0
        }
        status.textContent =
          (labels.join(' + ') || 'No hands') +
          ' · ' +
          input.kind +
          ' · ' +
          fps +
          ' fps · ' +
          Math.round(last - data.time) +
          ' ms'
        frame(input, data.time)
      }
      worker.postMessage({})
    } catch (e) {
      fail(e)
    }
  }
  button.onclick = () => (active ? stop() : start())
  picker.onchange = () => {
    if (active) start()
  }
  swap.onchange = lost
  navigator.mediaDevices?.addEventListener('devicechange', () => devices().catch(() => {}))
  devices().catch(() => {
    status.textContent = 'Camera list unavailable'
  })
  return stop
}
