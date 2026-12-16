// Render pipeline: both scale-worlds -> cross-fade (+ stage gradient) -> bloom -> tone map
// -> vignette + fine grain. Only the worlds that are visible get rendered.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

class WorldMixPass extends Pass {
  constructor(renderer) {
    super();
    const mk = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.rtA = mk();
    this.rtB = mk();
    this.worldA = null; this.worldB = null; this.mix = 0;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tA: { value: null }, tB: { value: null }, uMix: { value: 0 },
        uBgInner: { value: new THREE.Color() }, uBgOuter: { value: new THREE.Color() }, uAspect: { value: 1 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tA, tB; uniform float uMix, uAspect; uniform vec3 uBgInner, uBgOuter; varying vec2 vUv;
        void main() {
          vec4 a = texture2D(tA, vUv);
          vec4 b = texture2D(tB, vUv);
          vec2 p = (vUv - vec2(0.5, 0.46)) * vec2(uAspect, 1.0);
          vec3 bg = mix(uBgInner, uBgOuter, smoothstep(0.0, 0.95, length(p)));
          vec3 molecule = b.rgb + (1.0 - b.a) * bg; // world B is rendered premultiplied over clear
          gl_FragColor = vec4(mix(a.rgb, molecule, uMix), 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
    this.renderer = renderer;
    this.needsSwap = false; // writes straight into the composer's read buffer
  }
  setSize(w, h) { this.rtA.setSize(w, h); this.rtB.setSize(w, h); this.material.uniforms.uAspect.value = w / h; }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
    if (this.mix < 0.999) {
      renderer.setRenderTarget(this.rtA);
      renderer.setClearColor(this.worldA.scene.background ?? 0x000000, 1);
      renderer.clear();
      renderer.render(this.worldA.scene, this.worldA.camera);
    }
    if (this.mix > 0.001) {
      renderer.setRenderTarget(this.rtB);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(this.worldB.scene, this.worldB.camera);
    }
    renderer.setClearColor(prevClear, prevAlpha);
    u.tA.value = this.rtA.texture;
    u.tB.value = this.rtB.texture;
    u.uMix.value = this.mix;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.quad.render(renderer);
  }
}

const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVignette: { value: 0.32 }, uGrain: { value: 0.018 }, uAspect: { value: 1 }, uFlash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain, uAspect, uFlash; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      float v = smoothstep(1.15, 0.25, length(p));
      c *= mix(1.0 - uVignette, 1.0, v);
      c += uFlash * vec3(0.55, 0.12, 0.1) * (1.0 - v * 0.6);
      float g = hash(vUv * vec2(1931.0, 1213.0) + fract(uTime * 7.31)) - 0.5;
      c += g * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function createPost(renderer) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
  const mixPass = new WorldMixPass(renderer);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.55, 0.92);
  const output = new OutputPass();
  const final = new ShaderPass(FinalShader);
  composer.addPass(mixPass);
  composer.addPass(bloom);
  composer.addPass(output);
  composer.addPass(final);
  return {
    composer, mixPass, bloom, final,
    setSize(w, h, pr) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      mixPass.setSize(Math.round(w * pr), Math.round(h * pr));
      final.uniforms.uAspect.value = w / h;
    },
    render(dt) { composer.render(dt); },
  };
}
