// Copies the exact three.js files the visual slice needs into visual/vendor/three so the
// presentation runs fully offline with no build step.   npm run vendor:three   (from visual/)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'node_modules/three');
const DST = path.join(ROOT, 'vendor/three');
const files = [
  'LICENSE',
  'package.json',
  'build/three.module.js',
  'build/three.core.js',
  'examples/jsm/environments/RoomEnvironment.js',
  'examples/jsm/postprocessing/EffectComposer.js',
  'examples/jsm/postprocessing/RenderPass.js',
  'examples/jsm/postprocessing/ShaderPass.js',
  'examples/jsm/postprocessing/MaskPass.js',
  'examples/jsm/postprocessing/Pass.js',
  'examples/jsm/postprocessing/UnrealBloomPass.js',
  'examples/jsm/postprocessing/OutputPass.js',
  'examples/jsm/shaders/CopyShader.js',
  'examples/jsm/shaders/LuminosityHighPassShader.js',
  'examples/jsm/shaders/OutputShader.js',
];
fs.rmSync(DST, { recursive: true, force: true });
for (const f of files) {
  const to = path.join(DST, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(SRC, f), to);
}
const { version } = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
console.log(`vendored three.js r${version.split('.')[1]} (${files.length} files) -> vendor/three`);
