import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { local } from './chrome.js'
import assert from 'node:assert/strict'

mkdirSync('test-results', { recursive: true })
const file = resolve('test-results/mic.wav')
execFileSync('say', ['-v', 'Samantha', '-o', 'test-results/mic.aiff', 'Friday, next stage'])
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
  ['--use-file-for-fake-audio-capture=' + file + '%noloop'],
)
