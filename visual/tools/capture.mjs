// Renders the slice deterministically in Chrome for review at big-screen sizes.
//
//   node tools/capture.mjs stills  [--size 1920x1080] [--scale 1] [--out dir]
//   node tools/capture.mjs video   [--size 1920x1080] [--fps 30]  [--out dir]
//   node tools/capture.mjs perf    [--size 1920x1080] [--scale 2] (real-time fps per stop; headless => 60 fps ceiling)
//   any mode: --params maxpx=8294400   (pass page options, e.g. lift the 1440p internal render cap)
//
// Run from visual/. Needs the server running (npm run serve) and Google Chrome installed.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const mode = args[0] ?? 'stills';
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const [W, H] = opt('size', '1920x1080').split('x').map(Number);
const SCALE = Number(opt('scale', 1));
const FPS = Number(opt('fps', 30));
const OUT = path.resolve(opt('out', 'captures'));
const URL_BASE = opt('url', 'http://127.0.0.1:8080/');
const EXTRA = opt('params', ''); // e.g. --params maxpx=8294400 (native 4K render)
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new', // GPU (Metal) rendering; perf is vsync-capped at 60 fps in headless
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', `--window-size=${W},${H}`, '--hide-scrollbars'],
  defaultViewport: { width: W, height: H, deviceScaleFactor: SCALE },
});
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || m.text().startsWith('[presentation]')) console.log('[page]', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));

async function open(query) {
  await page.goto(URL_BASE + '?' + [query, EXTRA].filter(Boolean).join('&'), { waitUntil: 'load' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
}
const gl = async () => page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2');
  const ext = c.getExtension('WEBGL_debug_renderer_info');
  return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
});

if (mode === 'stills') {
  await open('capture=1&input=none');
  console.log('GPU:', await gl());
  // every stop (named by its id, so names survive inserted stops), plus in-between frames
  // given as [stop the fly-to arrives at, fraction of that fly-to, label]
  const stops = await page.evaluate(() => window.presentation.stops.map((s) => s.id));
  const at = (id) => stops.indexOf(id);
  const between = [
    ['vessels', 0.5, 'to-arm'], ['blood-flow', 0.3, 'dive'], ['blood-flow', 0.75, 'lumen'], ['red-blood-cell', 0.55, 'to-cell'],
    ['haemoglobin', 0.3, 'dive'], ['haemoglobin', 0.47, 'membrane'], ['haemoglobin', 0.6, 'crowd'], ['haemoglobin', 0.85, 'arrive'],
    ['haem-o2', 0.5, 'reveal'], ['sequence', 0.45, 'unspool'], ['erythroblast', 0.25, 'rewind'], ['erythroblast', 0.5, 'rewind2'],
    ['erythroblast', 0.7, 'marrow'], ['dna', 0.35, 'into-nucleus'], ['dna', 0.55, 'chromatin'], ['dna', 0.75, 'nucleosomes'],
    ['griffith', 0.5, 'to-bacteria'], ['griffith-mix', 0.5, 'heat'], ['griffith-question', 0.5, 'transform'],
    ['q-B2', 0.6, 'factors-arrive'], ['initiation', 0.4, 'recruit'], ['initiation', 0.8, 'polymerase-lands'], ['elongation', 0.5, 'copying'],
    ['many-polymerases', 0.5, 'trail'], ['termination', 0.5, 'let-go'], ['dna-vs-rna', 0.5, 'to-rna'],
    ['cap-tail', 0.5, 'cap'], ['splicing', 0.45, 'loop-out'], ['splicing', 0.75, 'join'], ['mature-mrna', 0.4, 'lariat-leaves'],
    ['mrna-export', 0.6, 'to-pore'], ['translation-start', 0.5, 'scanning'],
    ['ribosome', 0.5, 'assembly'], ['translation', 0.5, 'elongation'], ['release', 0.3, 'cut'], ['release', 0.7, 'split'],
    ['folding', 0.55, 'fold'], ['folding', 0.8, 'assemble'], ['part-2', 0.5, 'to-bench'], ['set-volume', 0.5, 'dial'],
    ['forward-aspirate', 0.6, 'draw'], ['forward-dispense', 0.5, 'dispense'], ['reverse-aspirate', 0.6, 'draw'],
    ['reverse-dispense', 0.5, 'dispense'], ['repeat-dispense', 0.3, 'aliquot-1'], ['repeat-dispense', 0.7, 'aliquot-3'],
  ];
  const shots = [
    ...stops.map((id, i) => [i, `stop-${id}`]),
    ...between.map(([id, f, label]) => [at(id) - 1 + f, `fly-${id}-${label}`]),
  ].sort((a, b) => a[0] - b[0]);
  const only = opt('only', null)?.split(',').map(Number); // story positions (0-based S)
  const match = opt('match', null);
  for (const [s, name] of shots.filter(([v, n]) => (!only || only.includes(v)) && (!match || n.includes(match)))) {
    await page.evaluate((v) => { window.__capture.setS(v); for (let i = 0; i < 8; i++) window.__capture.step(1 / 30); }, s);
    const file = path.join(OUT, `${name}-${W * SCALE}x${H * SCALE}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
    console.log('wrote', path.relative(process.cwd(), file));
  }
}

if (mode === 'video') {
  await open('capture=1&input=none');
  console.log('GPU:', await gl());
  const frames = path.join(OUT, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  let n = 0;
  const shoot = async () => {
    await page.screenshot({ path: path.join(frames, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  };
  const hold = async (sec) => { for (let i = 0; i < sec * FPS; i++) { await page.evaluate((dt) => window.__capture.step(dt), 1 / FPS); await shoot(); } };
  const transition = async () => {
    await page.evaluate(() => window.__capture.next());
    while (await page.evaluate((dt) => { window.__capture.step(dt); return window.__capture.transitioning(); }, 1 / FPS)) await shoot();
    await shoot();
  };
  const nStops = await page.evaluate(() => window.presentation.stops.length);
  await hold(3);
  for (let i = 1; i < nStops; i++) { await transition(); await hold(i === nStops - 1 ? 4 : 2.5); }
  const mp4 = path.join(OUT, `journey-${W}x${H}.mp4`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, '%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', mp4], { stdio: 'inherit' });
  if (r.status === 0) { fs.rmSync(frames, { recursive: true, force: true }); console.log('wrote', mp4, `(${n} frames)`); }
}

if (mode === 'perf') {
  await open('hud=1');
  console.log('GPU:', await gl());
  const sample = async (label, sec) => {
    const r = await page.evaluate((sec) => new Promise((res) => {
      const times = []; let last = performance.now(); const end = last + sec * 1000;
      const f = () => { const now = performance.now(); times.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(times); };
      requestAnimationFrame(f);
    }), sec);
    r.sort((a, b) => a - b);
    const avg = r.reduce((a, b) => a + b, 0) / r.length;
    const p95 = r[Math.floor(r.length * 0.95)];
    console.log(`${label.padEnd(34)} avg ${(1000 / avg).toFixed(1)} fps   p95 frame ${p95.toFixed(1)} ms   max ${r[r.length - 1].toFixed(1)} ms`);
  };
  const size = await page.evaluate(() => `${document.getElementById('stage').width}x${document.getElementById('stage').height}`);
  console.log('drawing buffer', size);
  await new Promise((r) => setTimeout(r, 2500)); // let start-up work settle
  const stops = await page.evaluate(() => window.presentation.stops.map((s) => s.id ?? s.name ?? String(s)));
  const nStops = stops.length;
  await sample(`stop 0 ${stops[0]}`, 3);
  for (let i = 1; i < nStops; i++) {
    await page.evaluate(() => window.presentation.next());
    await sample(`transition -> stop ${i}`, 4);
    await page.waitForFunction('!window.presentation.state().transitioning', { timeout: 20000 });
    await sample(`stop ${i} ${stops[i]}`, 3);
  }
  const ri = await page.evaluate(() => window.presentation.renderInfo());
  console.log(`final drawing buffer ${ri.width}x${ri.height} (adaptive scale ${ri.scale.toFixed(2)})`);
}

await browser.close();
