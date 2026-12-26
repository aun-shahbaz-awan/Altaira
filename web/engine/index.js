/* Wires the core, the tower scene and the interior scene into one experience with a small API.
   The UI never touches three.js: it calls these methods and listens to the callbacks. */
import { AMENITIES, TOP, PANOS, SAMPLE_PANO } from '@/data/altaira';
import { floorKind, floorRot, floorY, findUnit } from '@/lib/units';
import { makeCore } from './core';
import { makeTower } from './tower';
import { makeInterior } from './interior';
import { makePano } from './pano';

export function createExperience({ canvas, labelRoot, cb, initial }) {
  const ctx = makeCore(canvas, labelRoot);
  const { THREE, MU, camera, renderer, orbit, orbitTo, orbitStep, walk, walkFly, walkStep, yawTo, handlers, pick, addLabel, labelGroups, labelStep, SUN, tmpC, REDUCED, fx } = ctx;
  const st = ctx.st = { view: 'tower', floor: initial.floor || 18, unit: null, mode: initial.mode || 'doll', hour: initial.hour || 17.4, furniture: true, labels: true, matches: () => true,
    finish: initial.finish || { palette: 'dune', floor: null, kitchen: null, accent: null } };
  const T = makeTower(ctx), INT = makeInterior(ctx), PANO = makePano(ctx);
  const samplePano = new URLSearchParams(location.search).get('pano') === 'sample';
  const panoSet = u => u ? (samplePano ? SAMPLE_PANO : PANOS[u.type] || null) : null;
  ctx.blocked = INT.blocked;
  let activeScene = T.scene, tour = null, playing = false, raf = 0, last = 0, dead = false, hotFloor = 0, hotUnit = null;
  const envLum = { tower: 1, unit: 1 }, skyLum = () => { const l = c => .2126 * c.r + .7152 * c.g + .0722 * c.b; return Math.max(.004, (l(SUN.top) + l(SUN.bot)) / 2); };
  let sunAt = 0, envDirty = { tower: true, unit: false }, envAt = 0, slow = 0, frames = 0, started = false, drawn = 0, busyFrames = 0;

  const emit = () => cb.onState({ view: st.view, floor: st.floor, unit: st.unit, mode: st.mode, rooms: st.view === 'unit' ? INT.views.map(v => ({ id: v.id, name: v.name })) : [],
    pano: st.view === 'unit' && !!panoSet(findUnit(st.unit)) });
  const narrow = () => innerWidth < 820;

  function updateSun() {
    ctx.computeSun(st.hour); T.applySun(); INT.applySun(); envDirty.tower = envDirty.unit = true; sunAt = performance.now();
    renderer.toneMappingExposure = 1 + SUN.night * .25;
    document.documentElement.style.setProperty('--accent', '#' + tmpC.set('#f0b878').lerp(new THREE.Color().copy(SUN.col), .25 * (1 - SUN.night)).getHexString());
    cb.onHour(st.hour, playing);
  }

  function go(view, arg, opts = {}) {
    /* Building a residence takes a moment, so show a veil first and build once it has painted. */
    if (view === 'unit' && !opts.now && started) { const u = findUnit(arg); if (!u) return go('tower'); cb.onBusy('Stepping inside residence ' + u.id); busyFrames = 0;
      return void setTimeout(() => { if (!dead) { go('unit', arg, Object.assign({}, opts, { now: true })); busyFrames = 3; } }, 140); }
    cb.onHover(null); cb.onCaption(null); tour = null; hotFloor = 0; hotUnit = null; walk.lookOnly = false; PANO.close();
    if (view === 'tower') {
      st.view = 'tower'; walk.on = false; activeScene = T.scene; T.showPlate(0); T.hover(0); T.select(st.floor);
      Object.assign(orbit, { minR: 90, maxR: 760, minPh: .25, maxPh: 1.53 }); camera.fov = 42; camera.near = 5; camera.far = 32000;
      orbitTo(0, 78, 0, narrow() ? 520 : 330, 1.3, opts.keepAngle ? null : .62, opts.snap); orbit.auto = .045;
      fx.aoScale.radius = 7;
      Object.keys(labelGroups).forEach(k => labelGroups[k] = false); labelGroups.amen = true;
    } else if (view === 'floor') {
      const f = MU.clamp(arg | 0, 4, TOP - 1); st.floor = floorKind(f) === 'pool' ? 26 : f; st.view = 'floor'; walk.on = false; activeScene = T.scene;
      T.showPlate(st.floor); T.hover(0); T.select(0);
      Object.assign(orbit, { minR: 45, maxR: 420, minPh: .12, maxPh: 1.4 }); camera.fov = 42; camera.near = 2; camera.far = 32000; orbit.auto = 0;
      orbitTo(0, floorY(st.floor), 0, narrow() ? 170 : 96, .72, floorRot(st.floor), opts.snap);
      fx.aoScale.radius = 3;
      Object.keys(labelGroups).forEach(k => labelGroups[k] = false); labelGroups.units = true;
    } else {
      const u = findUnit(arg); if (!u) return go('tower');
      st.unit = u.id; st.floor = u.floor; st.view = 'unit'; activeScene = INT.scene; T.showPlate(0); INT.build(u); envDirty.unit = false; envLum.unit = skyLum();
      fx.aoScale.radius = .32;
      Object.keys(labelGroups).forEach(k => labelGroups[k] = false);
      setMode(st.mode === 'tour' || st.mode === 'pano' ? 'doll' : st.mode, true, true);
    }
    canvas.classList.toggle('walk', st.view === 'unit' && (st.mode === 'walk' || st.mode === 'tour'));
    camera.updateProjectionMatrix(); emit();
  }

  function setMode(mode, snap, silent) {
    if (st.view !== 'unit') return;
    if (mode === 'pano') {
      const set = panoSet(findUnit(st.unit)); if (!set) return;
      st.mode = 'pano'; tour = null; walk.on = true; walk.lookOnly = true; walk.fly = null; walk.target = null; activeScene = PANO.scene;
      camera.fov = 72; camera.near = .1; camera.far = 200; labelGroups.rooms = false; labelGroups.pano = true; canvas.classList.add('walk');
      PANO.open(set, name => cb.onCaption(name)).catch(() => setMode('doll'));
      camera.updateProjectionMatrix(); if (!silent) emit(); return;
    }
    walk.lookOnly = false; labelGroups.pano = false; activeScene = INT.scene; PANO.close();
    const L = INT.L, W = L.w, D = L.d; st.mode = mode; tour = null; cb.onCaption(null);
    canvas.classList.toggle('walk', mode === 'walk' || mode === 'tour');
    if (mode === 'doll' || mode === 'plan') {
      walk.on = false; camera.fov = 42; camera.near = 1; camera.far = 32000; INT.ceilingShadow(false); INT.studio(true);
      Object.assign(orbit, { minR: 7, maxR: 90, minPh: .04, maxPh: 1.46 }); orbit.auto = 0;
      const k = narrow() ? 1.7 : 1;
      if (mode === 'doll') orbitTo(W / 2, .8, D / 2 + .6, (11 + W * 1.12) * k, .86, .5, snap); else orbitTo(W / 2, 0, D / 2 + .9, (9 + W * 1.2) * k, .05, 0, snap);
      labelGroups.rooms = st.labels;
    } else {
      walk.on = true; camera.fov = 68; camera.near = .1; camera.far = 32000; INT.ceilingShadow(true); INT.studio(false); labelGroups.rooms = false;
      const v = INT.views[0].v; walk.x = v[0]; walk.z = v[1]; walk.yaw = yawTo(v[0], v[1], v[2], v[3]); walk.pitch = -.05; walk.fly = null; walk.target = null;
      if (mode === 'tour') { tour = { i: 0, t: 0 }; cb.onCaption(INT.views[0].name); }
    }
    camera.updateProjectionMatrix(); if (!silent) emit();
  }
  function tourStep(dt) {
    if (!tour || walk.fly) return; tour.t += dt; walk.yaw += dt * .07;
    if (tour.t > 3.4) { tour.i = (tour.i + 1) % INT.views.length; tour.t = 0; const v = INT.views[tour.i]; walkFly(v.v, 2.4); cb.onCaption(v.name); }
  }
  function jumpRoom(id) {
    if (st.view !== 'unit') return; const v = INT.views.find(v => v.id === id); if (!v) return;
    if (st.mode !== 'walk') setMode('walk'); walkFly(v.v, 1.2); cb.onCaption(v.name);
    setTimeout(() => { if (!dead && st.mode === 'walk') cb.onCaption(null); }, 2200);
  }
  function pickFloor(f) { const k = floorKind(f); if (k === 'pool') return showAmenity('pool'); if (k === 'crown') return showAmenity('obs'); if (f >= 4) go('floor', f); }
  function showAmenity(id) {
    const a = AMENITIES.find(a => a.id === id); if (!a) return; if (st.view !== 'tower') go('tower', null, { keepAngle: true });
    orbit.auto = 0; const c = a.cam; orbitTo(c[0], c[1], c[2], c[3], c[4], c[5]); cb.onAmenity(id);
  }
  const visibleFloors = () => T.pickFloors.filter(m => m.visible && m.parent.visible);

  handlers.hover = e => {
    let f = 0, u = null;
    if (e && st.view !== 'unit') {
      if (st.view === 'floor') { const h = pick(e, T.unitMeshes); if (h) u = h.object.userData.unit; }
      if (!u) { const h = pick(e, visibleFloors()); if (h) f = h.object.userData.floor; }
    }
    cb.onHover(u || f ? { floor: f, unitId: u ? u.id : null, x: e.clientX, y: e.clientY } : null);
    canvas.style.cursor = u || f ? 'pointer' : '';
    if (f !== hotFloor) { hotFloor = f; T.hover(f); }
    if ((u && u.id) !== hotUnit) { hotUnit = u && u.id; T.refreshPlate(hotUnit); }
  };
  handlers.click = e => {
    if (st.view === 'unit') {
      if (st.mode === 'tour') return setMode('walk'); if (st.mode !== 'walk') return;   // panorama, dollhouse and plan take no floor clicks
      const h = pick(e, INT.floorMeshes); if (h) { walk.target = { x: h.point.x, z: h.point.z }; walk.fly = null; } return;
    }
    if (st.view === 'floor') { const h = pick(e, T.unitMeshes); if (h) return go('unit', h.object.userData.unit.id); }
    const h = pick(e, visibleFloors()); if (h) pickFloor(h.object.userData.floor);
  };
  ctx.on(canvas, 'pointerdown', () => { if (tour) { tour = null; st.mode = 'walk'; cb.onCaption(null); emit(); } });
  ctx.on(window, 'keydown', e => { if (tour && /^(Key[WASD]|Arrow)/.test(e.code)) { tour = null; st.mode = 'walk'; cb.onCaption(null); emit(); } });

  function frame(now) {
    if (dead) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (playing) { st.hour += dt * .9; if (st.hour >= 23) { st.hour = 23; playing = false; } updateSun(); }
    if (walk.on) { tourStep(dt); walkStep(dt); } else orbitStep(dt);
    /* Reflections follow the sun. Rebuilding them is throttled so dragging the time slider stays smooth. */
    const key = st.view === 'unit' ? 'unit' : 'tower';
    /* Rebuild once the slider rests (or twice a second while the day is playing). In between, the old reflections are
       dimmed or brightened to follow the sky, so nothing pops. */
    if (envDirty[key] && (now - sunAt > 160 || now - envAt > 500)) { envDirty[key] = false; envAt = now; (key === 'unit' ? INT : T).updateEnv(); envLum[key] = skyLum(); }
    (key === 'unit' ? INT : T).scene.environmentIntensity = MU.clamp(skyLum() / envLum[key], .15, 4);
    (key === 'unit' ? INT : T).tick(dt);
    fx.render(activeScene, dt, SUN.night, key === 'unit'); labelStep();
    if (++drawn === 3) { started = true; cb.onReady(); }
    if (busyFrames && --busyFrames === 0) cb.onBusy(null);
    /* If frames stay slow, step quality down: ambient occlusion first, then resolution. */
    if (++frames > 40) { if (dt > .045) slow++; if (frames > 130) { if (slow > 55 && fx.degrade()) ctx.resize(true); frames = 40; slow = 0; } }
    raf = requestAnimationFrame(frame);
  }

  AMENITIES.forEach(a => addLabel('amen', a.name, 'amen', T.amenityPos(a), () => showAmenity(a.id)));
  ctx.resize(); updateSun();
  if (initial.view === 'unit' && findUnit(initial.unit)) go('unit', initial.unit);
  else if (initial.view === 'floor') go('floor', initial.floor, { snap: true });
  else go('tower', null, { snap: REDUCED });
  raf = requestAnimationFrame(frame);

  return {
    go, setMode: m => setMode(m), pickFloor, showAmenity, jumpRoom,
    setHour(h) { st.hour = h; playing = false; updateSun(); },
    setPlaying(on) { playing = on; if (on && st.hour > 22.5) st.hour = 5; cb.onHour(st.hour, playing); },
    setFinish(f) { st.finish = f; if (st.view === 'unit') INT.applyFinish(); },
    setFurniture(on) { st.furniture = on; INT.furniture(on); },
    setLabels(on) { st.labels = on; labelGroups.rooms = on && st.view === 'unit' && (st.mode === 'doll' || st.mode === 'plan'); },
    setFilter(fn) { st.matches = fn; T.refreshPlate(hotUnit); },
    hoverFloor(f) { if (st.view === 'tower') T.hover(f); },
    hoverUnit(id) { hotUnit = id; T.refreshPlate(id); },
    selectFloor(f) { st.floor = f; if (st.view === 'tower') { T.select(f); orbit.auto = 0; } },
    dispose() { dead = true; cancelAnimationFrame(raf); ctx.dispose(); }
  };
}
