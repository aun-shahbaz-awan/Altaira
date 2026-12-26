/* Interior scene: a residence built from its layout, furnished, lit and set at its real height. */
import { LAYOUTS, PALETTES, FLOORS_OPT, KITCHEN_OPT, ACCENT_OPT } from '@/data/altaira';
import { floorY, rnd } from '@/lib/units';

export function makeInterior(ctx) {
  const { THREE, V3, C, SUN, tmpC, tmpV, makeSky, makeStars, canvasTex, addLabel, clearLabels } = ctx, S = ctx.st;
  const CELL = .5, WH = 2.9, BALC = 1.8;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x000000, 500, 3000);
  const sky = makeSky(), stars = makeStars(); scene.add(sky, stars);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb0a898, .7), amb = new THREE.AmbientLight(0xffffff, .2); scene.add(hemi, amb);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 5, far: 110 }); sun.shadow.bias = -.001; sun.shadow.normalBias = .05;
  scene.add(sun, sun.target);

  /* Outside the windows: water or city far below, a skyline ring, all placed for the level's height. */
  const world = new THREE.Group(); scene.add(world);
  const worldMats = [], wm = hex => { const m = new THREE.MeshLambertMaterial({ color: C(hex) }); m.userData.base = C(hex); worldMats.push(m); return m; };
  const half = (a0, hex) => { const m = new THREE.Mesh(new THREE.CircleGeometry(14000, 48, a0, Math.PI), wm(hex)); m.rotation.x = -Math.PI / 2; world.add(m); return m; };
  half(Math.PI, '#2f7088'); half(0, '#a9a48f');
  const prom = new THREE.Mesh(new THREE.BoxGeometry(900, .6, 60), wm('#d6cdbb')); prom.position.set(0, .3, 42); world.add(prom);
  const parkM = new THREE.Mesh(new THREE.BoxGeometry(330, .6, 230), wm('#6d8a55')); parkM.position.set(0, .3, -185); world.add(parkM);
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
    const a = new THREE.Mesh(geo, m1), b = new THREE.Mesh(geo, m2); a.position.y = b.position.y = 165; a.renderOrder = -5; b.renderOrder = -4; world.add(a, b); ringMats.push(m1); glowMats.push(m2);
  });

  /* Materials. Finishes recolour these in place. */
  const sm = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .85, metalness: 0 }, o));
  const plankTex = canvasTex(512, 512, (g) => { for (let r = 0; r < 8; r++) { let x = -rnd(r * 3) * 200; while (x < 512) { const len = 150 + rnd(r * 31 + x) * 160, l = 205 + rnd(r * 17 + x * 3) * 40; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(x, r * 64, len, 64);
      g.strokeStyle = 'rgba(0,0,0,.07)'; for (let k = 0; k < 5; k++) { g.beginPath(); const y = r * 64 + 8 + rnd(x + k * 7 + r) * 48; g.moveTo(x, y); g.lineTo(x + len, y + (rnd(k + x) - .5) * 6); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, r * 64, 1.5, 64); x += len; } g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, r * 64, 512, 1.5); } });
  const marbleTex = canvasTex(512, 512, (g) => { g.fillStyle = '#f6f4f0'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,125,130,${.08 + rnd(i) * .22})`; g.beginPath(); let x = rnd(i * 3) * 512, y = rnd(i * 5) * 512; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (rnd(i * 11 + k) - .3) * 90; y += (rnd(i * 13 + k) - .5) * 70; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(90,90,90,.28)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 128 - .5, 0, 1.5, 512); g.fillRect(0, i * 128 - .5, 512, 1.5); } });
  const tileTex = canvasTex(256, 256, (g) => { g.fillStyle = '#e9e7e2'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(80,80,80,.3)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1, 0, 2, 256); g.fillRect(0, i * 64 - 1, 256, 2); } });
  const M = {
    wall: sm('#efe7da'), floor: sm('#c69c6d', { map: plankTex, roughness: .6 }), tile: sm('#dedad2', { map: tileTex, roughness: .35 }), ceil: sm('#f7f5f0'),
    frame: sm('#2a2d31', { roughness: .5 }), glass: new THREE.MeshStandardMaterial({ color: C('#bfe0ea'), transparent: true, opacity: .16, roughness: .05, depthWrite: false }),
    wood: sm('#a67c52', { roughness: .6 }), fabric: sm('#d9d0c1', { roughness: 1 }), accent: sm('#b5654a', { roughness: 1 }), rug: sm('#d8b3a6', { roughness: 1 }),
    kitchen: sm('#d9cdb8', { roughness: .45 }), counter: sm('#f3efe9', { roughness: .3 }), metal: sm('#b08d57', { roughness: .35, metalness: .35 }),
    white: sm('#fbfaf7', { roughness: .25 }), linen: sm('#f4f1ea', { roughness: 1 }), dark: sm('#17191c', { roughness: .25 }), plant: sm('#4d7a45', { roughness: 1 }), pot: sm('#8b8378'),
    mirror: sm('#cfdbe0', { roughness: .08, metalness: .6 }), water: sm('#7fc6d6', { roughness: .05 }), deck: sm('#9c8468', { roughness: .8 }), slab: sm('#cfcbc3'),
    lamp: new THREE.MeshStandardMaterial({ color: C('#fff1d6'), emissive: C('#ffcf8a'), emissiveIntensity: .2 }), door: sm('#5b4636', { roughness: .5 })
  };
  function applyFinish() {
    const p = PALETTES[S.finish.palette], fl = S.finish.floor || p.floor, ki = S.finish.kitchen || p.kitchen, ac = S.finish.accent || p.accent;
    M.wall.color.copy(C(p.wall)); M.floor.color.copy(C(FLOORS_OPT[fl][1])); M.floor.map = fl === 'marble' ? marbleTex : plankTex; M.floor.roughness = fl === 'marble' ? .22 : .6; M.floor.needsUpdate = true;
    M.kitchen.color.copy(C(KITCHEN_OPT[ki][1])); M.accent.color.copy(C(ACCENT_OPT[ac][1])); M.rug.color.copy(new THREE.Color(ACCENT_OPT[ac][1]).lerp(new THREE.Color('#f1ece4'), .55).convertSRGBToLinear());
    M.metal.color.copy(C(p.metal)); M.fabric.color.copy(C(p.fabric)); M.wood.color.copy(C(p.wood)); M.counter.color.copy(C(p.counter));
  }

  let root = null, furn = null, walls = [], floorMeshes = [], roomLights = [], ceiling = null, L = null, unit = null, views = [];
  const B = (parent, w, h, d, mat, x, y0, z, shadow = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y0 + h / 2, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const Cy = (parent, r, h, mat, x, y0, z, r2) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, 20), mat); m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  /* Furniture. Wall pieces are placed by the point on the wall they back onto; free pieces by their centre. */
  const ROT = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 }, FREE = { dining: 1, rug: 1, coffee: 1, island: 1, tub: 1, shower: 1, plant: 1, armchair: 1, washer: 1 };
  const MAKE = {
    bed(g, o) { const w = o.w || 1.8; B(g, w + .5, 1.15, .08, M.wood, 0, 0, .04); B(g, w, .3, 2.05, M.wood, 0, .04, 1.1); B(g, w - .06, .24, 2, M.linen, 0, .34, 1.1); B(g, w + .02, .07, 1.3, M.linen, 0, .56, 1.45); B(g, w + .04, .08, .5, M.accent, 0, .57, 1.8);
      [-1, 1].forEach(s => { B(g, w * .4, .14, .42, M.white, s * w * .24, .58, .34); B(g, .46, .45, .4, M.wood, s * (w / 2 + .3), 0, .26); Cy(g, .05, .22, M.metal, s * (w / 2 + .3), .45, .26); Cy(g, .13, .16, M.lamp, s * (w / 2 + .3), .65, .26, .09); }); },
    wardrobe(g, o) { const l = o.len || 2; B(g, l, 2.4, .6, M.wood, 0, 0, .3); for (let x = -l / 2 + .6; x < l / 2 - .05; x += .6) B(g, .012, 2.32, .012, M.dark, x, .04, .606, false); },
    sofa(g, o) { const l = o.len || 2.2; B(g, l, .36, .95, M.fabric, 0, .06, .475); B(g, l, .5, .22, M.fabric, 0, .42, .11); B(g, .2, .6, .95, M.fabric, -l / 2 + .1, .06, .475); B(g, .2, .6, .95, M.fabric, l / 2 - .1, .06, .475);
      B(g, .42, .4, .14, M.accent, -l / 2 + .5, .44, .3).rotation.x = -.25; B(g, .42, .4, .14, M.linen, l / 2 - .5, .44, .3).rotation.x = -.25; },
    tv(g, o) { const l = o.len || 2; B(g, l, .38, .4, M.wood, 0, .12, .2); B(g, Math.min(1.6, l - .3), .88, .04, M.dark, 0, 1.0, .03, false); },
    console(g) { B(g, 1.2, .05, .32, M.wood, 0, .8, .16); B(g, .05, .8, .3, M.metal, -.55, 0, .16); B(g, .05, .8, .3, M.metal, .55, 0, .16); B(g, .8, 1.1, .02, M.mirror, 0, 1.05, .012, false); Cy(g, .1, .25, M.accent, .3, .85, .16, .06); },
    kitchen(g, o) { const l = o.len || 3; B(g, l, .88, .62, M.kitchen, 0, 0, .31); B(g, l + .02, .04, .65, M.counter, 0, .88, .325); B(g, l, .58, .02, M.counter, 0, .92, .012, false); B(g, l - .72, .72, .36, M.kitchen, .36, 1.5, .18);
      B(g, .72, 2.22, .66, M.kitchen, -l / 2 + .36, 0, .33); B(g, .02, 1.9, .012, M.metal, -l / 2 + .62, .2, .665, false); B(g, .62, .012, .5, M.dark, l / 2 - .6, .92, .33, false); B(g, .55, .012, .42, M.metal, 0, .92, .33, false); Cy(g, .02, .28, M.metal, 0, .92, .1); },
    island(g, o) { const l = o.len || 2.2; B(g, l, .88, .9, M.kitchen, 0, 0, 0); B(g, l + .12, .05, 1.02, M.counter, 0, .88, 0); for (let i = 0; i < Math.floor(l / .75); i++) { const x = -l / 2 + .5 + i * .75; Cy(g, .03, .66, M.metal, x, 0, .82); Cy(g, .18, .06, M.fabric, x, .66, .82); } },
    dining(g, o) { if (o.round) { Cy(g, .5, .04, M.wood, 0, .72, 0); Cy(g, .06, .72, M.metal, 0, 0, 0); [[-.75, 0], [.75, 0]].forEach(([x, z]) => { B(g, .42, .45, .42, M.fabric, x, 0, z); B(g, .06, .4, .42, M.fabric, x + Math.sign(x) * .2, .45, z); }); }
      else { const l = o.len || 1.8, n = (o.seats || 4) / 2; B(g, l, .05, .92, M.wood, 0, .71, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B(g, .07, .71, .07, M.wood, a * (l / 2 - .1), 0, b * .36));
        for (let i = 0; i < n; i++) { const x = -l / 2 + (i + .5) * l / n; [-1, 1].forEach(s => { B(g, .44, .45, .44, M.fabric, x, 0, s * .68); B(g, .44, .42, .06, M.fabric, x, .45, s * .87); }); } }
      Cy(g, .008, 1.1, M.dark, 0, 1.8, 0); Cy(g, .26, .2, M.lamp, 0, 1.6, 0, .14); },
    coffee(g) { B(g, 1.1, .05, .6, M.wood, 0, .34, 0); B(g, .9, .3, .4, M.dark, 0, .04, 0); B(g, .25, .04, .18, M.accent, .25, .39, 0); },
    rug(g, o) { B(g, o.w || 2.4, .02, o.d || 2.4, M.rug, 0, .005, 0, false); },
    armchair(g) { B(g, .8, .38, .8, M.fabric, 0, .06, 0); B(g, .8, .42, .18, M.fabric, 0, .44, -.31); B(g, .14, .56, .8, M.fabric, -.33, .06, 0); B(g, .14, .56, .8, M.fabric, .33, .06, 0); B(g, .36, .3, .12, M.accent, 0, .46, -.18).rotation.x = -.2; },
    desk(g) { B(g, 1.6, .04, .68, M.wood, 0, .73, .36); B(g, .05, .73, .62, M.metal, -.75, 0, .36); B(g, .05, .73, .62, M.metal, .75, 0, .36); B(g, .5, .32, .02, M.dark, 0, .82, .2, false); B(g, .46, .46, .46, M.fabric, 0, 0, 1.05); B(g, .46, .44, .06, M.fabric, 0, .46, 1.25); },
    shelf(g, o) { const l = o.len || 2; B(g, l, 2.1, .34, M.wood, 0, 0, .17); for (let y = .42; y < 2; y += .42) { B(g, l - .08, .3, .02, M.dark, 0, y - .32, .345, false); B(g, .3, .22, .16, y % .84 < .42 ? M.accent : M.linen, -l / 4 + (y * 3 % 1) * l / 2, y - .32, .36, false); } },
    vanity(g, o) { const l = o.len || 1.4; B(g, l, .5, .5, M.wood, 0, .34, .25); B(g, l + .02, .04, .52, M.counter, 0, .84, .26); const n = l > 1.9 ? 2 : 1; for (let i = 0; i < n; i++) { const x = n === 2 ? (i ? .5 : -.5) : 0; B(g, .46, .1, .32, M.white, x, .88, .27); Cy(g, .015, .22, M.metal, x, .88, .08); }
      B(g, l - .1, .95, .02, M.mirror, 0, 1.12, .012, false); B(g, l - .1, .04, .05, M.lamp, 0, 2.1, .03, false); },
    wc(g) { B(g, .38, .78, .18, M.white, 0, 0, .09); B(g, .38, .4, .52, M.white, 0, 0, .44); B(g, .2, .012, .1, M.metal, 0, .8, .09, false); },
    tub(g) { B(g, 1.75, .56, .82, M.white, 0, 0, 0); B(g, 1.55, .02, .62, M.water, 0, .55, 0, false); Cy(g, .02, .5, M.metal, -.7, .56, .5); },
    shower(g) { B(g, .92, .05, .92, M.white, 0, 0, 0); const a = B(g, .92, 2.05, .02, M.glass, 0, .05, .45, false), b = B(g, .02, 2.05, .92, M.glass, -.45, .05, 0, false); a.renderOrder = b.renderOrder = 3; Cy(g, .1, .02, M.metal, .25, 2.05, -.25); Cy(g, .012, .5, M.metal, .25, 2.07, -.25); },
    plant(g) { Cy(g, .2, .4, M.pot, 0, 0, 0, .25); [[0, 1.0, 0, .42], [.2, .75, .1, .3], [-.18, .8, -.12, .32], [.05, 1.35, -.05, .26]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M.plant); m.position.set(x, y, z); m.castShadow = true; g.add(m); }); Cy(g, .02, .5, M.wood, 0, .4, 0); },
    washer(g) { B(g, .6, .86, .6, M.white, 0, 0, 0); Cy(g, .18, .02, M.dark, 0, .4, .31).rotation.x = Math.PI / 2; },
    lounger(g) { B(g, .65, .28, 1.5, M.linen, 0, .08, 0); const b = B(g, .65, .08, .6, M.linen, 0, .42, -.62); b.rotation.x = .9; }
  };
  function placeItem(kind, x, z, dir = 'n', o = {}) { const g = new THREE.Group(), r = ROT[dir], off = FREE[kind] ? 0 : .075; g.position.set(x + Math.sin(r) * off, 0, z + Math.cos(r) * off); g.rotation.y = r; MAKE[kind](g, o); furn.add(g); }

  function build(u) {
    if (root) { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); scene.remove(root); }
    clearLabels('rooms'); unit = u; L = LAYOUTS[u.type]; walls = []; floorMeshes = []; roomLights = []; views = [];
    root = new THREE.Group(); furn = new THREE.Group(); const shell = new THREE.Group(); root.add(shell, furn); scene.add(root);
    const W = L.w, D = L.d, gw = W / CELL, gd = D / CELL, grid = new Int16Array(gw * gd).fill(-1);
    const rooms = L.rooms.map(r => ({ id: r[0], name: r[1], kind: r[2], x0: r[3], z0: r[4], x1: r[5], z1: r[6], view: r[7] }));
    rooms.forEach((r, i) => { for (let j = r.z0 / CELL; j < r.z1 / CELL; j++) for (let k = r.x0 / CELL; k < r.x1 / CELL; k++) grid[j * gw + k] = i; });
    const cell = (i, j) => (i < 0 || j < 0 || i >= gw || j >= gd) ? -1 : grid[j * gw + i];
    const seg = (o, p, a, b, y0, y1, th, mat, coll, shadow = true) => { if (b - a < .01) return; const m = B(shell, o === 'v' ? th : b - a, y1 - y0, o === 'v' ? b - a : th, mat, o === 'v' ? p : (a + b) / 2, y0, o === 'v' ? (a + b) / 2 : p, shadow);
      if (coll) walls.push(o === 'v' ? { x0: p - th / 2, x1: p + th / 2, z0: a, z1: b } : { x0: a, x1: b, z0: p - th / 2, z1: p + th / 2 }); return m; };
    const runs = [];
    const scan = (o, n1, n2, pair) => { for (let i = 0; i <= n1; i++) { let key = null, start = 0; for (let j = 0; j <= n2; j++) { const pr = j < n2 ? pair(i, j) : null, k = pr && pr[0] !== pr[1] ? pr[0] + '|' + pr[1] : null;
      if (k !== key) { if (key) runs.push({ o, p: i * CELL, a: start * CELL, b: j * CELL, ids: key.split('|').map(Number) }); key = k; start = j; } } } };
    scan('v', gw, gd, (i, j) => [cell(i - 1, j), cell(i, j)]); scan('h', gd, gw, (j, i) => [cell(i, j - 1), cell(i, j)]);
    runs.forEach(run => {
      const { o, p, a, b } = run, [A, Bi] = run.ids, ra = rooms[A], rb = rooms[Bi], ext = A < 0 || Bi < 0, room = ra || rb, th = ext ? .22 : .12, e = th / 2;
      if (!ext) {
        const d = L.doors.find(d => (d.a === ra.id && d.b === rb.id) || (d.a === rb.id && d.b === ra.id));
        if (!d) return seg(o, p, a - e, b + e, 0, WH, th, M.wall, true);
        const w = d.open ? b - a - .3 : .9, c = d.open ? (a + b) / 2 : d.at, top = d.open ? 2.55 : 2.15;
        seg(o, p, a - e, c - w / 2, 0, WH, th, M.wall, true); seg(o, p, c + w / 2, b + e, 0, WH, th, M.wall, true); seg(o, p, c - w / 2, c + w / 2, top, WH, th, M.wall, false);
        if (!d.open) { [seg(o, p, c - w / 2 - .04, c - w / 2 + .012, 0, top, th + .04, M.frame, false), seg(o, p, c + w / 2 - .012, c + w / 2 + .04, 0, top, th + .04, M.frame, false)].forEach(m => { m.receiveShadow = false; m.castShadow = false; }); }
        return;
      }
      const side = o === 'v' ? (A < 0 ? 'W' : 'E') : (A < 0 ? 'N' : 'S');
      if (L.facades.includes(side) && /living|bed|study/.test(room.kind)) {
        const slide = side === 'S' && room.kind === 'living', c = (a + b) / 2, sw = 1.9;
        seg(o, p, a - e, a + .25, 0, WH, th, M.wall, true); seg(o, p, b - .25, b + e, 0, WH, th, M.wall, true); seg(o, p, a + .25, b - .25, 2.62, WH, th, M.wall, false);
        (slide ? [[a + .25, c - sw / 2], [c + sw / 2, b - .25]] : [[a + .25, b - .25]]).forEach(([s, t]) => {
          const gl = seg(o, p, s, t, .06, 2.62, .03, M.glass, true, false); if (gl) gl.renderOrder = 2; seg(o, p, s, t, 0, .06, .09, M.frame, false);
          const n = Math.max(1, Math.ceil((t - s) / 1.7)); for (let i = 0; i <= n; i++) { const x = s + (t - s) * i / n; seg(o, p, x - .025, x + .025, .06, 2.62, .09, M.frame, false); } });
        return;
      }
      seg(o, p, a - e, b + e, 0, WH, th, M.wall, true);
      if (side === 'N' && room.id === 'hall') seg(o, p + .1, (a + b) / 2 - .5, (a + b) / 2 + .5, 0, 2.2, .06, M.door, false);
    });
    /* Floors, ceiling, balcony. */
    rooms.forEach(r => {
      const w = r.x1 - r.x0, d = r.z1 - r.z0, T = r.kind === 'bath' ? 1.2 : 2.4, geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x0 + uv.getX(i) * w) / T, (r.z0 + uv.getY(i) * d) / T);
      const m = new THREE.Mesh(geo, r.kind === 'bath' ? M.tile : M.floor); m.rotation.x = -Math.PI / 2; m.position.set(r.x0 + w / 2, 0, r.z0 + d / 2); m.receiveShadow = true; shell.add(m); floorMeshes.push(m);
      addLabel('rooms', `${r.name}<small>${w.toFixed(1)} × ${d.toFixed(1)} m</small>`, 'room', [r.x0 + w / 2, 1.2, r.z0 + d / 2]);
      if (/living|bed|study|hall/.test(r.kind)) { const pl = new THREE.PointLight(0xffd9a8, 0, 10, 2); pl.position.set(r.x0 + w / 2, 2.35, r.z0 + d / 2); root.add(pl); roomLights.push(pl); }
      if (r.view) views.push({ id: r.id, name: r.name, v: r.view });
    });
    B(shell, W + .44, .3, D + .44, M.slab, W / 2, -.31, D / 2);
    ceiling = B(shell, W + .5, .25, D + .5, M.ceil, W / 2, WH, D / 2); ceiling.visible = false;
    const bal = B(shell, W + .44, .3, BALC, M.deck, W / 2, -.3, D + .11 + BALC / 2); floorMeshes.push(bal);
    const rail = (o, p, a, b) => { const g = seg(o, p, a, b, .05, 1.08, .025, M.glass, true, false); g.renderOrder = 2; seg(o, p, a, b, 1.08, 1.13, .06, M.frame, false); };
    rail('h', D + .11 + BALC - .05, 0, W); rail('v', .02, D + .11, D + .11 + BALC); rail('v', W - .02, D + .11, D + .11 + BALC);
    addLabel('rooms', `Balcony<small>${W.toFixed(1)} × ${BALC.toFixed(1)} m</small>`, 'room', [W / 2, 1.2, D + 1]);
    const lr = rooms.find(r => r.kind === 'living'), bx = (lr.x0 + lr.x1) / 2;
    views.splice(1, 0, { id: 'balcony', name: 'Balcony', v: [bx, D + 1.0, bx, D + 60, -.16] });
    L.items.forEach(it => placeItem(it[0], it[1], it[2], it[3], it[4]));
    const lg = (x, dir) => { const g = new THREE.Group(); g.position.set(x, 0, D + 1.0); g.rotation.y = dir; MAKE.lounger(g); furn.add(g); };
    lg(bx - 2.6 > .6 ? bx - 2.6 : .7, Math.PI); placeItem('plant', W - .5, D + 1.2); if (W > 9) { lg(bx + 2.6, Math.PI); placeItem('plant', .5, D + 1.2); }
    furn.visible = S.furniture;
    world.position.y = -floorY(u.floor); world.rotation.y = u.face === 'N' ? Math.PI : 0;
    sun.target.position.set(W / 2, 0, D / 2);
    applyFinish(); applySun();
  }
  function blocked(x, z) { const r = .27; for (const w of walls) if (x > w.x0 - r && x < w.x1 + r && z > w.z0 - r && z < w.z1 + r) return true; return !L || x < -.5 || x > L.w + .5 || z < -.5 || z > L.d + BALC + .5; }
  function applySun() {
    const flip = unit && unit.face === 'N' ? -1 : 1, d = tmpV.set(SUN.dir.x * flip, SUN.dir.y, SUN.dir.z * flip);
    const u = sky.material.uniforms; u.top.value.copy(SUN.top); u.bot.value.copy(SUN.bot); u.sunCol.value.copy(SUN.col); u.sunDir.value.copy(d); u.glow.value = SUN.day ? 1 : .25;
    scene.fog.color.copy(SUN.bot).convertSRGBToLinear();
    sun.color.copy(SUN.col).convertSRGBToLinear(); sun.intensity = SUN.I * 1.15; sun.position.copy(d).multiplyScalar(50).add(sun.target.position);
    hemi.intensity = SUN.A * 1.25; hemi.color.copy(SUN.top).lerp(tmpC.set('#ffffff'), .7).convertSRGBToLinear(); amb.intensity = .12 + SUN.A * .3;
    roomLights.forEach(l => l.intensity = SUN.night * 1.15); M.lamp.emissiveIntensity = .15 + SUN.night * 1.6; stars.material.opacity = SUN.night;
    ringMats.forEach(m => m.color.set('#262d47').lerp(tmpC.copy(SUN.bot).lerp(new THREE.Color('#ffffff'), .6), 1 - SUN.night * .9)); glowMats.forEach(m => m.opacity = SUN.night); worldMats.forEach(m => m.color.copy(m.userData.base).multiplyScalar(1 - SUN.night * .8));
  }
  return { scene, build, applySun, applyFinish, blocked, get views() { return views; }, get floorMeshes() { return floorMeshes; }, get L() { return L; },
    furniture: v => { if (furn) furn.visible = v; }, ceilingShadow: v => { if (ceiling) ceiling.visible = v; } };
}
