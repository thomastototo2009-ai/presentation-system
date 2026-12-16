import assert from 'node:assert/strict'
import { json } from 'node:stream/consumers'
import { local } from './chrome.js'

await local(async (p) => {
  const text = (id) => p.textContent('#' + id)
  await p.click('#camera')
  await p.click('#voice')
  const popup = p.waitForEvent('popup')
  await p.click('#launch')
  const stage = await popup
  await stage.waitForSelector('#number:not(:empty)')
  assert.equal(await stage.locator('video,button,textarea,select,input').count(), 0)
  await p.keyboard.press('n')
  await stage.waitForFunction(() => document.querySelector('#number').textContent === '02')
  await stage.reload()
  await stage.waitForFunction(() => document.querySelector('#number').textContent === '02')
  await stage.keyboard.press('p')
  await p.waitForFunction(() => document.querySelector('#number').textContent === '01')
  await p.click('[data-key="f"]')
  await p.keyboard.press('n')
  assert.equal(await text('number'), '01')
  await p.keyboard.press('u')
  await p.click('[data-key="n"]')
  assert.equal(await text('number'), '02')
  await p.mouse.move(260, 250)
  await p.mouse.down()
  await p.mouse.move(320, 210)
  await p.mouse.up()
  assert.match(await text('action'), /rotate/)
  await p.mouse.down({ button: 'right' })
  await p.mouse.move(330, 225)
  await p.mouse.up({ button: 'right' })
  assert.match(await text('action'), /pan/)
  await p.keyboard.press('d')
  assert.match(await text('action'), /pan/)
  await p.keyboard.press('=')
  assert.match(await text('action'), /zoom in/)
  await p.keyboard.press('r')
  assert.match(await text('action'), /reset/)
  await p.fill('textarea', 'Private notes Friday next stage')
  await p.locator('textarea').press('n')
  assert.equal(await text('number'), '02')
  for (let i = 0; i < 20; i++) {
    await p.waitForTimeout(1000)
    const hands = await text('tracking'),
      voice = await text('speech')
    console.log(hands, voice)
    if (hands.includes('fps') && voice.startsWith('Listening')) break
    if (hands.startsWith('Camera ·') || voice.startsWith('Voice ·')) break
  }
  if (process.env.SNAP) {
    await p.screenshot({ path: 'test-results/presenter.png' })
    await stage.screenshot({ path: 'test-results/stage.png' })
  }
  await p.waitForFunction(() => document.querySelector('#tracking').textContent.includes('fps'))
  assert.match(await text('speech'), /Listening/)
  assert.ok((await p.locator('#picker option').count()) > 1)
  const saving = p.waitForEvent('download')
  await p.click('#export')
  const log = await json(await (await saving).createReadStream())
  assert.ok(log.frames.length)
  assert.ok(!JSON.stringify(log).includes('Private notes'))
  assert.deepEqual(log.voiceDetections, [])
  await p.click('#camera')
  await p.click('#voice')
  assert.equal(await text('tracking'), 'Camera off')
  assert.equal(await text('speech'), 'Voice off')
})
