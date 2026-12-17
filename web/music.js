// Trim digital silence and blend the tail into the first second in memory.
// The native audio clock loops directly to the sample after that overlap.
export function prepareLoop(buffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
  let first = 0,
    end = buffer.length
  const silent = (i) => channels.every((c) => Math.abs(c[i]) < 0.0005)
  while (first < end && silent(first)) first++
  if (first === end) return { start: 0, end: buffer.duration }
  while (end > first && silent(end - 1)) end--
  const overlap = Math.min(buffer.sampleRate, Math.floor((end - first) / 4))
  if (overlap < 2) return { start: 0, end: buffer.duration }
  for (let i = 0; i < overlap; i++) {
    const t = i / (overlap - 1)
    const mix = t * t * (3 - 2 * t)
    for (const data of channels) {
      const tail = end - overlap + i
      data[tail] = data[tail] * (1 - mix) + data[first + i] * mix
    }
  }
  return { start: (first + overlap) / buffer.sampleRate, end: end / buffer.sampleRate }
}

export class Music {
  on = false
  ducked = false
  volume = 20
  constructor() {
    this.button = document.querySelector('#musicToggle')
    this.level = document.querySelector('#musicVolume')
    this.status = document.querySelector('#musicStatus')
    const chooser = document.querySelector('#musicFile')
    chooser.onchange = () => {
      if (!chooser.files.length) return
      this.file = chooser.files[0]
      this.stop()
      this.draw()
    }
    this.level.oninput = () => this.adjust(+this.level.value - this.volume)
    // Voice-triggered playback still needs a browser user activation.
    document.querySelector('#voice').addEventListener('click', () => this.activate())
    addEventListener('pagehide', () => this.stop())
    this.draw()
  }
  activate() {
    this.ctx ??= new AudioContext({ sampleRate: 44100 })
    return this.ctx.resume()
  }
  stop() {
    clearTimeout(this.pauseTimer)
    this.on = false
    this.source?.stop()
    this.ctx?.close()
    this.loading = this.source = this.ctx = this.gain = null
  }
  draw() {
    this.button.textContent = this.on ? 'Music off · M' : 'Music on · M'
    this.button.setAttribute('aria-pressed', String(this.on))
    this.level.value = this.volume
    document.querySelector('#musicPercent').textContent = this.volume + '%'
    this.status.textContent = !this.on
      ? 'Off'
      : !this.source
        ? 'Loading local audio…'
        : this.ducked
          ? 'Playing · lowered'
          : 'Playing'
  }
  ramp(seconds) {
    if (!this.gain) return
    const gain = this.gain.gain,
      now = this.ctx.currentTime
    const target = this.on ? (this.volume / 100) * (this.ducked ? 0.25 : 1) : 0
    gain.cancelAndHoldAtTime(now)
    gain.linearRampToValueAtTime(target, now + seconds)
  }
  adjust(delta) {
    this.volume = Math.min(100, Math.max(0, this.volume + delta))
    this.ramp(0.08)
    this.draw()
  }
  scene(ducked) {
    if (this.ducked === ducked) return
    this.ducked = ducked
    this.ramp(ducked ? 0.35 : 0.9)
    this.draw()
  }
  async load(ctx) {
    let bytes
    if (this.file) bytes = await this.file.arrayBuffer()
    else {
      const response = await fetch('/api/music', { headers: { 'X-Presenter': 'music' } })
      if (response.status !== 200) throw Error('Choose a local audio file')
      bytes = await response.arrayBuffer()
    }
    if (ctx !== this.ctx) return
    const buffer = await ctx.decodeAudioData(bytes)
    if (ctx !== this.ctx) return
    const loop = prepareLoop(buffer)
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    const source = (this.source = ctx.createBufferSource())
    source.buffer = buffer
    source.loop = true
    source.loopStart = loop.start
    source.loopEnd = loop.end
    source.connect(this.gain).connect(ctx.destination)
    source.start()
  }
  async set(on = !this.on) {
    if (on === this.on) return
    this.on = on
    clearTimeout(this.pauseTimer)
    this.draw()
    if (!on) {
      this.ramp(0.55)
      this.pauseTimer = setTimeout(() => {
        if (!this.on) this.ctx?.suspend()
      }, 600)
      return
    }
    const active = this.activate()
    const ctx = this.ctx
    try {
      await active
      if (ctx !== this.ctx || !this.on) return
      this.loading ??= this.load(ctx)
      await this.loading
      if (ctx !== this.ctx || !this.on) return
      this.ramp(0.8)
      this.draw()
    } catch {
      if (ctx !== this.ctx) return
      this.stop()
      this.draw()
      this.status.textContent = 'Music off · choose a local audio file'
    }
  }
}
