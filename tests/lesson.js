import assert from 'node:assert/strict'
import { local } from './chrome.js'
import { raw, points } from './hands.js'
import { last } from '../web/controls.js'
await local(
  async (p) => {
    const text = (id) => p.textContent('#' + id)
    const press = (key) => p.keyboard.press(key)
    const click = (key) => p.click('[data-key="' + key + '"]')
    assert.equal(Number(await text('total')), last)
    assert.equal(await p.isVisible('#pipette'), false)
    await p.click('#practice')
    assert.equal(await text('digits'), '020')
    await press(']')
    assert.equal(await text('fraction'), '.2')
    for (let i = 0; i < 4; i++) await press(']')
    assert.equal(await text('digits'), '021')
    assert.equal(await text('fraction'), '.0')
    await click('8')
    assert.equal(await text('volumeReadout'), '100.0 µL = 0.1 mL')
    for (const bad of ['19.8', '200.2', '20.1']) {
      await p.fill('#volumeUL', bad)
      await p.locator('#volumeUL').press('Enter')
      assert.match(await text('volumeError'), /Refused/)
      assert.equal(await text('digits'), '100')
    }
    await click('9')
    assert.equal(await text('volumeReadout'), '200.0 µL = 0.2 mL')
    await press(']')
    assert.match(await text('volumeError'), /Refused/)
    await click('7')
    assert.equal(await text('volumeError'), '')
    await press('5')
    assert.equal(await text('pMode'), 'reverse mode')
    await click('6')
    assert.equal(await text('pMode'), 'repeat mode')
    await press('4')
    assert.equal(await text('pMode'), 'forward mode')
    await press('1')
    assert.equal(await text('pDepth'), 'First stop')
    await click('2')
    assert.equal(await text('pDepth'), 'Second stop')
    await press('0')
    assert.equal(await text('pDepth'), 'Rest')
    await press('n')
    assert.equal(await text('number'), '01')
    await p.evaluate(() => {
      window.Worker = class {
        postMessage() {
          let time = performance.now()
          window.frame = (data) => this.onmessage({ data: { ...data, time: (time += 100) } })
        }
        terminate() {}
      }
    })
    await p.click('#camera')
    await p.waitForFunction(() => !!window.frame)
    const send = (right) => p.evaluate((data) => window.frame(data), raw([points('open', 0.3), right]))
    for (const [i, depth] of ['Rest', 'First stop', 'Second stop'].entries()) {
      await send(points('pinch', 0.7).map((pt) => ({ ...pt, y: pt.y + 0.065 * i })))
      assert.equal(await text('pDepth'), depth)
    }
    await send(points('open', 0.7))
    assert.equal(await text('pDepth'), 'Rest')
    await p.click('#camera')
    await p.screenshot({ path: 'test-results/p200.png', fullPage: true })
    await p.click('#practice')
    assert.equal(await p.isVisible('#pipette'), false)
    console.log('PASS P200 panel, backup controls, refusal, unit conversion, gesture and release')
    if (!process.env.BGM_FILE) return
    await p.evaluate(() => {
      const proto = AudioContext.prototype
      const create = proto.createBufferSource,
        gain = proto.createGain
      proto.createBufferSource = function () {
        return (window.track = create.call(this))
      }
      proto.createGain = function () {
        return (window.fader = gain.call(this))
      }
    })
    await p.click('#musicToggle')
    await p.waitForFunction(() => window.track?.loop && window.fader.gain.value > 0.19)
    const stats = await p.evaluate(async () => {
      const { buffer, loopStart, loopEnd } = window.track
      const rate = buffer.sampleRate
      const offline = new OfflineAudioContext(2, rate, rate)
      const src = offline.createBufferSource()
      Object.assign(src, { buffer, loopStart, loopEnd, loop: true })
      src.connect(offline.destination)
      src.start(0, loopEnd - 0.5)
      const output = await offline.startRendering()
      const data = output.getChannelData(0)
      const mid = rate / 2
      const rms = (chunk) => Math.sqrt(chunk.reduce((s, x) => s + x * x, 0) / chunk.length)
      return {
        seconds: buffer.duration,
        loopStart,
        loopEnd,
        join: Math.abs(data[mid] - data[mid - 1]),
        before: rms(data.slice(0, mid)),
        after: rms(data.slice(mid)),
      }
    })
    console.log('Local audio and rendered loop boundary', stats)
    assert.ok(stats.before > 0 && stats.after > 0 && stats.join < 0.02)
    await p.click('#practice')
    await p.waitForFunction(() => Math.abs(window.fader.gain.value - 0.05) < 0.001)
    await p.click('#practice')
    await p.waitForFunction(() => window.fader.gain.value > 0.19)
    await press('o')
    await p.waitForFunction(
      () => window.track.context.state === 'suspended' && window.fader.gain.value === 0,
    )
    await press('i')
    await p.waitForFunction(
      () => window.track.context.state === 'running' && window.fader.gain.value > 0.19,
    )
    await press('m')
    console.log('PASS local music fade, duck, restore and pause/resume')
  },
  ['--mute-audio'],
)
