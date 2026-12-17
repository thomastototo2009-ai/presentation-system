// Local synthetic audio only. No mic input, stored recordings or network TTS.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { commands } from '../web/controls.js'
import { local } from './chrome.js'

mkdirSync('test-results', { recursive: true })
function say(text, voice = 'Samantha', rate = 175) {
  const file = 'test-results/sample.aiff'
  execFileSync('say', ['-v', voice, '-r', String(rate), '-o', file, text])
  return execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-i',
    file,
    '-ar',
    '16000',
    '-ac',
    '1',
    '-f',
    's16le',
    '-',
  ])
}
const lesson = [
  ['先睇下個畫面，淨係講英文都唔會轉模式。', 'forward mode, reverse mode, repeat mode'],
  ['試下邊講邊播背景音樂。', 'music on, music off'],
  ['大家諗下，當我哋吸一啖氣，氧氣點樣去到身體每個細胞？', 'next stage'],
  ['我哋而家睇紅血球，如果你想睇清楚入面嘅結構，可以用', 'zoom in'],
  ['再退後少少，睇返成條血管同埋紅血球嘅大小。', 'zoom out'],
  ['大家記唔記得，上一個階段我哋見到啲咩？英文就係', 'previous stage'],
  ['血紅蛋白係一種蛋白質，氨基酸嘅排列次序係由乜嘢決定？', 'DNA'],
  ['而家先停一停，等隔離同學解釋一次。', 'freeze and resume'],
  ['如果我想睇返最初嗰個角度，個畫面會點變？', 'reset view'],
  ['由細胞核開始，講返啲遺傳資料點樣傳落去。', 'DNA, next stage and zoom in'],
]
await local(async (page) => {
  await page.evaluate(async () => {
    const { recognize } = await import('/voice.js')
    const model = await Vosk.createModel(location.origin + '/models/en-us-0.15.tar.gz', -1)
    window.decode = async (encoded) =>
      new Promise((resolve, reject) => {
        const events = []
        const timer = setTimeout(() => reject(Error('No final result')), 150000)
        let final = false
        const rec = recognize(
          model,
          16000,
          (action, r) => {
            if (r.text) events.push({ text: r.text, conf: r.result?.map((w) => w.conf), action })
            if (final) {
              clearTimeout(timer)
              rec.remove()
              resolve(events)
            }
          },
          reject,
        )
        const pcm = new Int16Array(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)).buffer)
        // Count one worker response per input chunk, then explicitly flush the tail.
        let count = 0
        const chunks = Math.ceil(pcm.length / 1600)
        function ack() {
          if (++count === chunks) {
            final = true
            rec.retrieveFinalResult()
          }
        }
        rec.on('partialresult', ack)
        rec.on('result', ack)
        for (let i = 0; i < pcm.length; i += 1600)
          rec.acceptWaveformFloat(
            Float32Array.from(pcm.subarray(i, i + 1600), (x) => x / 32768),
            16000,
          )
      })
  })
  const decode = (pcm) => page.evaluate((data) => window.decode(data), pcm.toString('base64'))
  let correct = 0,
    wrong = 0
  const trials = Number(process.env.TRIALS || 10)
  for (const [phrase, action] of Object.entries(commands)) {
    let hits = 0
    for (let i = 0; i < trials; i++) {
      const results = await decode(
        Buffer.concat([
          Buffer.alloc(8000),
          say('Friday, ' + phrase, 'Samantha', 150 + i * 5),
          Buffer.alloc(41600),
        ]),
      )
      const actual = results.filter((r) => r.action)
      if (actual.length === 1 && JSON.stringify(actual[0].action) === JSON.stringify(action)) hits++
      else {
        console.log(phrase, i, JSON.stringify(results))
        wrong += actual.length
      }
    }
    console.log(phrase, hits + '/' + trials)
    correct += hits
  }
  console.log({ correct, wrong })
  const clips = lesson.map(([zh, en]) => Buffer.concat([say(zh, 'Sinji'), say(en), Buffer.alloc(9600)]))
  const mixed = Buffer.concat(Array.from({ length: 60 }, (_, i) => clips[i % clips.length])).subarray(
    0,
    120 * 32000,
  )
  assert.equal(mixed.length, 120 * 32000)
  const results = await decode(mixed)
  const triggers = results.filter((r) => r.action)
  console.log('120 s mixed Cantonese and English, final results', results.length, 'executions', triggers)
  assert.equal(triggers.length, 0)
  assert.equal(wrong, 0)
  assert.ok(results.length > 0)
  assert.equal(correct, trials * Object.keys(commands).length)
})
