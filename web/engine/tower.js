/* Tower scene: the building in its setting, level highlight, and the opened floor plate. */
import { TYPES, FH, TOP } from '@/data/altaira';
import { floorKind, floorRot, floorY, unitsOf, rnd } from '@/lib/units';

const STATUS_HEX = { available: '#45c9ab', reserved: '#ecbd4f', sold: '#77828d' };

export function makeTower(ctx) {
  const { THREE, V3, C, SUN, tmpC, makeSky, makeStars, scaleUV, facadeTextures, addLabel, clearLabels } = ctx;
  const unitLabels = new Map();
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x000000, 600, 2900);
  const sky = makeSky(), stars = makeStars(); scene.add(sky, stars);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7f70, .6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 50, far: 1300 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6;
  scene.add(sun, sun.target); sun.target.position.set(0, 60, 0);
  const std = (hex, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .9, metalness: 0 }, o));
  const add = (geo, mat, x, y, z, parent = scene, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  /* Setting: creek to the south, park to the north, city around. */
  const ground = add(new THREE.CircleGeometry(14000, 64), std('#b3aa98'), 0, -.1, 0, scene, false); ground.rotation.x = -Math.PI / 2;
  const waterMat = std('#2c6c86', { roughness: .16, metalness: .1 });
  const water = add(new THREE.PlaneGeometry(28000, 470), waterMat, 0, .05, 297, scene, false); water.rotation.x = -Math.PI / 2;
  add(box(700, .5, 16), std('#d8cfbd'), 0, .25, 54);                       // promenade
  add(box(26, .4, 5), std('#8a6f55'), 26, .5, 66);                         // water-taxi pier
  const park = add(new THREE.PlaneGeometry(330, 230), std('#6d8a55'), 0, .03, -185, scene, false); park.rotation.x = -Math.PI / 2;
  const lake = add(new THREE.CircleGeometry(34, 32), waterMat, 40, .08, -190, scene, false); lake.rotation.x = -Math.PI / 2; lake.scale.set(1.6, 1, 1);
  add(box(900, .12, 12), std('#3c4046'), 0, .06, -52, scene, false); add(box(12, .12, 520), std('#3c4046'), -92, .06, -200, scene, false); add(box(12, .12, 520), std('#3c4046'), 92, .06, -200, scene, false);
  const treeGeo = new THREE.IcosahedronGeometry(1, 1), trees = new THREE.InstancedMesh(treeGeo, std('#4f7446'), 150); trees.castShadow = true;
  const palmT = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .35, 9, 6), std('#8a745a'), 30), palmC = new THREE.InstancedMesh(treeGeo, std('#557d47'), 30); palmT.castShadow = palmC.castShadow = true;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), ps = new V3();
  for (let i = 0; i < 150; i++) { let x = (rnd(i * 5 + 1) - .5) * 310, z = -80 - rnd(i * 5 + 2) * 200; const s = 3 + rnd(i * 5 + 3) * 4;
    if (i > 118) { x = (i % 2 ? 1 : -1) * (40 + rnd(i) * 26); z = -40 + rnd(i * 3) * 80; }
    if (Math.hypot((x - 40) / 1.6, z + 190) < 38) z -= 60;
    mtx.compose(ps.set(x, s * .9, z), q, sc.set(s, s * 1.15, s)); trees.setMatrixAt(i, mtx); }
  for (let i = 0; i < 30; i++) { const x = -330 + i * 23 + (i > 14 ? 10 : 0); mtx.compose(ps.set(x, 4.5, 50), q, sc.set(1, 1, 1)); palmT.setMatrixAt(i, mtx); mtx.compose(ps.set(x, 9.6, 50), q, sc.set(3.6, 1.1, 3.6)); palmC.setMatrixAt(i, mtx); }
  scene.add(trees, palmT, palmC);

  const texA = facadeTextures(11, '#6c8ea3', '#5b7d93'), texB = facadeTextures(29, '#8a8f95', '#74797f'), texC = facadeTextures(53, '#9a8468', '#86735b');
  const glass = t => new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emis, emissive: 0xffffff, emissiveIntensity: 0, roughness: .28, metalness: .15 });
  const lit = [glass(texA), glass(texB), glass(texC)];
  const roofMat = std('#8e8a84');
  let n = 0;
  const building = (x, z, w, d, h, k) => { const g = scaleUV(box(w, h, d), Math.max(1, Math.round(w / 3.6)) / 8, Math.max(1, Math.round(h / 3.6)) / 8, rnd(n++), rnd(n * 3));
    const m = lit[k]; return add(g, [m, m, roofMat, roofMat, m, m], x, h / 2, z); };
  for (let i = 0; i < 150; i++) { const a = rnd(i * 9 + 1) * 6.283, r = 130 + rnd(i * 9 + 2) * 620, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 26 || (z < -62 && Math.abs(x) < 180 && z > -320) || Math.abs(Math.abs(x) - 92) < 26 || Math.abs(z + 52) < 22) continue;
    building(x, z, 18 + rnd(i * 9 + 3) * 26, 18 + rnd(i * 9 + 4) * 26, 18 + Math.pow(rnd(i * 9 + 5), 2) * 120, i % 3); }
  for (let i = 0; i < 46; i++) building(-1150 + i * 50 + rnd(i * 7) * 22, 560 + rnd(i * 7 + 1) * 330, 26 + rnd(i * 7 + 2) * 26, 26 + rnd(i * 7 + 3) * 22, 50 + Math.pow(rnd(i * 7 + 4), 1.6) * 250, (i + 1) % 3);

  /* The tower: a podium, 43 turning levels, a pool cut at level 25 and a lantern on top. */
  const tower = new THREE.Group(); scene.add(tower);
  const facade = glass(facadeTextures(3, '#6f93a8', '#5f8499')), facadeSky = glass(facadeTextures(5, '#a48a68', '#927a5c'));
  const slabMat = std('#efece6', { roughness: .7 }), stone = std('#d9d2c4'), dark = std('#2b3138', { roughness: .6 });
  const podium = scaleUV(box(66, 10.5, 44), 16 / 8, 3 / 8);
  add(podium, [facade, facade, std('#6f8d58'), stone, facade, facade], 0, 5.25, 0, tower);
  add(box(70, .5, 48), slabMat, 0, 10.75, 0, tower);
  add(box(20, .3, 6), new THREE.MeshStandardMaterial({ color: C('#3fb6c9'), emissive: C('#1c8fa6'), emissiveIntensity: .25, roughness: .1 }), -22, 11.1, 16, tower, false);
  add(box(30, 1.2, 14), slabMat, 0, 7, -27, tower);                        // arrival canopy
  const floors = [], pickFloors = [];
  const poolMat = new THREE.MeshStandardMaterial({ color: C('#39b3c9'), emissive: C('#2aa6c0'), emissiveIntensity: .3, roughness: .08 });
  const lantern = new THREE.MeshStandardMaterial({ color: C('#f2dcb8'), emissive: C('#ffc27a'), emissiveIntensity: .4, roughness: .4 });
  for (let f = 4; f <= TOP; f++) {
    const g = new THREE.Group(); g.position.y = floorY(f); g.rotation.y = floorRot(f); tower.add(g);
    const kind = floorKind(f); let body;
    add(box(47.6, .32, 25.6), slabMat, 0, .16, 0, g);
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
  const hl = (op) => { const m = new THREE.Mesh(box(45.2, FH - .1, 23.2), new THREE.MeshBasicMaterial({ color: 0xf0b878, transparent: true, opacity: op, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 5; tower.add(m); return m; };
  const hoverBox = hl(.42), selBox = hl(.6);
  const place = (m, f) => { m.visible = !!f && f >= 4; if (m.visible) { m.position.y = floorY(f) + FH / 2 + .1; m.rotation.y = floorRot(f); m.scale.y = f === TOP ? 2.2 : 1; if (f === TOP) m.position.y += 2; } };

  /* Floor plate: the level opened up, each residence a block coloured by availability. */
  const plate = new THREE.Group(); tower.add(plate); let unitMeshes = [], plateFloor = 0;
  const toWorld = (x, y, z, f) => { const r = floorRot(f), c = Math.cos(r), s = Math.sin(r); return [x * c + z * s, y, -x * s + z * c]; };
  function showPlate(f, onPickUnit) {
    while (plate.children.length) { const m = plate.children.pop(); m.geometry.dispose(); if (m.material.dispose) m.material.dispose(); }
    clearLabels('units'); unitLabels.clear(); unitMeshes = []; plateFloor = f || 0;
    for (let i = 4; i <= TOP; i++) { floors[i].g.visible = !f || i <= f; floors[i].body.visible = i !== f; }
    if (!f) return;
    plate.position.y = floorY(f) + .32; plate.rotation.y = floorRot(f);
    add(box(44, .12, 22), std('#20262d'), 0, .06, 0, plate); add(box(44, .16, 1.5), std('#cfc6b4'), 0, .08, 0, plate);
    add(box(6, 2.7, 1.7), std('#3a424b'), 0, 1.4, 0, plate);
    unitsOf(f).forEach(u => {
      const zc = (u.z0 + u.z1) / 2, w = u.x1 - u.x0 - .5;
      const m = add(box(w, 2.1, 9.5), new THREE.MeshStandardMaterial({ color: C(STATUS_HEX[u.status]), roughness: .55, transparent: true }), (u.x0 + u.x1) / 2, 1.15, zc, plate);
      m.userData.unit = u; unitMeshes.push(m);
      add(box(w, .2, 1.4), std('#f4f1ea'), (u.x0 + u.x1) / 2, .1, u.face === 'S' ? 11.9 : -11.9, plate);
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

  function applySun() {
    const u = sky.material.uniforms; u.top.value.copy(SUN.top); u.bot.value.copy(SUN.bot); u.sunCol.value.copy(SUN.col); u.sunDir.value.copy(SUN.dir); u.glow.value = SUN.day ? 1 : .25;
    scene.fog.color.copy(SUN.bot).convertSRGBToLinear();
    sun.color.copy(SUN.col).convertSRGBToLinear(); sun.intensity = SUN.I; sun.position.copy(SUN.dir).multiplyScalar(600).add(sun.target.position);
    hemi.intensity = SUN.A * 1.1; hemi.color.copy(SUN.top).lerp(tmpC.set('#ffffff'), .55).convertSRGBToLinear(); hemi.groundColor.copy(SUN.bot).multiplyScalar(.5).convertSRGBToLinear();
    const e = SUN.night * 1.5; lit.forEach(m => m.emissiveIntensity = e); facade.emissiveIntensity = e * 1.1; facadeSky.emissiveIntensity = e * 1.2;
    lantern.emissiveIntensity = .35 + SUN.night * 1.9; poolMat.emissiveIntensity = .25 + SUN.night * 1.3; stars.material.opacity = SUN.night;
  }
  return { scene, pickFloors, floors, showPlate, refreshPlate, applySun, get unitMeshes() { return unitMeshes; }, hover: f => place(hoverBox, f), select: f => place(selBox, f), toWorld, amenityPos };
}
