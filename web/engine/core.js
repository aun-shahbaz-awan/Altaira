/* 3D engine core: renderer, orbit and walk cameras, pointer input, labels, sun and sky helpers.
   Framework-free. React mounts it through engine/index.js. */
import * as THREE from 'three';
import { rnd } from '@/lib/units';
import { makeRender } from './render';

export function makeCore(canvas, labelRoot) {
  const ctx = {};
  const V3 = THREE.Vector3, MU = THREE.MathUtils;
  /* three.js converts sRGB colour values to its linear working space on its own, so a colour is just a Color. */
  const C = h => new THREE.Color(h);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ac = new AbortController();
  const on = (t, type, fn, o) => t.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o || {}));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(42, 1, .5, 6000);
  camera.rotation.order = 'YXZ';
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const fx = makeRender(renderer, camera);

  /* Resizing clears the canvas, so it only happens when the size or pixel ratio really changed. */
  let sized = '';
  function resize(force) {
    const w = innerWidth, h = innerHeight, key = w + 'x' + h + '@' + renderer.getPixelRatio();
    if (force !== true && key === sized) return; sized = key;
    renderer.setSize(w, h, false); fx.setSize(w, h);
    if (w < 820) camera.setViewOffset(w, h, 0, Math.round(h * .2), w, h); else camera.setViewOffset(w, h, -178, 0, w, h);
  }
  on(window, 'resize', () => resize());

  /* Orbit rig: current values ease toward goal values, so a fly-to is just a new goal. */
  const orbit = { cur: { x: 0, y: 80, z: 0, r: 700, th: 1.6, ph: 1.2 }, goal: { x: 0, y: 78, z: 0, r: 330, th: .62, ph: 1.3 }, minR: 60, maxR: 700, minPh: .12, maxPh: 1.5, auto: 0 };
  function orbitTo(x, y, z, r, ph, th, snap) {
    const g = orbit.goal; g.x = x; g.y = y; g.z = z; g.r = r; g.ph = ph;
    if (th != null) { const c = orbit.cur.th; g.th = th + Math.round((c - th) / (2 * Math.PI)) * 2 * Math.PI; }
    if (snap) Object.assign(orbit.cur, g);
  }
  function orbitStep(dt) {
    const c = orbit.cur, g = orbit.goal, k = 1 - Math.exp(-dt * 4.5);
    if (orbit.auto && !REDUCED) g.th += dt * orbit.auto;
    for (const key in c) c[key] += (g[key] - c[key]) * k;
    camera.position.set(c.x + c.r * Math.sin(c.ph) * Math.sin(c.th), c.y + c.r * Math.cos(c.ph), c.z + c.r * Math.sin(c.ph) * Math.cos(c.th));
    camera.lookAt(c.x, c.y, c.z);
  }

  /* Walk rig: first person inside a residence. */
  const walk = { on: false, x: 0, z: 0, y: 1.62, yaw: 0, pitch: 0, target: null, fly: null, keys: {} };
  const yawTo = (x, z, lx, lz) => Math.atan2(-(lx - x), -(lz - z));
  function walkFly(v, dur = 1.1) {
    const yaw = yawTo(v[0], v[1], v[2], v[3]); let d = yaw - walk.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    walk.fly = { t: 0, dur: REDUCED ? .01 : dur, x0: walk.x, z0: walk.z, yaw0: walk.yaw, p0: walk.pitch, x1: v[0], z1: v[1], yaw1: walk.yaw + d, p1: v[4] || -.06 };
    walk.target = null;
  }
  function walkStep(dt) {
    const w = walk;
    if (w.lookOnly) { const k = w.keys; if (k.ArrowLeft) w.yaw += dt * 1.4; if (k.ArrowRight) w.yaw -= dt * 1.4; if (k.ArrowUp) w.pitch = Math.min(1.2, w.pitch + dt); if (k.ArrowDown) w.pitch = Math.max(-1.2, w.pitch - dt);
      camera.position.set(0, 0, 0); camera.rotation.set(w.pitch, w.yaw, 0); return; }
    if (w.fly) { const f = w.fly; f.t = Math.min(1, f.t + dt / f.dur); const e = f.t * f.t * (3 - 2 * f.t);
      w.x = MU.lerp(f.x0, f.x1, e); w.z = MU.lerp(f.z0, f.z1, e); w.yaw = MU.lerp(f.yaw0, f.yaw1, e); w.pitch = MU.lerp(f.p0, f.p1, e); if (f.t >= 1) w.fly = null; }
    else {
      let mx = 0, mz = 0; const k = w.keys;
      if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
      if (k.ArrowLeft) w.yaw += dt * 1.6; if (k.ArrowRight) w.yaw -= dt * 1.6;
      let dx = 0, dz = 0;
      if (mx || mz) { w.target = null; const s = 2.4 * dt / Math.hypot(mx, mz), c = Math.cos(w.yaw), sn = Math.sin(w.yaw); dx = (mx * c + mz * sn) * s; dz = (-mx * sn + mz * c) * s; }
      else if (w.target) { const tx = w.target.x - w.x, tz = w.target.z - w.z, d = Math.hypot(tx, tz); if (d < .08) w.target = null; else { const s = Math.min(d, 2.6 * dt) / d; dx = tx * s; dz = tz * s; } }
      if (dx || dz) { const bx = w.x, bz = w.z;
        if (!ctx.blocked(w.x + dx, w.z)) w.x += dx; if (!ctx.blocked(w.x, w.z + dz)) w.z += dz;
        if (w.target && Math.hypot(w.x - bx, w.z - bz) < 1e-4) w.target = null; }
    }
    camera.position.set(w.x, w.y, w.z); camera.rotation.set(w.pitch, w.yaw, 0);
  }

  /* Pointer input shared by both rigs. */
  const ptrs = new Map(); let downAt = null, moved = 0, pinch0 = 0, lastInput = 0;
  const handlers = { click() {}, hover() {} };
  on(canvas, 'pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { downAt = { t: performance.now() }; moved = 0; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
    lastInput = performance.now(); orbit.auto = 0;
  });
  on(canvas, 'pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') handlers.hover(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.size === 1) {
      if (walk.on) { if (!walk.fly) { walk.yaw += dx * .0042; walk.pitch = MU.clamp(walk.pitch + dy * .0036, -1.1, 1.1); } }
      else { orbit.goal.th -= dx * .0058; orbit.goal.ph = MU.clamp(orbit.goal.ph - dy * .0048, orbit.minPh, orbit.maxPh); }
    } else if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoom(pinch0 / d); pinch0 = d; }
  });
  const pointerUp = e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
    if (!ptrs.size && downAt && moved < 8 && performance.now() - downAt.t < 500 && e.type === 'pointerup') handlers.click(e);
    if (ptrs.size < 2) pinch0 = 0;
  };
  on(canvas, 'pointerup', pointerUp); on(canvas, 'pointercancel', pointerUp);
  on(canvas, 'pointerleave', () => handlers.hover(null));
  on(canvas, 'wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); orbit.auto = 0; }, { passive: false });
  function zoom(f) { if (walk.on) { camera.fov = MU.clamp(camera.fov * f, 40, 85); camera.updateProjectionMatrix(); } else orbit.goal.r = MU.clamp(orbit.goal.r * f, orbit.minR, orbit.maxR); }
  on(window, 'keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; walk.keys[e.code] = true; if (walk.on && /^Arrow/.test(e.code)) e.preventDefault(); });
  on(window, 'keyup', e => { walk.keys[e.code] = false; });
  function pick(e, objects) {
    const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    raycaster.setFromCamera(ndc, camera); return raycaster.intersectObjects(objects, false)[0];
  }

  /* HTML labels pinned to 3D points. */
  const labels = []; const tmpV = new V3();
  function addLabel(group, html, cls, pos, onClick) {
    const el = document.createElement(onClick ? 'button' : 'div'); el.className = 'lab ' + cls; el.innerHTML = html; el.style.display = 'none';
    if (onClick) el.addEventListener('click', onClick);
    labelRoot.appendChild(el); const l = { group, el, pos: new V3().fromArray(pos), on: true }; labels.push(l); return l;
  }
  function clearLabels(group) { for (let i = labels.length - 1; i >= 0; i--) if (labels[i].group === group) { labels[i].el.remove(); labels.splice(i, 1); } }
  const labelGroups = {};
  function labelStep() {
    const w = innerWidth, h = innerHeight;
    for (const l of labels) {
      let show = labelGroups[l.group] && l.on;
      if (show) { tmpV.copy(l.pos).project(camera); show = tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05; }
      if (show) { l.el.style.display = ''; l.el.style.transform = `translate(-50%,-50%) translate(${((tmpV.x + 1) / 2 * w).toFixed(1)}px,${((1 - tmpV.y) / 2 * h).toFixed(1)}px)`; }
      else l.el.style.display = 'none';
    }
  }

  /* Sun: one hour value lights both scenes and tints the sky. */
  const KEYS = [[5, '#0a0f24', '#232b4a', '#8ea2ff', .16, .24, 1], [6.3, '#3b5a9a', '#f2b48c', '#ffb37a', .9, .42, .35], [8.5, '#4c8ad2', '#cfe3f3', '#fff0d8', 1.7, .6, 0],
    [13, '#3c82d8', '#d9e9f5', '#ffffff', 2, .7, 0], [16.8, '#4a7fc6', '#f1d9b4', '#ffd7a0', 1.8, .6, 0], [18.3, '#3d4c8c', '#ff9a5c', '#ff8748', 1.1, .45, .3],
    [19.3, '#1a2250', '#a85f7c', '#7684d6', .28, .3, .85], [20.5, '#070b1c', '#1b2342', '#8ea2ff', .18, .22, 1], [23, '#060918', '#182040', '#8ea2ff', .16, .22, 1]];
  const SUN = { top: new THREE.Color(), bot: new THREE.Color(), col: new THREE.Color(), I: 1, A: .5, night: 0, dir: new V3(), day: 1, disc: 1 };
  const tmpC = new THREE.Color();
  function computeSun(h) {
    let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = MU.clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
    SUN.top.set(a[1]).lerp(tmpC.set(b[1]), t); SUN.bot.set(a[2]).lerp(tmpC.set(b[2]), t); SUN.col.set(a[3]).lerp(tmpC.set(b[3]), t);
    SUN.I = MU.lerp(a[4], b[4], t); SUN.A = MU.lerp(a[5], b[5], t); SUN.night = MU.lerp(a[6], b[6], t);
    const d = (h - 6) / 12.6;
    if (d > 0 && d < 1) { const el = Math.max(Math.sin(Math.PI * d) * 1.2, .1), az = Math.PI * d; SUN.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), .8 * Math.sin(az) * Math.cos(el) + .22).normalize(); SUN.day = 1; }
    else { SUN.dir.set(-.35, .75, .5).normalize(); SUN.day = 0; }
    /* The light changes source at sunrise and sunset (sun to moon). Fade it to nothing at the horizon first, so the
       switch of direction is never visible as a jump in shadows, glow or reflections. */
    const fade = SUN.day ? MU.smoothstep(Math.sin(Math.PI * d), 0, .26) : MU.smoothstep(h < 6 ? 6 - h : h - 18.6, 0, .6);
    SUN.I *= fade; SUN.disc = fade * (SUN.day ? 1 : .3);
  }
  function makeSky() {
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new V3(0, 1, 0) }, glow: { value: 1 } },
      vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,bot,sunCol,sunDir;uniform float glow;varying vec3 vP;void main(){vec3 p=normalize(vP);float h=clamp(p.y*1.5+.06,0.,1.);vec3 c=mix(bot,top,pow(h,.55));float s=max(dot(p,sunDir),0.);c+=sunCol*(pow(s,600.)*1.4+pow(s,10.)*.22)*glow;gl_FragColor=vec4(c,1.);}' });
    const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
  }
  function makeStars() {
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = rnd(i * 3 + 1), v = rnd(i * 3 + 2) * .9 + .06, th = u * 6.283, r = Math.sqrt(1 - v * v); pos[i * 3] = r * Math.cos(th) * 2600; pos[i * 3 + 1] = v * 2600; pos[i * 3 + 2] = r * Math.sin(th) * 2600; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  }
  function scaleUV(geo, su, sv, ou = 0, ov = 0) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su + ou, uv.getY(i) * sv + ov); return geo; }
  function canvasTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  /* Facade textures: 8 bays by 8 floors of glazing, and a matching map of lit windows for the evening. */
  function facadeTextures(seed, glassA, glassB) {
    const map = canvasTex(512, 512, (g, w, h) => {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const k = rnd(seed + r * 8 + c); g.fillStyle = k > .5 ? glassA : glassB; g.fillRect(c * 64, r * 64, 64, 64);
        const gr = g.createLinearGradient(0, r * 64, 0, r * 64 + 64); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(c * 64, r * 64, 64, 64);
        g.fillStyle = 'rgba(20,28,36,.75)'; g.fillRect(c * 64, r * 64, 3, 64); g.fillRect(c * 64 + 31, r * 64, 1.5, 64); g.fillRect(c * 64, r * 64 + 56, 64, 8);
      }
    });
    const orm = canvasTex(512, 512, (g) => {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const k = rnd(seed * 3 + r * 8 + c); g.fillStyle = `rgb(0,${Math.round(20 + k * 30)},235)`; g.fillRect(c * 64, r * 64, 64, 64);
        g.fillStyle = 'rgb(0,150,60)'; g.fillRect(c * 64, r * 64, 3, 64); g.fillRect(c * 64 + 31, r * 64, 1.5, 64); g.fillRect(c * 64, r * 64 + 56, 64, 8);
      }
    }, false);
    const emis = canvasTex(512, 512, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { const k = rnd(seed * 7 + r * 16 + c);
        if (k < .42) { g.fillStyle = k < .1 ? '#fff1d6' : k < .3 ? '#ffcf8a' : '#ffb869'; g.globalAlpha = .55 + k; g.fillRect(c * 32 + 4, r * 64 + 6, 25, 48); } }
      g.globalAlpha = 1;
    });
    return { map, emis, orm };
  }

  function dispose() { ac.abort(); labels.forEach(l => l.el.remove()); labels.length = 0; fx.dispose(); renderer.dispose(); }
  return Object.assign(ctx, { THREE, V3, MU, C, REDUCED, canvas, renderer, camera, raycaster, resize, orbit, orbitTo, orbitStep, walk, yawTo, walkFly, walkStep,
    handlers, pick, labels, addLabel, clearLabels, labelGroups, labelStep, SUN, tmpC, tmpV, computeSun, makeSky, makeStars, scaleUV, canvasTex, facadeTextures, on, dispose, fx, blocked: () => false });
}
