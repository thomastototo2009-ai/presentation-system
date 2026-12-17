// Render pipeline: two scale-worlds -> cross-fade (+ stage gradients) -> bloom -> tone map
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
    // Two scale-worlds at a time. A world either paints its own opaque background
    // (scene.background) or is composited over its stage gradient (world.background(L)).
    this.worldA = null; this.worldB = null; this.mix = 0; this.LA = 0; this.LB = 0; // LA / LB: each world's local L
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uAspect: { value: 1 },
        uBgAi: { value: new THREE.Color() }, uBgAo: { value: new THREE.Color() },
        uBgBi: { value: new THREE.Color() }, uBgBo: { value: new THREE.Color() },
        uDim: { value: 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tA, tB; uniform float uMix, uAspect, uDim;
        uniform vec3 uBgAi, uBgAo, uBgBi, uBgBo; varying vec2 vUv;
        void main() {
          vec2 p = (vUv - vec2(0.5, 0.46)) * vec2(uAspect, 1.0);
          float g = smoothstep(0.0, 0.95, length(p));
          vec4 a = texture2D(tA, vUv);
          vec4 b = texture2D(tB, vUv);
          vec3 ca = a.rgb + (1.0 - a.a) * mix(uBgAi, uBgAo, g); // premultiplied over the gradient
          vec3 cb = b.rgb + (1.0 - b.a) * mix(uBgBi, uBgBo, g);
          vec3 c = mix(ca, cb, uMix);
          c *= 1.0 - uDim * (0.35 + 0.35 * g); // question cards: hold the picture, quieter
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
    this.renderer = renderer;
    this.needsSwap = false; // writes straight into the composer's read buffer
  }
  setSize(w, h) { this.rtA.setSize(w, h); this.rtB.setSize(w, h); this.material.uniforms.uAspect.value = w / h; }
  renderWorld(renderer, world, rt, inner, outer, L) {
    renderer.setRenderTarget(rt);
    if (world.scene.background) {
      renderer.setClearColor(world.scene.background, 1);
      inner.setRGB(0, 0, 0); outer.setRGB(0, 0, 0);
    } else {
      renderer.setClearColor(0x000000, 0);
      const bg = world.background(L);
      inner.copy(bg.inner); outer.copy(bg.outer);
    }
    renderer.clear();
    renderer.render(world.scene, world.camera);
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
    if (this.mix < 0.999) this.renderWorld(renderer, this.worldA, this.rtA, u.uBgAi.value, u.uBgAo.value, this.LA);
    if (this.mix > 0.001) this.renderWorld(renderer, this.worldB, this.rtB, u.uBgBi.value, u.uBgBo.value, this.LB);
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
