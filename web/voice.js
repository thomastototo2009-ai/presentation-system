import { grammar, speech } from './controls.js'

export function recognize(model, rate, onResult, fail) {
  const recognizer = new model.KaldiRecognizer(rate, grammar)
  recognizer.setWords(true)
  recognizer.on('result', ({ result }) => onResult(speech(result), result))
  recognizer.on('error', (e) => fail(Error(e.error)))
  return recognizer
}

export function voice(button, status, execute) {
  let active
  function stop(reason = 'Voice off') {
    const old = active
    active = null
    clearTimeout(old?.timeout)
    old?.stream?.getTracks().forEach((t) => t.stop())
    old?.context?.close()
    old?.model?.terminate()
    button.textContent = 'Start voice'
    status.textContent = reason
  }
  async function start() {
    const run = (active = {})
    button.textContent = 'Stop voice'
    status.textContent = 'Loading local English model…'
    const fail = (e) => {
      if (active === run) stop('Voice · ' + (e?.message || 'Model failed'))
    }
    try {
      const ctx = (run.context = new AudioContext({ sampleRate: 16000 }))
      await ctx.resume()
      if (active !== run) return
      const model = (run.model = new Vosk.Model(location.origin + '/models/en-us-0.15.tar.gz', -1))
      model.on('error', (e) => fail(Error(e.error)))
      run.timeout = setTimeout(() => fail(Error('Model timeout')), 45000)
      await new Promise((resolve, reject) =>
        model.on('load', (m) => (m.result ? resolve() : reject(Error('Model failed')))),
      )
      clearTimeout(run.timeout)
      if (active !== run) return
      await ctx.audioWorklet.addModule('audio.js')
      if (active !== run) return
      status.textContent = 'Waiting for microphone…'
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      if (active !== run) return stream.getTracks().forEach((t) => t.stop())
      run.stream = stream
      stream.getAudioTracks()[0].onended = () => fail(Error('Microphone disconnected'))
      const rec = recognize(
        model,
        ctx.sampleRate,
        (action, result) => {
          if (active !== run || !result.text) return
          status.textContent = action ? 'Heard · ' + result.text : 'Listening · ignored utterance'
          if (action) execute(action)
        },
        fail,
      )
      const worklet = new AudioWorkletNode(ctx, 'samples')
      worklet.onprocessorerror = () => fail(Error('Audio interrupted'))
      worklet.port.onmessage = ({ data }) => {
        if (active === run) rec.acceptWaveformFloat(data, ctx.sampleRate)
      }
      ctx.createMediaStreamSource(stream).connect(worklet).connect(ctx.destination)
      status.textContent = 'Listening · Friday + command'
    } catch (e) {
      fail(e)
    }
  }
  button.onclick = () => (active ? stop() : start())
  return stop
}
