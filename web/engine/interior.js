/* Interior scene: a residence built from its layout, furnished, lit and set at its real height. */
import { LAYOUTS, PALETTES, FLOORS_OPT, KITCHEN_OPT, ACCENT_OPT } from '@/data/altaira';
import { floorY, rnd } from '@/lib/units';
import { makeModels } from './models';

export function makeInterior(ctx) {
  const { THREE, V3, C, SUN, tmpC, tmpV, makeSky, makeStars, canvasTex, addLabel, clearLabels, fx } = ctx, S = ctx.st;
  const CELL = .5, WH = 2.9, BALC = 1.8;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x000000, 500, 3000);
  const sky = makeSky(), stars = makeStars(); sky.userData.noAO = true; scene.add(sky, stars);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb0a898, .7), amb = new THREE.AmbientLight(0xffffff, .2); scene.add(hemi, amb);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(fx.q.shadow, fx.q.shadow);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 110 }); sun.shadow.bias = -.001; sun.shadow.normalBias = .05; sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);

  /* Outside the windows: water or city far below, a skyline ring and clouds, all placed for the level's height. */
  const world = new THREE.Group(); scene.add(world);
  const worldMats = [], wm = (hex, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .9, envMapIntensity: .4 }, o)); m.userData.base = C(hex); worldMats.push(m); return m; };
  const ripples = fx.normalTex(256, 6, 4, 3, 5); ripples.repeat.set(230, 230);
  const half = (a0, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(14000, 48, a0, Math.PI), mat); m.rotation.x = -Math.PI / 2; m.userData.noAO = true; world.add(m); return m; };
  half(Math.PI, wm('#4a7f92', { roughness: .12, metalness: .6, normalMap: ripples, normalScale: new THREE.Vector2(1.2, 1.2), envMapIntensity: 1.1 })); half(0, wm('#a9a48f'));
  const prom = new THREE.Mesh(new THREE.BoxGeometry(900, .6, 60), wm('#d6cdbb')); prom.position.set(0, .3, 42); world.add(prom);
  const parkM = new THREE.Mesh(new THREE.BoxGeometry(330, .6, 230), wm('#63834d')); parkM.position.set(0, .3, -185); world.add(parkM);
  const clouds = fx.makeClouds(); world.add(clouds);
  /* Dollhouse and plan views sit the home on a soft studio disc instead of hanging it over the city. */
  const stageTex = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const stage = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: C('#8f8a82'), map: stageTex, transparent: true, roughness: .95, envMapIntensity: .3, depthWrite: false }));
  stage.rotation.x = -Math.PI / 2; stage.receiveShadow = true; stage.renderOrder = -3; stage.userData.noAO = true; scene.add(stage);
  function skyline(seed, tall, lights) {
    return canvasTex(2048, 512, (g, w, h) => {
      for (let i = 0; i < 64; i++) {
        const x = rnd(seed + i * 4) * w, bw = 26 + rnd(seed + i * 4 + 1) * 58, bh = (tall ? 90 : 50) + Math.pow(rnd(seed + i * 4 + 2), tall ? 1.3 : 2) * (tall ? 400 : 300), k = rnd(seed + i * 4 + 3);
        if (!lights) { const l = 52 + k * 26; g.fillStyle = `hsl(${205 + k * 25},${14 + k * 12}%,${l}%)`; g.fillRect(x, h - bh, bw, bh);
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, h - bh, bw * .35, bh); g.fillStyle = 'rgba(20,30,45,.16)'; for (let y = h - bh + 6; y < h; y += 9) g.fillRect(x, y, bw, 3); }
        else for (let y = h - bh + 6; y < h - 4; y += 9) for (let xx = x + 3; xx < x + bw - 3; xx += 7) { const r = rnd(seed + i * 131 + y * 17 + xx); if (r < .3) { g.fillStyle = r < .08 ? '#fff3dc' : '#ffc98a'; g.fillRect(xx, y, 3.4, 4); } }
      }
      if (!lights) { const gr = g.createLinearGradient(0, h - 120, 0, h); gr.addColorStop(0, 'rgba(210,222,232,0)'); gr.addColorStop(1, 'rgba(210,222,232,.5)'); g.fillStyle = gr; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, h - 120, w, 120); }
    });
  }
  const ringMats = [], glowMats = [];
  [[-Math.PI / 2, 101, true], [Math.PI / 2, 207, false]].forEach(([a0, seed, tall]) => {
    const geo = new THREE.CylinderGeometry(950, 950, 330, 48, 1, true, a0, Math.PI);
    const m1 = new THREE.MeshBasicMaterial({ map: skyline(seed, tall, false), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false });
    const m2 = new THREE.MeshBasicMaterial({ map: skyline(seed, tall, true), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const a = new THREE.Mesh(geo, m1), b = new THREE.Mesh(geo, m2); a.position.y = b.position.y = 165; a.renderOrder = -5; b.renderOrder = -4; a.userData.noAO = b.userData.noAO = true; world.add(a, b); ringMats.push(m1); glowMats.push(m2);
  });

  /* Surface textures, all generated here so the project ships no image files. */
  const sm = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .85, metalness: 0, envMapIntensity: .55 }, o));
  const plankTex = canvasTex(512, 512, (g) => { for (let r = 0; r < 8; r++) { let x = -rnd(r * 3) * 200; while (x < 512) { const len = 150 + rnd(r * 31 + x) * 160, l = 222 + rnd(r * 17 + x * 3) * 18; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(x, r * 64, len, 64);
      g.strokeStyle = 'rgba(0,0,0,.05)'; for (let k = 0; k < 6; k++) { g.beginPath(); const y = r * 64 + 6 + rnd(x + k * 7 + r) * 52; g.moveTo(x, y); g.bezierCurveTo(x + len * .3, y + (rnd(k + x) - .5) * 8, x + len * .7, y + (rnd(k * 3 + x) - .5) * 8, x + len, y + (rnd(k * 5 + x) - .5) * 5); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x, r * 64, 1.5, 64); x += len; } g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, r * 64, 512, 1.5); } });
  const marbleTex = canvasTex(512, 512, (g) => { g.fillStyle = '#f6f4f0'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.2;
    for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(120,125,130,${.06 + rnd(i) * .2})`; g.lineWidth = .6 + rnd(i * 7) * 1.6; g.beginPath(); let x = rnd(i * 3) * 512, y = rnd(i * 5) * 512; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd(i * 11 + k) - .3) * 90; y += (rnd(i * 13 + k) - .5) * 70; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(90,90,90,.24)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - .5, 0, 1.5, 512); g.fillRect(0, i * 128 - .5, 512, 1.5); } });
  const tileTex = canvasTex(256, 256, (g) => { g.fillStyle = '#e9e7e2'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(80,80,80,.3)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1, 0, 2, 256); g.fillRect(0, i * 64 - 1, 256, 2); } });
  const rugTex = canvasTex(256, 256, (g) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 4) { g.fillStyle = `rgba(0,0,0,${.03 + rnd(y) * .06})`; g.fillRect(0, y, 256, 2); }
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 5; g.strokeRect(14, 14, 228, 228); g.lineWidth = 1.5; g.strokeRect(24, 24, 208, 208); }); rugTex.wrapS = rugTex.wrapT = THREE.ClampToEdgeWrapping;
  const grainTex = canvasTex(256, 256, (g) => { g.fillStyle = '#efefef'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${.02 + rnd(i * 3) * .07})`; g.lineWidth = .5 + rnd(i * 5) * 1.6; const x = rnd(i * 7) * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (rnd(i) - .5) * 14, 85, x + (rnd(i * 2) - .5) * 14, 170, x + (rnd(i * 9) - .5) * 8, 256); g.stroke(); } });
  const weave = fx.heightTex(128, 32, 2, 5); weave.repeat.set(5, 5);
  const plaster = fx.heightTex(256, 24, 3, 11); plaster.repeat.set(3, 2);
  const PAINT = ['#d9cdb8', '#2f6f7e', '#b5654a', '#2b3654', '#c9a227', '#e9e3d6', '#7d8c79'];
  const artTex = seed => canvasTex(256, 192, (g) => { g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 256, 192);
    for (let i = 0; i < 7; i++) { g.fillStyle = PAINT[Math.floor(rnd(seed * 9 + i) * PAINT.length)]; g.globalAlpha = .75 + rnd(seed + i) * .25; const x = rnd(seed * 3 + i) * 220, y = rnd(seed * 5 + i) * 150, r = 22 + rnd(seed * 7 + i) * 60;
      if (i % 3 === 0) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } else if (i % 3 === 1) g.fillRect(x - r, y - r * .4, r * 2, r * .9); else { g.beginPath(); g.arc(x, y + 60, r * 1.6, Math.PI, 0); g.fill(); } }
    g.globalAlpha = 1; });

  /* Materials. Finishes recolour these in place. */
  const M = {
    wall: sm('#efe7da', { bumpMap: plaster, bumpScale: .003, roughness: .92 }), floor: sm('#c69c6d', { map: plankTex, bumpMap: plankTex, bumpScale: .0012, roughness: .42, envMapIntensity: .8 }),
    tile: sm('#dedad2', { map: tileTex, bumpMap: tileTex, bumpScale: .002, roughness: .22, envMapIntensity: .9 }), ceil: sm('#f7f5f0', { roughness: .95 }), skirt: sm('#f6f3ec', { roughness: .5 }),
    frame: sm('#565b61', { roughness: .4, metalness: .55 }), glass: new THREE.MeshStandardMaterial({ color: C('#d9eef3'), transparent: true, opacity: .13, roughness: .03, metalness: .9, envMapIntensity: 1.6, depthWrite: false }),
    wood: sm('#a67c52', { roughness: .5, map: grainTex }), fabric: sm('#d9d0c1', { roughness: 1, bumpMap: weave, bumpScale: .004, envMapIntensity: .3 }), accent: sm('#b5654a', { roughness: 1, bumpMap: weave, bumpScale: .004, envMapIntensity: .3 }),
    rug: sm('#d8b3a6', { roughness: 1, map: rugTex, bumpMap: weave, bumpScale: .006, envMapIntensity: .2 }), linen: sm('#f4f1ea', { roughness: 1, bumpMap: weave, bumpScale: .003, envMapIntensity: .3 }),
    kitchen: sm('#d9cdb8', { roughness: .32, envMapIntensity: .7 }), counter: sm('#f3efe9', { roughness: .14, envMapIntensity: 1 }), metal: sm('#b08d57', { roughness: .26, metalness: 1, envMapIntensity: 1.3 }),
    white: sm('#fbfaf7', { roughness: .1, envMapIntensity: .9 }), dark: sm('#141618', { roughness: .1, metalness: .6, envMapIntensity: 1.2 }), plant: sm('#3f6f3a', { roughness: .6 }), pot: sm('#8b8378', { roughness: .7 }),
    mirror: sm('#c3ccd0', { roughness: .04, metalness: 1, envMapIntensity: 1 }), water: sm('#8fd0dd', { roughness: .03, metalness: .3 }), deck: sm('#9c8468', { roughness: .7, map: plankTex, bumpMap: plankTex, bumpScale: .004 }), slab: sm('#cfcbc3'),
    lamp: new THREE.MeshStandardMaterial({ color: C('#fff1d6'), emissive: C('#ffcf8a'), emissiveIntensity: .2 }), spot: new THREE.MeshBasicMaterial({ color: 0xfff0d2 }),
    door: sm('#8a6a4c', { roughness: .45, map: grainTex }), sheer: sm('#f7f3ea', { transparent: true, opacity: .5, side: THREE.DoubleSide, roughness: 1, depthWrite: false, envMapIntensity: .2 }),
    art: [1, 2, 3, 4].map(i => sm('#ffffff', { map: artTex(i * 17), roughness: .8 }))
  };
  function applyFinish() {
    const p = PALETTES[S.finish.palette], fl = S.finish.floor || p.floor, ki = S.finish.kitchen || p.kitchen, ac = S.finish.accent || p.accent, marble = fl === 'marble';
    M.wall.color.copy(C(p.wall)); M.floor.color.copy(C(FLOORS_OPT[fl][1])); M.floor.map = marble ? marbleTex : plankTex; M.floor.bumpMap = marble ? null : plankTex; M.floor.roughness = marble ? .12 : .42; M.floor.envMapIntensity = marble ? 1.1 : .8; M.floor.needsUpdate = true;
    M.kitchen.color.copy(C(KITCHEN_OPT[ki][1])); M.accent.color.copy(C(ACCENT_OPT[ac][1])); M.rug.color.copy(new THREE.Color(ACCENT_OPT[ac][1]).lerp(new THREE.Color('#f1ece4'), .55));
    M.metal.color.copy(C(p.metal)); M.fabric.color.copy(C(p.fabric)); M.wood.color.copy(C(p.wood)); M.counter.color.copy(C(p.counter)); M.door.color.copy(new THREE.Color(p.wood).lerp(new THREE.Color('#ffffff'), .12));
    if (furn) variantNames().forEach(v => models.setVariant(furn, v));
  }

  /* Artist-made models replace the code-built sofa, accent chair, plants and table flowers on laptops. Phones keep the lighter built-in pieces. */
  const models = makeModels(); let buildId = 0;
  const SWAP = { sofa: ['/models/GlamVelvetSofa.glb', o => ({ width: Math.min(o.len || 2.2, 2.6), back: true })], armchair: ['/models/SheenChair.glb', () => ({ height: .8 })],
    plant: ['/models/DiffuseTransmissionPlant.glb', () => ({ height: 1.25 })], flowers: ['/models/GlassVaseFlowers.glb', () => ({ height: .34, maxScale: 3 })] };
  const variantNames = () => { const ac = S.finish.accent || PALETTES[S.finish.palette].accent, pal = S.finish.palette;
    return [ac === 'blush' ? 'Pale Pink' : ac === 'ink' ? 'Navy' : pal === 'tide' ? 'Gray' : pal === 'basalt' ? 'Black' : 'Champagne', ac === 'teal' || ac === 'ink' ? 'Peacock Velvet' : 'Mango Velvet']; };
  function upgrade(kind, g, o) {
    const sw = SWAP[kind]; if (!sw || fx.q.low) return; const id = buildId;
    models.load(sw[0]).then(e => { if (id !== buildId) return; const inst = models.instance(e, sw[1](o || {})); g.children.forEach(c => { c.visible = false; }); g.add(inst); variantNames().forEach(v => models.setVariant(inst, v)); })
      .catch(() => { /* keep the built-in piece if the model cannot load */ });
  }
  let root = null, furn = null, walls = [], floorMeshes = [], roomLights = [], ceiling = null, L = null, unit = null, views = [], env = null, time = 0;
  const put = (parent, geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const B = (parent, w, h, d, mat, x, y0, z, shadow = true) => put(parent, new THREE.BoxGeometry(w, h, d), mat, x, y0 + h / 2, z, shadow);
  const R = (parent, w, h, d, mat, x, y0, z, r = .05) => put(parent, fx.rbox(w, h, d, r), mat, x, y0 + h / 2, z);
  const Cy = (parent, r, h, mat, x, y0, z, r2) => put(parent, new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, 24), mat, x, y0 + h / 2, z);
  const leafGeo = new THREE.IcosahedronGeometry(1, 1), ballGeo = new THREE.SphereGeometry(1, 14, 10);
  const chair = (g, x, z, rot) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c);
    R(c, .46, .08, .46, M.fabric, 0, .4, 0, .03); const b = R(c, .46, .46, .07, M.fabric, 0, .46, -.21, .03); b.rotation.x = -.1;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, k]) => Cy(c, .014, .4, M.wood, a * .19, 0, k * .19, .02)); };
  const framed = (g, w, h, y, i) => { B(g, w + .06, h + .06, .03, M.frame, 0, y, .02, false); B(g, w, h, .012, M.art[i % 4], 0, y + .03, .04, false); };
  const greenery = (g, x, y, z, n, s) => { for (let k = 0; k < n; k++) { const a = k * 2.4, t = .35 + (k / n) * .95, len = s * (.34 - k / n * .12), m = put(g, leafGeo, M.plant, x + Math.cos(t) * Math.cos(a) * len, y + k / n * s * .45 + Math.sin(t) * len, z + Math.cos(t) * Math.sin(a) * len); m.scale.set(len, len * .1, len * .36); m.rotation.set(0, -a, t); } };

  /* Furniture. Wall pieces are placed by the point on the wall they back onto; free pieces by their centre. */
  const ROT = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 }, FREE = { dining: 1, rug: 1, coffee: 1, island: 1, tub: 1, shower: 1, plant: 1, armchair: 1, washer: 1 };
  let artN = 0;
  const MAKE = {
    bed(g, o) { const w = o.w || 1.8;
      R(g, w + .5, 1.2, .1, M.fabric, 0, 0, .05, .04); R(g, w, .26, 2.06, M.wood, 0, .04, 1.1, .03); R(g, w - .04, .24, 2, M.linen, 0, .3, 1.1, .08); R(g, w + .06, .12, 1.4, M.linen, 0, .49, 1.42, .06); R(g, w + .1, .13, .5, M.accent, 0, .5, 1.8, .06);
      [-1, 1].forEach(s => { R(g, w * .42, .16, .42, M.white, s * w * .24, .58, .3, .08).rotation.x = -.5; R(g, .38, .13, .38, M.accent, s * w * .2, .56, .62, .06).rotation.x = -.7;
        R(g, .46, .46, .4, M.wood, s * (w / 2 + .32), 0, .27, .02); Cy(g, .07, .02, M.metal, s * (w / 2 + .32), .46, .27); Cy(g, .012, .24, M.metal, s * (w / 2 + .32), .48, .27); Cy(g, .14, .17, M.lamp, s * (w / 2 + .32), .7, .27, .09); });
      framed(g, Math.min(1.3, w - .5), .62, 1.5, artN++); },
    wardrobe(g, o) { const l = o.len || 2; B(g, l, 2.34, .6, M.wood, 0, .06, .3); for (let x = -l / 2 + .6; x < l / 2 - .05; x += .6) { B(g, .012, 2.3, .012, M.dark, x, .08, .606, false); B(g, .014, .5, .02, M.metal, x - .05, 1, .612, false); } B(g, l - .04, .06, .54, M.dark, 0, 0, .29, false); },
    sofa(g, o) { const l = o.len || 2.2, n = Math.max(2, Math.round(l / .85)), cw = (l - .44) / n;
      B(g, l - .16, .08, .8, M.dark, 0, 0, .48, false); R(g, l, .3, .95, M.fabric, 0, .08, .475, .06); R(g, l, .6, .16, M.fabric, 0, .08, .08, .06);
      for (let i = 0; i < n; i++) { const x = -l / 2 + .22 + cw * (i + .5); R(g, cw - .02, .16, .7, M.fabric, x, .36, .56, .06); R(g, cw - .02, .42, .2, M.fabric, x, .5, .22, .08).rotation.x = -.14; }
      [-1, 1].forEach(s => R(g, .22, .54, .95, M.fabric, s * (l / 2 - .11), .08, .475, .07));
      R(g, .42, .42, .13, M.accent, -l / 2 + .48, .5, .4, .06).rotation.set(-.3, .25, 0); R(g, .4, .4, .13, M.linen, l / 2 - .48, .5, .4, .06).rotation.set(-.3, -.2, 0); },
    tv(g, o) { const l = o.len || 2; R(g, l, .36, .42, M.wood, 0, .14, .21, .02); B(g, l - .3, .14, .36, M.dark, 0, 0, .2, false); B(g, Math.min(1.7, l - .3), .94, .035, M.dark, 0, 1.0, .03, false); R(g, .8, .07, .09, M.dark, 0, .5, .2, .02); Cy(g, .07, .22, M.white, -l / 2 + .25, .5, .2, .05); },
    console(g) { R(g, 1.2, .05, .32, M.wood, 0, .8, .16, .015); B(g, .04, .8, .28, M.metal, -.55, 0, .16); B(g, .04, .8, .28, M.metal, .55, 0, .16); Cy(g, .42, .02, M.mirror, 0, 1.12, .02).rotation.x = Math.PI / 2; Cy(g, .1, .26, M.accent, .32, .85, .16, .06); greenery(g, .32, 1.1, .16, 5, .5); R(g, .26, .04, .18, M.linen, -.25, .85, .16, .01); },
    kitchen(g, o) { const l = o.len || 3;
      B(g, l, .1, .56, M.dark, 0, 0, .28, false); B(g, l, .78, .62, M.kitchen, 0, .1, .31); R(g, l + .02, .04, .66, M.counter, 0, .88, .33, .012); B(g, l, .58, .02, M.counter, 0, .92, .012, false);
      B(g, l - .72, .72, .36, M.kitchen, .36, 1.5, .18); B(g, l - .82, .015, .03, M.lamp, .36, 1.485, .32, false);
      for (let x = -l / 2 + .72; x < l / 2 - .1; x += .6) { B(g, .008, .76, .008, M.dark, x, .11, .622, false); B(g, .008, .7, .008, M.dark, x, 1.51, .362, false); }
      B(g, l - .72, .012, .008, M.dark, .36, .74, .622, false);
      B(g, .72, 2.22, .69, M.kitchen, -l / 2 + .36, 0, .345); B(g, .56, .46, .012, M.dark, -l / 2 + .36, 1.02, .696, false); B(g, .56, .34, .012, M.dark, -l / 2 + .36, 1.56, .696, false); B(g, .5, .014, .02, M.metal, -l / 2 + .36, 1.5, .71, false);
      B(g, .62, .008, .5, M.dark, l / 2 - .6, .922, .33, false); [[-.14, -.11], [.14, -.11], [-.14, .11], [.14, .11]].forEach(([a, b]) => Cy(g, .085, .006, M.frame, l / 2 - .6 + a, .927, .33 + b));
      B(g, .52, .01, .4, M.frame, 0, .921, .34, false); Cy(g, .016, .3, M.metal, 0, .92, .12); const sp = Cy(g, .013, .18, M.metal, 0, 1.2, .2); sp.rotation.x = Math.PI / 2; sp.position.y = 1.21;
      Cy(g, .05, .2, M.white, l / 2 - 1.2, .92, .2, .04); Cy(g, .1, .07, M.white, l / 2 - 1.45, .92, .3, .13); },
    island(g, o) { const l = o.len || 2.2; B(g, l - .06, .1, .8, M.dark, 0, 0, 0, false); B(g, l, .78, .9, M.kitchen, 0, .1, 0); R(g, l + .14, .06, 1.04, M.counter, 0, .88, 0, .015);
      for (let i = 0; i < Math.floor(l / .75); i++) { const x = -l / 2 + .5 + i * .75; Cy(g, .02, .64, M.metal, x, 0, .82); Cy(g, .16, .012, M.metal, x, 0, .82); R(g, .36, .07, .36, M.fabric, x, .64, .82, .03); }
      Cy(g, .1, .08, M.white, l * .22, .94, 0, .17); [[0, 0], [.07, .03], [-.05, .06]].forEach(([a, b], i) => { const f = put(g, ballGeo, i ? M.accent : M.plant, l * .22 + a, 1.03, b); f.scale.setScalar(.045); });
      [-1, 1].forEach(s => { Cy(g, .006, 1.2, M.dark, s * l * .22, 1.7, 0); Cy(g, .11, .26, M.lamp, s * l * .22, 1.46, 0, .05); }); },
    dining(g, o) {
      if (o.round) { Cy(g, .52, .04, M.wood, 0, .72, 0); Cy(g, .04, .7, M.metal, 0, .02, 0); Cy(g, .22, .02, M.metal, 0, 0, 0); chair(g, -.78, 0, Math.PI / 2); chair(g, .78, 0, -Math.PI / 2); }
      else { const l = o.len || 1.8, n = (o.seats || 4) / 2; R(g, l, .05, .95, M.wood, 0, .71, 0, .02); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => Cy(g, .022, .71, M.wood, a * (l / 2 - .12), 0, b * .38, .034));
        for (let i = 0; i < n; i++) { const x = -l / 2 + (i + .5) * l / n; chair(g, x, -.72, 0); chair(g, x, .72, Math.PI); } }
      const deco = new THREE.Group(); deco.position.y = .76; g.add(deco); Cy(deco, .06, .24, M.white, 0, 0, 0, .045); greenery(deco, 0, .24, 0, 6, .55); upgrade('flowers', deco);
      const np = !o.round && (o.len || 1.8) > 2.2 ? 2 : 1; for (let i = 0; i < np; i++) { const x = np === 2 ? (i ? .55 : -.55) : 0; Cy(g, .006, 1.1, M.dark, x, 1.8, 0); Cy(g, .26, .2, M.lamp, x, 1.6, 0, .12); } },
    coffee(g) { R(g, 1.1, .05, .6, M.wood, 0, .34, 0, .02); B(g, .9, .3, .4, M.dark, 0, .04, 0); R(g, .28, .035, .2, M.accent, .26, .39, .02, .008); R(g, .24, .03, .18, M.linen, .27, .425, .03, .008).rotation.y = .3; Cy(g, .07, .05, M.metal, -.3, .39, -.05, .1); },
    rug(g, o) { B(g, o.w || 2.4, .02, o.d || 2.4, M.rug, 0, .004, 0, false); },
    armchair(g) { B(g, .64, .08, .64, M.dark, 0, 0, 0, false); R(g, .8, .28, .8, M.fabric, 0, .08, 0, .07); R(g, .6, .14, .6, M.fabric, 0, .34, .04, .06); R(g, .8, .5, .2, M.fabric, 0, .3, -.3, .08).rotation.x = -.16; [-1, 1].forEach(s => R(g, .16, .44, .76, M.fabric, s * .33, .1, .02, .07)); R(g, .36, .32, .12, M.accent, 0, .46, -.16, .05).rotation.x = -.25; },
    desk(g) { R(g, 1.6, .04, .68, M.wood, 0, .73, .36, .012); B(g, .04, .73, .6, M.metal, -.76, 0, .36); B(g, .04, .73, .6, M.metal, .76, 0, .36); B(g, .62, .36, .02, M.dark, 0, .9, .2, false); Cy(g, .1, .012, M.dark, 0, .77, .2); Cy(g, .015, .13, M.dark, 0, .78, .2);
      B(g, .42, .012, .15, M.dark, 0, .775, .46, false); Cy(g, .06, .02, M.metal, .6, .77, .2); Cy(g, .01, .34, M.metal, .6, .79, .2); Cy(g, .09, .1, M.lamp, .6, 1.1, .24, .05); chair(g, 0, 1.05, Math.PI); R(g, .2, .04, .28, M.accent, -.55, .77, .4, .008); },
    shelf(g, o) { const l = o.len || 2; B(g, l, 2.1, .34, M.wood, 0, 0, .17); let k = 0;
      for (let y = .1; y < 1.9; y += .42) { B(g, l - .08, .36, .26, M.dark, 0, y, .215, false); let x = -l / 2 + .1; while (x < l / 2 - .2) { const bw = .03 + rnd(k * 7 + l) * .045, bh = .2 + rnd(k * 11 + l) * .13, r = rnd(k * 13 + l); k++;
        if (r > .82) { x += .14; continue; } B(g, bw, bh, .19, [M.accent, M.linen, M.kitchen, M.fabric, M.pot][Math.floor(r * 6) % 5], x + bw / 2, y + .005, .26, false); x += bw + .004; } } },
    vanity(g, o) { const l = o.len || 1.4; B(g, l, .46, .5, M.wood, 0, .36, .25); R(g, l + .02, .04, .52, M.counter, 0, .82, .26, .012); const n = l > 1.9 ? 2 : 1;
      for (let i = 0; i < n; i++) { const x = n === 2 ? (i ? .5 : -.5) : 0; R(g, .46, .12, .32, M.white, x, .86, .28, .05); Cy(g, .014, .2, M.metal, x, .86, .07); const sp = Cy(g, .011, .12, M.metal, x, 1.05, .12); sp.rotation.x = Math.PI / 2; sp.position.y = 1.055; }
      B(g, l - .04, 1.0, .015, M.lamp, 0, 1.09, .012, false); B(g, l - .1, .94, .02, M.mirror, 0, 1.12, .022, false); R(g, .3, .07, .2, M.linen, l / 2 - .22, .86, .3, .02); Cy(g, .03, .14, M.accent, -l / 2 + .14, .86, .3); },
    wc(g) { R(g, .38, .3, .54, M.white, 0, .12, .28, .1); R(g, .38, .03, .46, M.white, 0, .42, .31, .012); B(g, .24, .15, .012, M.metal, 0, 1.0, .008, false); Cy(g, .05, .12, M.white, .32, .7, .06).rotation.z = Math.PI / 2; },
    tub(g) { R(g, 1.75, .56, .82, M.white, 0, 0, 0, .2); B(g, 1.5, .02, .58, M.water, 0, .548, 0, false); Cy(g, .02, .62, M.metal, -.7, 0, .52); const sp = Cy(g, .016, .2, M.metal, -.7, .6, .44); sp.rotation.x = Math.PI / 2; sp.position.y = .62; R(g, .34, .05, .22, M.linen, .5, .56, 0, .015); },
    shower(g) { R(g, .92, .05, .92, M.white, 0, 0, 0, .02); [B(g, .92, 2.05, .012, M.glass, 0, .05, .45, false), B(g, .012, 2.05, .92, M.glass, -.45, .05, 0, false)].forEach(p => { p.renderOrder = 3; p.userData.noAO = true; });
      Cy(g, .12, .015, M.metal, .22, 2.1, -.22); Cy(g, .012, .3, M.metal, .22, 2.11, -.22); Cy(g, .012, 1.1, M.metal, .4, .9, -.4); },
    plant(g) { Cy(g, .19, .42, M.pot, 0, 0, 0, .26); Cy(g, .235, .012, M.dark, 0, .416, 0); Cy(g, .018, .5, M.wood, 0, .4, 0); greenery(g, 0, .55, 0, 18, 1.5); },
    washer(g) { R(g, .6, .86, .6, M.white, 0, 0, 0, .02); Cy(g, .18, .02, M.dark, 0, .4, .31).rotation.x = Math.PI / 2; },
    lounger(g) { B(g, .5, .2, 1.3, M.dark, 0, 0, 0, false); R(g, .66, .12, 1.5, M.linen, 0, .2, 0, .05); R(g, .66, .1, .62, M.linen, 0, .34, -.6, .05).rotation.x = .85; R(g, .4, .1, .3, M.accent, 0, .34, -.3, .04).rotation.x = .5; }
  };
  /* Outer walls are thicker than partitions, so pieces backing onto them stand further from the wall line. Otherwise mirrors and frames sink into the wall and flicker. */
  function placeItem(kind, x, z, dir = 'n', o = {}) { const outer = x < .01 || z < .01 || x > L.w - .01 || z > L.d - .01; const g = new THREE.Group(), r = ROT[dir], off = FREE[kind] ? 0 : outer ? .118 : .068; g.position.set(x + Math.sin(r) * off, 0, z + Math.cos(r) * off); g.rotation.y = r; MAKE[kind](g, o); furn.add(g); upgrade(kind, g, o); }

  const drape = (() => { const geo = new THREE.PlaneGeometry(.8, 2.52, 20, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 44) * .035); geo.computeVertexNormals(); return geo; })();
  const spotGeo = new THREE.CircleGeometry(.055, 14);

  function build(u) {
    if (root) { root.traverse(o => { if (o.geometry && !o.userData.shared && o.geometry !== drape && o.geometry !== spotGeo && o.geometry !== leafGeo && o.geometry !== ballGeo) o.geometry.dispose(); }); scene.remove(root); }
    buildId++; clearLabels('rooms'); unit = u; L = LAYOUTS[u.type]; walls = []; floorMeshes = []; roomLights = []; views = []; artN = u.floor;
    root = new THREE.Group(); furn = new THREE.Group(); const shell = new THREE.Group(); root.add(shell, furn); scene.add(root);
    const W = L.w, D = L.d, gw = W / CELL, gd = D / CELL, grid = new Int16Array(gw * gd).fill(-1);
    const rooms = L.rooms.map(r => ({ id: r[0], name: r[1], kind: r[2], x0: r[3], z0: r[4], x1: r[5], z1: r[6], view: r[7] }));
    rooms.forEach((r, i) => { for (let j = r.z0 / CELL; j < r.z1 / CELL; j++) for (let k = r.x0 / CELL; k < r.x1 / CELL; k++) grid[j * gw + k] = i; });
    const cell = (i, j) => (i < 0 || j < 0 || i >= gw || j >= gd) ? -1 : grid[j * gw + i];
    /* seg: one straight piece of wall, glass or trim. o is 'v' (runs along z at x = p) or 'h' (runs along x at z = p). off shifts it sideways. */
    const seg = (o, p, a, b, y0, y1, th, mat, coll, shadow = true, off = 0) => { if (b - a < .01) return null; const q = p + off;
      const m = B(shell, o === 'v' ? th : b - a, y1 - y0, o === 'v' ? b - a : th, mat, o === 'v' ? q : (a + b) / 2, y0, o === 'v' ? (a + b) / 2 : q, shadow);
      if (coll) walls.push(o === 'v' ? { x0: p - th / 2, x1: p + th / 2, z0: a, z1: b } : { x0: a, x1: b, z0: p - th / 2, z1: p + th / 2 }); return m; };
    /* solid: a full-height wall piece with a skirting board on each side that faces a room (sides: -1, 1 or 0 for both). */
    const solid = (o, p, a, b, th, sides) => { if (b - a < .01) return; seg(o, p, a, b, 0, WH, th, M.wall, true);
      (sides ? [sides] : [-1, 1]).forEach(s => { const k = seg(o, p, a, b, 0, .09, .016, M.skirt, false, false, s * (th / 2 + .008)); if (k) k.receiveShadow = true; }); };
    const runs = [];
    const scan = (o, n1, n2, pair) => { for (let i = 0; i <= n1; i++) { let key = null, start = 0; for (let j = 0; j <= n2; j++) { const pr = j < n2 ? pair(i, j) : null, k = pr && pr[0] !== pr[1] ? pr[0] + '|' + pr[1] : null;
      if (k !== key) { if (key) runs.push({ o, p: i * CELL, a: start * CELL, b: j * CELL, ids: key.split('|').map(Number) }); key = k; start = j; } } } };
    scan('v', gw, gd, (i, j) => [cell(i - 1, j), cell(i, j)]); scan('h', gd, gw, (j, i) => [cell(i, j - 1), cell(i, j)]);
    runs.forEach(run => {
      const { o, p, a, b } = run, [A, Bi] = run.ids, ra = rooms[A], rb = rooms[Bi], ext = A < 0 || Bi < 0, room = ra || rb, th = ext ? .22 : .12, e = th / 2;
      if (!ext) {
        const d = L.doors.find(d => (d.a === ra.id && d.b === rb.id) || (d.a === rb.id && d.b === ra.id));
        if (!d) return solid(o, p, a - e, b + e, th, 0);
        const w = d.open ? b - a - .3 : .9, c = d.open ? (a + b) / 2 : d.at, top = d.open ? 2.55 : 2.15;
        solid(o, p, a - e, c - w / 2, th, 0); solid(o, p, c + w / 2, b + e, th, 0); seg(o, p, c - w / 2, c + w / 2, top, WH, th, M.wall, false);
        if (!d.open) {
          [seg(o, p, c - w / 2 - .04, c - w / 2 + .012, 0, top, th + .04, M.frame, false), seg(o, p, c + w / 2 - .012, c + w / 2 + .04, 0, top, th + .04, M.frame, false)].forEach(m => { m.receiveShadow = false; m.castShadow = false; });
          /* A sliding door, shown open beside its opening, on a top rail. */
          const dir = b - (c + w / 2) >= w + .08 ? 1 : c - w / 2 - a >= w + .08 ? -1 : 0;
          if (dir) { const lc = c + dir * (w + .03); seg(o, p, lc - w / 2 - .03, lc + w / 2 + .03, .02, 2.13, .04, M.door, false, true, -(e + .03));
            seg(o, p, Math.min(c, lc) - w / 2 - .06, Math.max(c, lc) + w / 2 + .06, 2.13, 2.19, .05, M.frame, false, false, -(e + .03));
            seg(o, p, lc - dir * (w / 2 - .06) - .008, lc - dir * (w / 2 - .06) + .008, .92, 1.2, .014, M.metal, false, false, -(e + .056)); }
        }
        return;
      }
      const side = o === 'v' ? (A < 0 ? 'W' : 'E') : (A < 0 ? 'N' : 'S'), inside = A < 0 ? 1 : -1;
      if (L.facades.includes(side) && /living|bed|study/.test(room.kind)) {
        const slide = side === 'S' && room.kind === 'living', c = (a + b) / 2, sw = 1.9;
        solid(o, p, a - e, a + .25, th, inside); solid(o, p, b - .25, b + e, th, inside); seg(o, p, a + .25, b - .25, 2.62, WH, th, M.wall, false);
        (slide ? [[a + .25, c - sw / 2], [c + sw / 2, b - .25]] : [[a + .25, b - .25]]).forEach(([s, t]) => {
          const gl = seg(o, p, s, t, .06, 2.62, .03, M.glass, true, false); if (gl) { gl.renderOrder = 2; gl.userData.noAO = true; } seg(o, p, s, t, 0, .06, .09, M.frame, false);
          const n = Math.max(1, Math.ceil((t - s) / 1.7)); for (let i = 0; i <= n; i++) { const x = s + (t - s) * i / n; seg(o, p, x - .025, x + .025, .06, 2.62, .09, M.frame, false); } });
        /* Sheer curtains gathered at both ends of the glazing. */
        [a + .7, b - .7].forEach(x => { if (b - a < 2.4) return; const m = put(shell, drape, M.sheer, o === 'v' ? p + inside * .2 : x, 1.33, o === 'v' ? x : p + inside * .2, false); if (o === 'v') m.rotation.y = Math.PI / 2; m.receiveShadow = false; m.userData.noAO = true; m.renderOrder = 3; });
        seg(o, p, a + .25, b - .25, 2.56, 2.6, .03, M.frame, false, false, inside * .2);
        return;
      }
      solid(o, p, a - e, b + e, th, inside);
      if (side === 'N' && room.id === 'hall') { seg(o, p, (a + b) / 2 - .5, (a + b) / 2 + .5, 0, 2.2, .05, M.door, false, false, .12); seg(o, p, (a + b) / 2 + .36, (a + b) / 2 + .39, .95, 1.15, .03, M.metal, false, false, .16); }
    });
    /* Floors, ceiling with downlights, balcony. */
    const spots = [];
    rooms.forEach(r => {
      const w = r.x1 - r.x0, d = r.z1 - r.z0, T = r.kind === 'bath' ? 1.2 : 2.4, geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x0 + uv.getX(i) * w) / T, (r.z0 + uv.getY(i) * d) / T);
      const m = new THREE.Mesh(geo, r.kind === 'bath' ? M.tile : M.floor); m.rotation.x = -Math.PI / 2; m.position.set(r.x0 + w / 2, 0, r.z0 + d / 2); m.receiveShadow = true; shell.add(m); floorMeshes.push(m);
      addLabel('rooms', `${r.name}<small>${w.toFixed(1)} × ${d.toFixed(1)} m</small>`, 'room', [r.x0 + w / 2, 1.2, r.z0 + d / 2]);
      if (/living|bed|study|hall/.test(r.kind)) { const pl = new THREE.PointLight(0xffd9a8, 0, 10, 2); pl.position.set(r.x0 + w / 2, 2.35, r.z0 + d / 2); root.add(pl); roomLights.push(pl); }
      const nx = Math.max(1, Math.round(w / 1.9)), nz = Math.max(1, Math.round(d / 1.9));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) spots.push([r.x0 + (i + .5) * w / nx, r.z0 + (j + .5) * d / nz]);
      if (r.view) views.push({ id: r.id, name: r.name, v: r.view });
    });
    B(shell, W + .44, .3, D + .44, M.slab, W / 2, -.31, D / 2);
    ceiling = B(shell, W + .5, .25, D + .5, M.ceil, W / 2, WH, D / 2); ceiling.visible = false;
    const dl = new THREE.InstancedMesh(spotGeo, M.spot, spots.length), mt = new THREE.Matrix4(), qt = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), one = new V3(1, 1, 1);
    spots.forEach(([x, z], i) => dl.setMatrixAt(i, mt.compose(new V3(x - W / 2, -.13, z - D / 2), qt, one))); dl.userData.noAO = true; dl.frustumCulled = false; ceiling.add(dl);
    const bal = B(shell, W + .44, .3, BALC, M.deck, W / 2, -.3, D + .11 + BALC / 2); floorMeshes.push(bal);
    const rail = (o, p, a, b) => { const g = seg(o, p, a, b, .05, 1.08, .025, M.glass, true, false); g.renderOrder = 2; g.userData.noAO = true; seg(o, p, a, b, 1.08, 1.12, .06, M.frame, false); };
    rail('h', D + .11 + BALC - .05, 0, W); rail('v', .02, D + .11, D + .11 + BALC); rail('v', W - .02, D + .11, D + .11 + BALC);
    addLabel('rooms', `Balcony<small>${W.toFixed(1)} × ${BALC.toFixed(1)} m</small>`, 'room', [W / 2, 1.2, D + 1]);
    const lr = rooms.find(r => r.kind === 'living'), bx = (lr.x0 + lr.x1) / 2;
    views.splice(1, 0, { id: 'balcony', name: 'Balcony', v: [bx, D + 1.0, bx, D + 60, -.16] });
    L.items.forEach(it => placeItem(it[0], it[1], it[2], it[3], it[4]));
    const lg = (x, dir) => { const g = new THREE.Group(); g.position.set(x, 0, D + 1.0); g.rotation.y = dir; MAKE.lounger(g); furn.add(g); };
    lg(bx - 2.6 > .6 ? bx - 2.6 : .7, Math.PI); placeItem('plant', W - .5, D + 1.2); if (W > 9) { lg(bx + 2.6, Math.PI); placeItem('plant', .5, D + 1.2); }
    furn.visible = S.furniture;
    world.position.y = -floorY(u.floor); world.rotation.y = u.face === 'N' ? Math.PI : 0;
    sun.target.position.set(W / 2, 0, D / 2); stage.position.set(W / 2, -.47, D / 2 + .9);
    applyFinish(); applySun(); updateEnv();
  }
  function blocked(x, z) { const r = .27; for (const w of walls) if (x > w.x0 - r && x < w.x1 + r && z > w.z0 - r && z < w.z1 + r) return true; return !L || x < -.5 || x > L.w + .5 || z < -.5 || z > L.d + BALC + .5; }
  const sunDir = () => { const flip = unit && unit.face === 'N' ? -1 : 1; return tmpV.set(SUN.dir.x * flip, SUN.dir.y, SUN.dir.z * flip); };
  function updateEnv() { env = fx.makeEnv(SUN, sunDir().clone(), '#b9b0a2', env); scene.environment = env.texture; }
  function applySun() {
    const d = sunDir();
    const u = sky.material.uniforms; u.top.value.copy(SUN.top); u.bot.value.copy(SUN.bot); u.sunCol.value.copy(SUN.col); u.sunDir.value.copy(d); u.glow.value = SUN.disc;
    scene.fog.color.copy(SUN.bot);
    sun.color.copy(SUN.col); /* Light levels are set so a white wall in full sun lands just above 1.0 and a shaded one near 0.5. Higher than that and the picture washes out. */
    sun.intensity = SUN.I * 1.5; sun.position.copy(d).multiplyScalar(50).add(sun.target.position);
    hemi.intensity = SUN.A * 1.05; hemi.color.copy(SUN.top).lerp(tmpC.set('#ffffff'), .7); amb.intensity = .1 + SUN.A * .28;
    roomLights.forEach(l => l.intensity = SUN.night * 7); M.lamp.emissiveIntensity = .2 + SUN.night * 1.1; M.spot.color.set('#fff0d2').multiplyScalar(.95 + SUN.night * .5); stars.material.opacity = SUN.night;
    ringMats.forEach(m => m.color.set('#262d47').lerp(tmpC.copy(SUN.bot).lerp(new THREE.Color('#ffffff'), .6), 1 - SUN.night * .9)); glowMats.forEach(m => m.opacity = SUN.night);
    worldMats.forEach(m => m.color.copy(m.userData.base).multiplyScalar(1 - SUN.night * .8)); clouds.userData.update(SUN, time);
    stage.material.color.set('#8f8a82').multiplyScalar(1 - SUN.night * .7);
  }
  function tick(dt) { time += dt; ripples.offset.set(time * .002, time * .006); clouds.material.uniforms.t.value = time * .0012; }
  return { scene, build, applySun, applyFinish, updateEnv, tick, blocked, get views() { return views; }, get floorMeshes() { return floorMeshes; }, get L() { return L; },
    furniture: v => { if (furn) furn.visible = v; }, studio: v => { stage.visible = v; world.visible = !v; }, ceilingShadow: v => { if (ceiling) ceiling.visible = v; } };
}
