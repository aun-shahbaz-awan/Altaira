/* Tower scene: the building in its setting, level highlight, and the opened floor plate. */
import { TYPES, FH, TOP } from '@/data/altaira';
import { floorKind, floorRot, floorY, unitsOf, rnd } from '@/lib/units';

const STATUS_HEX = { available: '#45c9ab', reserved: '#ecbd4f', sold: '#77828d' };

export function makeTower(ctx) {
  const { THREE, V3, C, SUN, tmpC, makeSky, makeStars, scaleUV, canvasTex, facadeTextures, addLabel, clearLabels, fx } = ctx;
  const unitLabels = new Map();
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x000000, 600, 2900);
  const sky = makeSky(), stars = makeStars(), clouds = fx.makeClouds(); sky.userData.noAO = true; scene.add(sky, stars, clouds);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f70, .6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(fx.q.shadow, fx.q.shadow);
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 50, far: 1300 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
  scene.add(sun, sun.target); sun.target.position.set(0, 60, 0);
  const std = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .9, metalness: 0, envMapIntensity: .5 }, o));
  const add = (geo, mat, x, y, z, parent = scene, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const flat = (geo, mat, x, y, z) => { const m = add(geo, mat, x, y, z, scene, false); m.rotation.x = -Math.PI / 2; return m; };

  /* Setting: creek to the south, park to the north, city around. */
  const grain = fx.heightTex(256, 8, 4, 21, .55, 1); grain.repeat.set(260, 260);
  flat(new THREE.CircleGeometry(14000, 64), std('#b3aa98', { bumpMap: grain, bumpScale: .4 }), 0, -.1, 0);
  const ripples = fx.normalTex(256, 6, 4, 3, 5); ripples.repeat.set(466, 8);
  const waterMat = new THREE.MeshStandardMaterial({ color: C('#4a7f92'), roughness: .18, metalness: .6, normalMap: ripples, normalScale: new THREE.Vector2(.9, .9), envMapIntensity: 1.1 });
  const water = flat(new THREE.PlaneGeometry(28000, 470), waterMat, 0, .05, 297); water.userData.noAO = true;
  const paving = canvasTex(256, 256, g => { g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(90,80,60,.28)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); } });
  const pave = (w, d, x, z) => { const t = paving.clone(); t.needsUpdate = true; t.repeat.set(w / 6, d / 6); return add(box(w, .5, d), std('#ffffff', { map: t, roughness: .75 }), x, .25, z); };
  pave(700, 16, 0, 54); pave(120, 84, 0, 4);                                  // promenade and plaza
  add(box(26, .4, 5), std('#8a6f55'), 26, .5, 66);                            // water-taxi pier
  flat(new THREE.PlaneGeometry(330, 230), std('#63834d', { bumpMap: grain, bumpScale: .3 }), 0, .08, -185);
  const calm = fx.normalTex(128, 5, 3, 9, 4); calm.repeat.set(5, 5); const lakeMat = waterMat.clone(); lakeMat.normalMap = calm;
  const lake = flat(new THREE.CircleGeometry(34, 32), lakeMat, 40, .2, -190); lake.scale.set(1.6, 1, 1); lake.userData.noAO = true;
  const roadTex = canvasTex(64, 256, g => { g.fillStyle = '#3a3e44'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#d8d4c8'; g.fillRect(30, 20, 4, 90); g.fillRect(2, 0, 2, 256); g.fillRect(60, 0, 2, 256); });
  const road = (w, d, x, z) => { const t = roadTex.clone(); t.needsUpdate = true; const along = w > d; t.rotation = along ? Math.PI / 2 : 0; t.repeat.set(1, Math.max(w, d) / 14); const h = along ? .2 : .24; return add(box(w, h, d), std('#ffffff', { map: t, roughness: .85 }), x, h / 2, z, scene, false); };
  road(900, 12, 0, -52); road(12, 520, -92, -200); road(12, 520, 92, -200);

  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3(), eu = new THREE.Euler(), col = new THREE.Color();
  const blob = new THREE.IcosahedronGeometry(1, 2);
  const leaves = new THREE.InstancedMesh(blob, std('#ffffff', { roughness: 1, envMapIntensity: .25 }), 450), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .32, 1, 6), std('#5d4a3a'), 150);
  leaves.castShadow = trunks.castShadow = true; leaves.receiveShadow = true;
  for (let i = 0; i < 150; i++) {
    let x = (rnd(i * 5 + 1) - .5) * 310, z = -80 - rnd(i * 5 + 2) * 200; const s = 3 + rnd(i * 5 + 3) * 3.6;
    if (i > 118) { x = (i % 2 ? 1 : -1) * (44 + rnd(i) * 22); z = -34 + rnd(i * 3) * 70; }
    if (Math.hypot((x - 40) / 1.6, z + 190) < 38) z -= 60;
    mtx.compose(ps.set(x, s * .55, z), q.identity(), sc.set(1, s * 1.1, 1)); trunks.setMatrixAt(i, mtx);
    for (let k = 0; k < 3; k++) { const r = s * (.62 + rnd(i * 31 + k) * .3), a = rnd(i * 17 + k) * 6.28;
      mtx.compose(ps.set(x + Math.cos(a) * s * .38 * (k ? 1 : 0), s * (1.05 + k * .22), z + Math.sin(a) * s * .38 * (k ? 1 : 0)), q.identity(), sc.set(r, r * .86, r)); leaves.setMatrixAt(i * 3 + k, mtx);
      leaves.setColorAt(i * 3 + k, col.setHSL(.27 + rnd(i * 7 + k) * .06, .38 + rnd(i * 11 + k) * .15, .2 + rnd(i * 13 + k) * .1)); }
  }
  const palmT = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .34, 9, 7), std('#8a745a'), 30), fronds = new THREE.InstancedMesh(blob, std('#4f7a3f', { roughness: 1 }), 210); palmT.castShadow = fronds.castShadow = true;
  for (let i = 0; i < 30; i++) { const x = -330 + i * 23 + (i > 14 ? 10 : 0);
    mtx.compose(ps.set(x, 4.5, 49), q.identity(), sc.set(1, 1, 1)); palmT.setMatrixAt(i, mtx);
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + i; q.setFromEuler(eu.set(0, -a, -.42)); mtx.compose(ps.set(x + Math.cos(a) * 1.9, 8.9, 49 + Math.sin(a) * 1.9), q, sc.set(2.5, .16, .62)); fronds.setMatrixAt(i * 7 + k, mtx); } }
  scene.add(leaves, trunks, palmT, fronds); [leaves, trunks, palmT, fronds].forEach(m => m.frustumCulled = false);

  /* Street lights along the road and promenade. Their heads glow after dusk. */
  const spots = []; for (let x = -400; x <= 400; x += 40) spots.push([x, -45]); for (let x = -330; x <= 330; x += 30) spots.push([x + 11, 59]);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 8, 6), std('#3a3f45'), spots.length), lampMat = new THREE.MeshStandardMaterial({ color: C('#fff3da'), emissive: C('#ffc880'), emissiveIntensity: 0 });
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 10, 8), lampMat, spots.length);
  spots.forEach(([x, z], i) => { mtx.compose(ps.set(x, 4, z), q.identity(), sc.set(1, 1, 1)); poles.setMatrixAt(i, mtx); mtx.compose(ps.set(x, 8.2, z), q, sc); heads.setMatrixAt(i, mtx); });
  scene.add(poles, heads); poles.frustumCulled = heads.frustumCulled = false;

  /* A few yachts on the creek. */
  const boats = []; const hullMat = std('#f6f4ee', { roughness: .3 }), deckMat = std('#b08a62', { roughness: .6 }), cabinMat = std('#22303c', { roughness: .15, metalness: .7 });
  [[-120, 130, .3, 1], [60, 190, -.2, 1.3], [210, 120, 2.6, .9], [-260, 240, 1.2, 1.5], [330, 260, -1, 1.1]].forEach(([x, z, r, s]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; g.scale.setScalar(s);
    const hull = add(new THREE.CylinderGeometry(2.1, 1.5, 15, 14, 1), hullMat, 0, .9, 0, g); hull.rotation.z = Math.PI / 2; hull.scale.set(.75, 1, 1);
    add(box(11, .12, 3.3), deckMat, -.6, 2.05, 0, g); add(box(5.6, 1.3, 2.8), hullMat, -1.2, 2.7, 0, g); add(box(5.2, .7, 2.84), cabinMat, -1.2, 2.75, 0, g); add(box(3, .9, 2.2), hullMat, -1.8, 3.7, 0, g);
    scene.add(g); boats.push(g);
  });

  const texA = facadeTextures(11, '#6c8ea3', '#5b7d93'), texB = facadeTextures(29, '#8a8f95', '#74797f'), texC = facadeTextures(53, '#9a8468', '#86735b');
  const glass = (t, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map: t.map, emissiveMap: t.emis, roughnessMap: t.orm, metalnessMap: t.orm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, metalness: 1, envMapIntensity: 1.25 }, o));
  const lit = [glass(texA), glass(texB), glass(texC)];
  const roofMat = std('#8e8a84');
  let n = 0;
  const building = (x, z, w, d, h, k) => { const g = scaleUV(box(w, h, d), Math.max(1, Math.round(w / 3.6)) / 8, Math.max(1, Math.round(h / 3.6)) / 8, rnd(n++), rnd(n * 3));
    const m = lit[k]; add(g, [m, m, roofMat, roofMat, m, m], x, h / 2, z); if (h > 40) add(box(w * .5, 2.4, d * .5), roofMat, x, h + 1.2, z); };
  for (let i = 0; i < 150; i++) { const a = rnd(i * 9 + 1) * 6.283, r = 130 + rnd(i * 9 + 2) * 620, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 26 || (z < -62 && Math.abs(x) < 180 && z > -320) || Math.abs(Math.abs(x) - 92) < 26 || Math.abs(z + 52) < 22) continue;
    building(x, z, 18 + rnd(i * 9 + 3) * 26, 18 + rnd(i * 9 + 4) * 26, 18 + Math.pow(rnd(i * 9 + 5), 2) * 120, i % 3); }
  for (let i = 0; i < 46; i++) building(-1150 + i * 50 + rnd(i * 7) * 22, 560 + rnd(i * 7 + 1) * 330, 26 + rnd(i * 7 + 2) * 26, 26 + rnd(i * 7 + 3) * 22, 50 + Math.pow(rnd(i * 7 + 4), 1.6) * 250, (i + 1) % 3);

  /* The tower: a podium, 43 turning levels, a pool cut at level 25 and a lantern on top. */
  const tower = new THREE.Group(); scene.add(tower);
  const facade = glass(facadeTextures(3, '#7fa3b8', '#6f93a8'), { envMapIntensity: 1.5 }), facadeSky = glass(facadeTextures(5, '#b0946f', '#9c8463'), { envMapIntensity: 1.5 });
  const slabMat = std('#efece6', { roughness: .6 }), stone = std('#d9d2c4'), dark = std('#2b3138', { roughness: .5, metalness: .4 });
  const railMat = new THREE.MeshStandardMaterial({ color: C('#d4ecf2'), transparent: true, opacity: .22, roughness: .04, metalness: .9, envMapIntensity: 1.6, depthWrite: false });
  const podium = scaleUV(box(66, 10.5, 44), 16 / 8, 3 / 8);
  add(podium, [facade, facade, std('#6f8d58'), stone, facade, facade], 0, 5.25, 0, tower);
  add(box(70, .5, 48), slabMat, 0, 10.75, 0, tower);
  const poolMat = new THREE.MeshStandardMaterial({ color: C('#39b3c9'), emissive: C('#2aa6c0'), emissiveIntensity: .3, roughness: .05, metalness: .3 });
  add(box(20, .3, 6), poolMat, -22, 11.1, 16, tower, false);
  add(box(30, 1.2, 14), slabMat, 0, 7, -27, tower);                           // arrival canopy
  for (let i = 0; i < 4; i++) add(box(.6, 7, .6), dark, -12 + i * 8, 3.5, -32.5, tower);
  const floors = [], pickFloors = [];
  const lantern = new THREE.MeshStandardMaterial({ color: C('#f2dcb8'), emissive: C('#ffc27a'), emissiveIntensity: .4, roughness: .4 });
  const railX = box(47.4, 1.1, .06), railZ = box(.06, 1.1, 25.4), slabGeo = box(47.6, .32, 25.6);
  for (let f = 4; f <= TOP; f++) {
    const g = new THREE.Group(); g.position.y = floorY(f); g.rotation.y = floorRot(f); tower.add(g);
    const kind = floorKind(f); let body;
    add(slabGeo, slabMat, 0, .16, 0, g);
    if (kind !== 'crown') [[railX, 0, 12.74], [railX, 0, -12.74], [railZ, 23.74, 0], [railZ, -23.74, 0]].forEach(([geo, x, z]) => { const r = add(geo, railMat, x, .87, z, g, false); r.userData.noAO = true; r.renderOrder = 4; });
    if (kind === 'pool') {
      body = add(box(16, FH - .32, 9), dark, 0, .32 + (FH - .32) / 2, -3, g);
      add(box(38, .3, 7), poolMat, 0, .5, 7.4, g, false);
      for (let i = 0; i < 10; i++) add(box(.7, FH - .32, .7), slabMat, -20 + (i % 5) * 10, .32 + (FH - .32) / 2, i < 5 ? -10 : 10.4, g);
    } else if (kind === 'crown') {
      body = add(box(34, 7, 15), lantern, 0, 3.82, 0, g);
      add(box(38, .4, 19), slabMat, 0, 7.5, 0, g); add(box(.9, 26, .9), slabMat, 0, 20.5, 0, g);
      for (let i = 0; i < 9; i++) add(box(.35, 7, 15.4), dark, -16 + i * 4, 3.82, 0, g);
    } else body = add(scaleUV(box(44, FH - .32, 22), 12 / 8, 1 / 8, rnd(f) * .5, (f % 8) / 8), kind === 'sky' ? facadeSky : facade, 0, .32 + (FH - .32) / 2, 0, g);
    body.userData.floor = f; floors[f] = { g, body, kind }; pickFloors.push(body);
  }
  const hl = (op) => { const m = new THREE.Mesh(box(45.2, FH - .1, 23.2), new THREE.MeshBasicMaterial({ color: 0xf0b878, transparent: true, opacity: op, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 5; m.userData.noAO = true; tower.add(m); return m; };
  const hoverBox = hl(.42), selBox = hl(.6);
  const place = (m, f) => { m.visible = !!f && f >= 4; if (m.visible) { m.position.y = floorY(f) + FH / 2 + .1; m.rotation.y = floorRot(f); m.scale.y = f === TOP ? 2.2 : 1; if (f === TOP) m.position.y += 2; } };

  /* Floor plate: the level opened up, each residence a block coloured by availability. */
  const plate = new THREE.Group(); tower.add(plate); let unitMeshes = [], plateFloor = 0;
  const toWorld = (x, y, z, f) => { const r = floorRot(f), c = Math.cos(r), s = Math.sin(r); return [x * c + z * s, y, -x * s + z * c]; };
  function showPlate(f) {
    while (plate.children.length) { const m = plate.children.pop(); m.geometry.dispose(); if (m.material.dispose) m.material.dispose(); }
    clearLabels('units'); unitLabels.clear(); unitMeshes = []; plateFloor = f || 0;
    for (let i = 4; i <= TOP; i++) { floors[i].g.visible = !f || i <= f; floors[i].body.visible = i !== f; }
    if (!f) return;
    plate.position.y = floorY(f) + .32; plate.rotation.y = floorRot(f);
    add(box(44, .12, 22), std('#20262d'), 0, .06, 0, plate); add(box(44, .16, 1.5), std('#cfc6b4'), 0, .08, 0, plate);
    add(box(6, 2.7, 1.7), std('#3a424b'), 0, 1.4, 0, plate);
    unitsOf(f).forEach(u => {
      const zc = (u.z0 + u.z1) / 2, w = u.x1 - u.x0 - .5;
      const m = add(fx.rbox(w, 2.1, 9.5, .18), new THREE.MeshStandardMaterial({ color: C(STATUS_HEX[u.status]), roughness: .45, transparent: true, envMapIntensity: .6 }), (u.x0 + u.x1) / 2, 1.15, zc, plate);
      m.userData.unit = u; unitMeshes.push(m);
      unitLabels.set(u.id, addLabel('units', `${u.id}<small>${TYPES[u.type].short}</small>`, 'unit', toWorld((u.x0 + u.x1) / 2, floorY(f) + 4.2, zc, f)));
    });
    refreshPlate();
  }
  function refreshPlate(hoverId) {
    unitMeshes.forEach(m => { const u = m.userData.unit, ok = ctx.st.matches(u), hot = u.id === hoverId;
      m.material.opacity = ok ? 1 : .22; m.material.emissive.set(hot ? 0x5a4a30 : 0x000000); m.scale.y = hot ? 1.25 : 1; m.position.y = hot ? 1.4 : 1.15;
      const lb = unitLabels.get(u.id); if (lb) lb.el.classList.toggle('dim', !ok); });
  }
  const amenityPos = a => { const lv = a.id === 'obs' ? 47 : a.id === 'pool' ? 25 : 0; return lv ? toWorld(a.p[0], a.p[1], a.p[2], lv) : a.p; };

  let env = null, time = 0;
  function updateEnv() { env = fx.makeEnv(SUN, SUN.dir, '#8c9a94', env); scene.environment = env.texture; }
  function applySun() {
    const u = sky.material.uniforms; u.top.value.copy(SUN.top); u.bot.value.copy(SUN.bot); u.sunCol.value.copy(SUN.col); u.sunDir.value.copy(SUN.dir); u.glow.value = SUN.day ? 1 : .25;
    scene.fog.color.copy(SUN.bot).convertSRGBToLinear();
    sun.color.copy(SUN.col).convertSRGBToLinear(); sun.intensity = SUN.I; sun.position.copy(SUN.dir).multiplyScalar(600).add(sun.target.position);
    hemi.intensity = SUN.A * .7; hemi.color.copy(SUN.top).lerp(tmpC.set('#ffffff'), .55).convertSRGBToLinear(); hemi.groundColor.copy(SUN.bot).multiplyScalar(.5).convertSRGBToLinear();
    const e = SUN.night * 1.6; lit.forEach(m => m.emissiveIntensity = e); facade.emissiveIntensity = e * 1.15; facadeSky.emissiveIntensity = e * 1.25;
    lantern.emissiveIntensity = .35 + SUN.night * 2.2; poolMat.emissiveIntensity = .25 + SUN.night * 1.5; lampMat.emissiveIntensity = SUN.night * 3; stars.material.opacity = SUN.night;
    clouds.userData.update(SUN, time);
  }
  function tick(dt) {
    time += dt; ripples.offset.set(time * .004, time * .012); clouds.material.uniforms.t.value = time * .0012;
    boats.forEach((b, i) => { b.position.y = Math.sin(time * .7 + i * 2) * .12; b.rotation.z = Math.sin(time * .5 + i) * .012; });
  }
  return { scene, pickFloors, floors, showPlate, refreshPlate, applySun, updateEnv, tick, get unitMeshes() { return unitMeshes; }, hover: f => place(hoverBox, f), select: f => place(selBox, f), toWorld, amenityPos };
}
