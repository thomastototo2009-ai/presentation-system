import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { stops } from '../web/journey.js'
import { local } from './chrome.js'
import assert from 'node:assert/strict'

mkdirSync('test-results', { recursive: true })
function recording(name, commands, pauseMs = 2200) {
  const file = resolve('test-results/' + name + '.wav')
  const speech = commands.map((c) => 'Friday, ' + c).join(` [[slnc ${pauseMs}]] `)
  execFileSync('say', ['-v', 'Samantha', '-r', '165', '-o', 'test-results/mic.aiff', speech])
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    'test-results/mic.aiff',
    '-af',
    'adelay=1500:all=1,apad=pad_dur=5',
    '-ar',
    '48000',
    '-ac',
    '1',
    file,
  ])
  return ['--mute-audio', '--use-file-for-fake-audio-capture=' + file + '%noloop']
}

const first = stops.findIndex((s) => s.part === 2)
async function launchAt(p, index) {
  for (let i = 0; i < index; i++) await p.keyboard.press('n')
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  await p.waitForFunction(() => document.querySelector('#link').textContent === 'Stage connected')
  await arrived(stage, index)
  return stage
}
async function arrived(stage, index) {
  await stage.waitForFunction((i) => {
    const state = window.presentation?.state()
    return state?.s === i && !state.transitioning
  }, index)
}
async function listen(p) {
  await p.click('#voice')
  await p.waitForFunction(() => document.querySelector('#speech').textContent.startsWith('Listening'))
}

await local(
  async (p) => {
    const stage = await launchAt(p, first - 1)
    await listen(p)
    await arrived(stage, first)
    assert.equal(await p.textContent('#action'), 'Voice · next')
    assert.equal(await p.textContent('#counts'), first + ' events')
    await arrived(stage, first - 1)
    await p.click('#voice')
    assert.equal(await p.textContent('#action'), 'Voice · previous')
    assert.equal(await p.textContent('#counts'), first + 1 + ' events')
    assert.match(await p.textContent('#nextStop'), /Break/)
    console.log('PASS · synthetic Chrome mic → AudioWorklet → Vosk → one stop across the break each way')
  },
  // Allow the full transition to settle before giving the next command.
  recording('mic', ['next stage', 'previous stage'], 8500),
)

await local(
  async (p) => {
    const stage = await launchAt(p, first)
    await stage.waitForFunction(() => window.presentation?.state().pipette?.mode === 'forward')
    const rendered = (mode) =>
      stage.waitForFunction((m) => window.presentation.state().pipette.mode === m, mode)
    if (!process.env.BGM_FILE) await p.setInputFiles('#musicFile', 'test-results/mic.wav')
    await listen(p)
    const expect = async (id, value) => {
      await p.waitForFunction(
        ([id, value]) => document.getElementById(id).textContent === value,
        [id, value],
        { timeout: 12000 },
      )
      console.log(id, value)
    }
    await expect('pMode', 'reverse mode')
    await rendered('reverse')
    await expect('musicStatus', 'Playing · lowered')
    await expect('pMode', 'repeat mode')
    await rendered('repeat')
    await expect('pMode', 'forward mode')
    await rendered('forward')
    await expect('musicStatus', 'Off')
    await p.click('#voice')
    assert.equal(Number(await p.textContent('#number')), first + 1)
    assert.equal(await stage.evaluate(() => window.presentation.state().stop), first)
    assert.equal(await p.textContent('#counts'), first + 3 + ' events')
    console.log('PASS · synthetic microphone → Friday modes and music without moving stage')
  },
  recording('mic-p200', ['reverse mode', 'music on', 'repeat mode', 'forward mode', 'music off']),
)
