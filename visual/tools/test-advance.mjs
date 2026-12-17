// Stage-advance test: one input = exactly one stop, then hold indefinitely.
//   node tools/test-advance.mjs            full test (every stop forward and back, 10 s hold each)
//   node tools/test-advance.mjs --quick    1 s holds and only the first and last few stops
//   node tools/test-advance.mjs --hold 10 --only repeat,double,reverse,apply,secrecy
// Starts its own offline server on a spare port and drives the real page in Chrome (Metal GPU),
// using real key events through the page's own keyboard handler and the public applyState().
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const QUICK = args.includes('--quick');
const HOLD = Number(opt('hold', QUICK ? 1 : 10));
const ONLY = opt('only', null)?.split(',');
const PORT = Number(opt('port', 8091));
const want = (name) => !ONLY || ONLY.includes(name);

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const server = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 400));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1280,720'],
  defaultViewport: { width: 1280, height: 720 },
});
let failures = 0;
const fail = (msg) => { failures++; console.log('  FAIL', msg); };
const pass = (msg) => console.log('  ok  ', msg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openPage(query = '') {
  const page = await browser.newPage();
  page.on('pageerror', (e) => fail('page error: ' + e.message));
  await page.goto(`http://127.0.0.1:${PORT}/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.focus('body');
  // record every story position the page renders, so overshoot between polls cannot hide
  await page.evaluate(() => {
    window.__trace = { min: Infinity, max: -Infinity, arrivals: [] };
    addEventListener('presentation:stop', (e) => window.__trace.arrivals.push(e.detail.index));
    const f = () => { const s = window.presentation.state().s; const t = window.__trace; t.min = Math.min(t.min, s); t.max = Math.max(t.max, s); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  return page;
}
const state = (page) => page.evaluate(() => window.presentation.state());
const resetTrace = (page) => page.evaluate(() => { const s = window.presentation.state().s; Object.assign(window.__trace, { min: s, max: s, arrivals: [] }); });
const trace = (page) => page.evaluate(() => window.__trace);
const settle = (page) => page.waitForFunction('!window.presentation.state().transitioning', { timeout: 60000 });

/** after arriving, the page must stay exactly on `stop` for HOLD seconds */
async function holds(page, stop, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < HOLD * 1000) {
    const st = await state(page);
    if (st.stop !== stop || st.transitioning || st.s !== stop) { fail(`${label}: moved during hold (stop ${st.stop}, s ${st.s.toFixed(3)}, transitioning ${st.transitioning})`); return false; }
    await sleep(250);
  }
  return true;
}

/** one key press from `from`; expects to land on `to` and never pass it */
async function pressAndHold(page, key, from, to) {
  await resetTrace(page);
  await page.keyboard.press(key);
  await sleep(50);
  await settle(page);
  const st = await state(page), tr = await trace(page);
  const lo = Math.min(from, to), hi = Math.max(from, to);
  const label = `${key} ${from} -> ${to}`;
  if (st.stop !== to) return fail(`${label}: landed on ${st.stop}`);
  if (tr.min < lo - 1e-6 || tr.max > hi + 1e-6) return fail(`${label}: flew outside [${lo}, ${hi}] (min ${tr.min.toFixed(2)}, max ${tr.max.toFixed(2)})`);
  if (tr.arrivals.length !== 1) return fail(`${label}: ${tr.arrivals.length} arrivals (${tr.arrivals})`);
  if (await holds(page, to, label)) pass(`${label}, held ${HOLD} s`);
}

console.log(`advance test: hold ${HOLD} s${QUICK ? ' (quick)' : ''}`);
const page = await openPage();
const N = (await page.evaluate(() => window.presentation.stops.length));

if (want('walk')) {
  console.log(`1. keyboard: next once per stop, 0 -> ${N - 1}, then previous back to 0`);
  const seq = QUICK ? [1, 2, 3, N - 2, N - 1] : Array.from({ length: N - 1 }, (_, i) => i + 1);
  for (const to of seq) {
    const from = to - 1;
    if ((await state(page)).stop !== from) await page.evaluate((i) => window.presentation.goTo(i), from), await settle(page);
    await pressAndHold(page, 'ArrowRight', from, to);
  }
  const back = QUICK ? [N - 2, N - 3, 1, 0] : Array.from({ length: N - 1 }, (_, i) => N - 2 - i);
  for (const to of back) {
    const from = to + 1;
    if ((await state(page)).stop !== from) await page.evaluate((i) => window.presentation.goTo(i), from), await settle(page);
    await pressAndHold(page, 'ArrowLeft', from, to);
  }
}

if (want('repeat')) {
  console.log('2. key repeat: hold → for 1.5 s (auto-repeat keydowns) from stop 2');
  await page.evaluate(() => window.presentation.goTo(2)); await settle(page); await resetTrace(page);
  await page.keyboard.down('ArrowRight');
  for (let i = 0; i < 45; i++) { await page.keyboard.down('ArrowRight'); await sleep(33); } // autoRepeat: true
  await page.keyboard.up('ArrowRight');
  await settle(page);
  const st = await state(page), tr = await trace(page);
  if (st.stop === 3 && tr.max <= 3 + 1e-6) { if (await holds(page, 3, 'repeat')) pass(`held key moved exactly one stop (2 -> 3), held ${HOLD} s`); }
  else fail(`held key: landed on ${st.stop}, furthest s ${tr.max.toFixed(2)}`);
}

if (want('double')) {
  console.log('3. repeated presses during a fly-to do not queue (PageDown ×3 within 0.6 s, from stop 5)');
  await page.evaluate(() => window.presentation.goTo(5)); await settle(page); await resetTrace(page);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('PageDown'); await sleep(200); }
  await settle(page);
  const st = await state(page), tr = await trace(page);
  if (st.stop === 6 && tr.max <= 6 + 1e-6) { if (await holds(page, 6, 'double')) pass(`three quick presses moved exactly one stop (5 -> 6), held ${HOLD} s`); }
  else fail(`quick presses: landed on ${st.stop}, furthest s ${tr.max.toFixed(2)}`);
}

if (want('reverse')) {
  console.log('4. an opposite input interrupts a fly-to and returns to the stop it left');
  await page.evaluate(() => window.presentation.goTo(10)); await settle(page); await resetTrace(page);
  await page.keyboard.press('ArrowRight');
  await sleep(1200);
  const mid = await state(page);
  await page.keyboard.press('ArrowLeft');
  await settle(page);
  const st = await state(page), tr = await trace(page);
  if (mid.transitioning && st.stop === 10 && tr.max < 11) { if (await holds(page, 10, 'reverse')) pass(`→ then ← mid-flight (s ${mid.s.toFixed(2)}) returned to 10 without reaching 11, held ${HOLD} s`); }
  else fail(`reverse: mid ${JSON.stringify(mid)}, landed ${st.stop}, max ${tr.max.toFixed(2)}`);
}

// one live scene at a time: the keyboard page is done, so close it before the applyState page opens
await page.close();

if (want('apply')) {
  console.log('5. applyState (Phase 1 hand-off): each single stage change animates only to that adjacent stop');
  const p2 = await openPage('input=none');
  const apply = (stage) => p2.evaluate((stage) => window.presentation.applyState({ stage, yaw: 0, pitch: 0, scale: 1, x: 0, y: 0, frozen: false }), stage);
  await apply(1); await sleep(200);
  const stages = QUICK ? [2, 3, 4, 3, 2, 1] : [...Array.from({ length: N - 1 }, (_, i) => i + 2), ...Array.from({ length: N - 1 }, (_, i) => N - 1 - i)];
  let prev = 1, ok = 0;
  for (const stage of stages) {
    await resetTrace(p2);
    await apply(stage);
    // Phase 1 re-broadcasts the same state many times a second: that must not move anything
    for (let i = 0; i < 10; i++) { await sleep(60); await apply(stage); }
    await settle(p2);
    const st = await state(p2), tr = await trace(p2);
    const lo = Math.min(prev, stage) - 1, hi = Math.max(prev, stage) - 1;
    if (st.stop !== stage - 1 || tr.min < lo - 1e-6 || tr.max > hi + 1e-6) fail(`stage ${prev} -> ${stage}: landed ${st.stop + 1}, s range ${tr.min.toFixed(2)}–${tr.max.toFixed(2)}`);
    else if (await holds(p2, stage - 1, `stage ${stage}`)) ok++;
    prev = stage;
  }
  if (ok === stages.length) pass(`${stages.length} single stage changes, each to the adjacent stop only, each held ${HOLD} s`);
  console.log('6. applyState jump of several stages flies only the last leg (stage 4 -> 9)');
  await apply(4); await settle(p2);
  // apply the jump and clear the trace in the same task, so only frames after it are recorded
  await p2.evaluate(() => {
    window.presentation.applyState({ stage: 9, yaw: 0, pitch: 0, scale: 1, x: 0, y: 0, frozen: false });
    Object.assign(window.__trace, { min: Infinity, max: -Infinity, arrivals: [] });
  });
  await sleep(100);
  await settle(p2);
  const st = await state(p2), tr = await trace(p2);
  if (st.stop === 8 && tr.min >= 7 - 1e-6) pass(`jump cut to stop 8 (stage 8) and flew 8 -> 9 only (s range ${tr.min.toFixed(2)}–${tr.max.toFixed(2)})`);
  else fail(`jump: landed ${st.stop + 1}, s range ${tr.min.toFixed(2)}–${tr.max.toFixed(2)}`);
  await p2.close();
}

if (want('secrecy')) {
  console.log('7. secrecy: no key leaves the scene, or enters the page, before its reveal stop');
  const p3 = await openPage('input=none');
  const SECRET = /correct_index|reveal_en|"figure"/;
  const leak = await p3.evaluate(() => JSON.stringify(window.presentation.stops));
  if (SECRET.test(leak)) fail('window.presentation.stops carries a key'); else pass('window.presentation.stops: student views only');
  const qs = await p3.evaluate(() => window.presentation.stops.map((s, i) => [i, s.id, s.question ? 1 : 0, s.reveal ? 1 : 0]).filter((x) => x[2]));
  let bad = 0;
  for (const [i, id] of qs) {
    // stand on the question with the card fully up: the card must hold no marked option and no reveal line
    await p3.evaluate((v) => { window.presentation.goTo(v); }, i);
    await settle(p3);
    const dom = await p3.evaluate(() => [...document.querySelectorAll('.choice')].map((el) => ({ op: +el.style.opacity, correct: el.querySelectorAll('.opt.correct, .cc-l.hl, .am').length, why: el.querySelector('.why')?.textContent ?? '' })));
    // the card on screen holds nothing; cards of questions not yet reached are masked too
    const up = dom.filter((d) => d.op > 0.5);
    if (up.length !== 1 || up[0].correct || up[0].why) { bad++; fail(`${id}: answer in the page before the reveal`); }
    if (i === qs[0][0] && dom.some((d) => d.correct || d.why)) { bad++; fail('a later question is already marked in the page'); }
    // advance to the reveal: the event on arrival carries the key
    await p3.evaluate(() => { window.__last = null; addEventListener('presentation:stop', (e) => { window.__last = e.detail; }, { once: true }); window.presentation.next(); });
    await settle(p3);
    const det = await p3.evaluate(() => window.__last);
    if (!det?.reveal || !Number.isInteger(det?.answer?.correct_index)) { bad++; fail(`${id}: reveal event lacks the answer`); }
    const shown = await p3.evaluate(() => document.querySelectorAll('.choice .opt.correct').length);
    if (!shown) { bad++; fail(`${id}: correct option not marked at its reveal`); }
  }
  if (!bad) pass(`${qs.length} questions: no answer in the page before the reveal; the reveal event carries the key and the option lights`);
  await p3.close();
}

await browser.close();
server.kill();
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
process.exit(failures ? 1 : 0);
