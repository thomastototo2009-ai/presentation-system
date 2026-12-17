import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { local } from './chrome.js'
import assert from 'node:assert/strict'

mkdirSync('test-results', { recursive: true })
function recording(name, commands) {
  const file = resolve('test-results/' + name + '.wav')
  const speech = commands.map((c) => 'Friday, ' + c).join(' [[slnc 2200]] ')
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
await local(
  async (p) => {
    await p.click('#voice')
    await p.waitForFunction(() => document.querySelector('#speech').textContent.startsWith('Listening'))
    await p.waitForFunction(() => document.querySelector('#number').textContent === '02', null, {
      timeout: 12000,
    })
    await p.click('#voice')
    assert.equal(await p.textContent('#action'), 'Voice · next')
    assert.equal(await p.textContent('#counts'), '1 events')
    console.log('PASS · synthetic Chrome mic → AudioWorklet → Vosk → one stage change')
  },
  recording('mic', ['next stage']),
)

await local(
  async (p) => {
    await p.click('#practice')
    if (!process.env.BGM_FILE) await p.setInputFiles('#musicFile', 'test-results/mic.wav')
    await p.click('#voice')
    const expect = async (id, value) => {
      await p.waitForFunction(
        ([id, value]) => document.getElementById(id).textContent === value,
        [id, value],
        { timeout: 12000 },
      )
      console.log(id, value)
    }
    await expect('pMode', 'reverse mode')
    await expect('musicStatus', 'Playing · lowered')
    await expect('pMode', 'repeat mode')
    await expect('pMode', 'forward mode')
    await expect('musicStatus', 'Off')
    await p.click('#voice')
    assert.equal(await p.textContent('#number'), '01')
    assert.equal(await p.textContent('#counts'), '3 events')
    console.log('PASS · synthetic microphone → Friday modes and music without moving stage')
  },
  recording('mic-p200', ['reverse mode', 'music on', 'repeat mode', 'forward mode', 'music off']),
)
