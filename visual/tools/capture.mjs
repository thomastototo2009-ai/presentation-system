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
  // story positions worth judging: the five stops and key in-between moments
  const shots = [
    [0, 's00-human'], [0.5, 'f00-to-arm'], [1, 's01-vessels'], [1.3, 'f01-dive'], [1.75, 'f01-lumen'],
    [2, 's02-blood-flow'], [2.55, 'f02-to-cell'], [3, 's03-red-blood-cell'], [4, 's04-question-carrier'],
    [4.3, 'f04-dive'], [4.47, 'f04-membrane'], [4.6, 'f04-crowd'], [4.85, 'f04-arrive'], [5, 's05-haemoglobin'],
    [5.5, 'f05-reveal'], [6, 's06-oxygen-binding'], [6.45, 'f06-unspool'], [7, 's07-sequence'], [8, 's08-question-one-change'],
    [9, 's09-sickle'], [9.25, 'f09-rewind'], [9.5, 'f09-rewind2'], [9.7, 'f09-marrow'], [10, 's10-erythroblast'],
    [10.35, 'f10-into-nucleus'], [10.55, 'f10-chromatin'], [10.75, 'f10-nucleosomes'], [11, 's11-dna'],
    [12, 's12-question-pairing'], [13, 's13-base-pairs'], [13.4, 'f13-polymerase'], [13.7, 'f13-copying'], [14, 's14-transcription'],
    [15, 's15-question-protein'], [15.3, 'f15-release'], [15.6, 'f15-to-pore'], [16, 's16-mrna-export'], [16.5, 'f16-assembly'],
    [17, 's17-ribosome'], [18, 's18-question-codon'], [18.5, 'f18-elongation'], [19, 's19-translation'],
    [19.3, 'f19-fold'], [19.55, 'f19-fold2'], [19.8, 'f19-assemble'], [20, 's20-dna-rna-protein'],
  ];
  const only = opt('only', null)?.split(',').map(Number);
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
