/* Rendering quality: post-processing (ambient occlusion, bloom, grade), sky-driven reflections,
   procedural surface textures, clouds and rounded geometry. Two quality levels: laptops get everything,
   phones skip ambient occlusion and use smaller shadow maps. Add ?q=high or ?q=low to the address to force one. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rnd } from '@/lib/units';

/* Ambient occlusion drawn straight onto the colour buffer, so the scene is rendered once, not twice.
   Objects flagged userData.noAO (glass, water, sky layers) are left out of it. */
class AOPass extends SSAOPass {
  constructor(scene, camera, w, h) {
    super(scene, camera, w, h);
    this.needsSwap = false; this.strength = .6;
    this.mixMaterial = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, k: { value: .6 } }, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tDiffuse;uniform float k;varying vec2 vUv;void main(){float a=texture2D(tDiffuse,vUv).r;gl_FragColor=vec4(vec3(mix(1.,a,k)),1.);}' });
    this.normalRenderTarget.depthTexture.type = THREE.UnsignedIntType;
  }
  setSize(w, h) { super.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
  overrideVisibility() {
    const cache = this._visibilityCache;
    this.scene.traverse(o => { cache.set(o, o.visible); if (o.isPoints || o.isLine || o.userData.noAO) o.visible = false; });
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.ssaoMaterial.uniforms, cam = this.camera;
    u.cameraNear.value = cam.near; u.cameraFar.value = cam.far;
    u.cameraProjectionMatrix.value.copy(cam.projectionMatrix); u.cameraInverseProjectionMatrix.value.copy(cam.projectionMatrixInverse);
    u.kernelRadius.value = this.kernelRadius; u.minDistance.value = this.minDistance; u.maxDistance.value = this.maxDistance;
    this.overrideVisibility();
    this.renderOverride(renderer, this.normalMaterial, this.normalRenderTarget, 0x7777ff, 1.0);
    this.restoreVisibility();
    this.renderPass(renderer, this.ssaoMaterial, this.ssaoRenderTarget);
    /* Two blur passes hide the sampling pattern, then the result is multiplied onto the picture. */
    const b = this.blurMaterial.uniforms.tDiffuse;
    b.value = this.ssaoRenderTarget.texture; this.renderPass(renderer, this.blurMaterial, this.blurRenderTarget);
    b.value = this.blurRenderTarget.texture; this.renderPass(renderer, this.blurMaterial, this.ssaoRenderTarget);
    b.value = this.ssaoRenderTarget.texture; this.renderPass(renderer, this.blurMaterial, this.blurRenderTarget);
    this.mixMaterial.uniforms.tDiffuse.value = this.blurRenderTarget.texture; this.mixMaterial.uniforms.k.value = this.strength;
    this.renderPass(renderer, this.mixMaterial, readBuffer);
  }
}

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, vig: { value: .5 }, sat: { value: 1.0 }, con: { value: 1.05 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float vig,sat,con;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;vec2 d=vUv-.5;c*=1.-vig*dot(d,d);gl_FragColor=vec4(c,1.);}'
};

export function makeRender(renderer, camera) {
  const forced = new URLSearchParams(location.search).get('q');
  const webgl2 = renderer.capabilities.isWebGL2;
  const low = forced ? forced === 'low' : (matchMedia('(pointer: coarse)').matches || innerWidth < 820 || !webgl2);
  const q = { low, forced: !!forced, ao: !low, pr: Math.min(devicePixelRatio || 1, 1.5), shadow: low ? 1024 : 2048 };
  renderer.setPixelRatio(q.pr);

  const RT = webgl2 ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget;
  /* stencilBuffer gives the target a 24-bit depth buffer. Without it three.js allocates 16 bits, and distant or close-set surfaces flicker. */
  const target = new RT(4, 4, { encoding: THREE.sRGBEncoding, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, stencilBuffer: true });
  const composer = new EffectComposer(renderer, target);
  const renderPass = new RenderPass(null, camera); composer.addPass(renderPass);
  const ao = new AOPass(null, camera, 4, 4); ao.enabled = q.ao; composer.addPass(ao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .7, .9); composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader); composer.addPass(grade);
  const aoScale = { radius: 7, min: .4, max: 14 };

  function setSize(w, h) { composer.setSize(Math.round(w * q.pr), Math.round(h * q.pr)); }
  function render(scene, dt, night, interior) {
    renderPass.scene = scene; ao.scene = scene;
    const span = camera.far - camera.near;
    ao.kernelRadius = aoScale.radius; ao.minDistance = aoScale.min / span; ao.maxDistance = aoScale.max / span;
    bloom.strength = (.07 + night * .5) * (interior ? .45 : 1); bloom.threshold = .97 - night * (interior ? .06 : .2);
    composer.render(dt);
  }
  /* Called by the frame loop when frames run long: first drop ambient occlusion, then resolution. Returns false when nothing is left to drop. */
  function degrade() {
    if (q.forced) return false;
    if (ao.enabled) { ao.enabled = false; q.ao = false; return true; }
    if (q.pr > 1) { q.pr = 1; renderer.setPixelRatio(1); return true; }
    return false;
  }

  /* Reflections: the sky at the current hour, prefiltered into an environment map. */
  const pmrem = new THREE.PMREMGenerator(renderer); pmrem.compileCubemapShader();
  const envMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, ground: { value: new THREE.Color() }, glow: { value: 1 } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,bot,sunCol,sunDir,ground;uniform float glow;varying vec3 vP;void main(){vec3 p=normalize(vP);float h=clamp(p.y*1.5+.06,0.,1.);vec3 c=mix(bot,top,pow(h,.55));float s=max(dot(p,sunDir),0.);c+=sunCol*(pow(s,600.)*1.4+pow(s,10.)*.22*glow);c=mix(ground,c,smoothstep(-.04,.02,p.y));c=pow(c,vec3(2.2));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), envMat));
  function makeEnv(SUN, dir, groundHex, old) {
    const u = envMat.uniforms; u.top.value.copy(SUN.top); u.bot.value.copy(SUN.bot); u.sunCol.value.copy(SUN.col); u.sunDir.value.copy(dir); u.glow.value = SUN.day ? 1 : .25;
    u.ground.value.set(groundHex).multiplyScalar(.25 + (1 - SUN.night) * .6).lerp(SUN.bot, .25);
    const rt = pmrem.fromScene(envScene, 0, 1, 1000); if (old) old.dispose(); return rt;
  }

  /* Tileable fractal noise, used for bump, normal and cloud textures. */
  function fbm(size, cells, octaves, seed) {
    const out = new Float32Array(size * size); let amp = 1, total = 0;
    for (let o = 0; o < octaves; o++) {
      const n = cells << o, g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = rnd(seed * 131 + o * 977 + i);
      for (let y = 0; y < size; y++) { const fy = y / size * n, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % n) * n, yb = ((y0 + 1) % n) * n;
        for (let x = 0; x < size; x++) { const fx = x / size * n, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % n, xb = (x0 + 1) % n;
          out[y * size + x] += amp * ((g[ya + xa] * (1 - sx) + g[ya + xb] * sx) * (1 - sy) + (g[yb + xa] * (1 - sx) + g[yb + xb] * sx) * sy); } }
      total += amp; amp *= .5;
    }
    for (let i = 0; i < out.length; i++) out[i] /= total; return out;
  }
  function dataTex(size, fill) {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size); fill(im.data); g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  function heightTex(size, cells, octaves, seed, lo = 0, hi = 1) {
    const h = fbm(size, cells, octaves, seed);
    return dataTex(size, d => { for (let i = 0; i < h.length; i++) { const v = Math.round((lo + (hi - lo) * h[i]) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } });
  }
  function normalTex(size, cells, octaves, seed, strength) {
    const h = fbm(size, cells, octaves, seed), at = (x, y) => h[((y + size) % size) * size + (x + size) % size];
    return dataTex(size, d => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (-dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; } });
  }

  /* A high cloud layer that drifts slowly and takes its colour from the sun. */
  const cloudNoise = heightTex(256, 4, 5, 7);
  function makeClouds() {
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { tN: { value: cloudNoise }, lit: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, t: { value: 0 }, cover: { value: .56 }, op: { value: .8 } },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'uniform sampler2D tN;uniform vec3 lit,shade;uniform float t,cover,op;varying vec3 vW;void main(){vec2 uv=vW.xz*.00009;float n=texture2D(tN,uv+vec2(t,0.)).r*.62+texture2D(tN,uv*2.9+vec2(-t*1.7,t)).r*.38;float a=smoothstep(cover,cover+.2,n);float d=length(vW.xz-cameraPosition.xz);a*=1.-smoothstep(2500.,10000.,d);vec3 c=mix(shade,lit,smoothstep(cover,cover+.34,n));gl_FragColor=vec4(c,a*op);}' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000), mat); m.rotation.x = -Math.PI / 2; m.position.y = 1500; m.renderOrder = -8; m.frustumCulled = false; m.userData.noAO = true;
    m.userData.update = (SUN, time) => { const u = mat.uniforms; u.t.value = time * .0012;
      u.lit.value.copy(SUN.col).lerp(new THREE.Color('#ffffff'), SUN.night ? .1 : .55).multiplyScalar(1 - SUN.night * .78);
      u.shade.value.copy(SUN.bot).lerp(SUN.top, .45).multiplyScalar(1 - SUN.night * .6); u.op.value = .8 - SUN.night * .4; };
    return m;
  }

  const rbox = (w, h, d, r = .05) => new RoundedBoxGeometry(w, h, d, 3, Math.max(.004, Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002)));
  function dispose() { pmrem.dispose(); composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); cloudNoise.dispose(); }
  return { q, setSize, render, degrade, aoScale, makeEnv, fbm, heightTex, normalTex, makeClouds, rbox, dispose };
}
