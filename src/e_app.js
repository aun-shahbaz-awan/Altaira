/* ================= App: views, panel, rail, shortlist, enquiry ================= */
const panel = $('#panel'), rail = $('#rail'), tip = $('#tip'), hint = $('#hint'), caption = $('#caption');
const curUnit = () => S.unit && findUnit(S.unit);
const fl = () => S.finish.floor || PALETTES[S.finish.palette].floor, ki = () => S.finish.kitchen || PALETTES[S.finish.palette].kitchen, ac = () => S.finish.accent || PALETTES[S.finish.palette].accent;
let tour = null, playing = false, toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function setHash(h) { try { if (location.hash !== '#' + h) history.replaceState(null, '', '#' + h); } catch (e) { try { location.hash = h; } catch (_) {} } }

/* ---------- Sun ---------- */
function timeLabel(h) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60), part = h < 6 ? 'Night' : h < 7.6 ? 'Sunrise' : h < 11 ? 'Morning' : h < 15 ? 'Midday' : h < 17 ? 'Afternoon' : h < 18.6 ? 'Golden hour' : h < 19.7 ? 'Dusk' : 'Night';
  return `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'} · ${part}`; }
function updateSun() {
  computeSun(S.hour); T.applySun(); INT.applySun(); $('#hourOut').textContent = timeLabel(S.hour); $('#hour').value = S.hour;
  renderer.toneMappingExposure = 1.08 + SUN.night * .25;
  document.documentElement.style.setProperty('--accent', '#' + tmpC.set('#f0b878').lerp(new THREE.Color().copy(SUN.col), SUN.night ? .0 : .25).getHexString());
}

/* ---------- Views ---------- */
function go(view, arg, opts = {}) {
  tip.style.opacity = 0; caption.classList.remove('on'); tour = null;
  if (view === 'tower') {
    S.view = 'tower'; walk.on = false; activeScene = T.scene; T.showPlate(0); T.hover(0); T.select(S.floor);
    Object.assign(orbit, { minR: 90, maxR: 760, minPh: .25, maxPh: 1.53 }); camera.fov = 42; camera.near = 1; camera.far = 32000;
    orbitTo(0, 78, 0, innerWidth < 820 ? 520 : 330, 1.3, opts.keepAngle ? null : .62, opts.snap); orbit.auto = .045;
    Object.keys(labelGroups).forEach(k => labelGroups[k] = false); labelGroups.amen = true; setHash('tower');
    hint.textContent = 'Drag to orbit · Scroll to zoom · Click a level on the tower';
  } else if (view === 'floor') {
    const f = MU.clamp(arg | 0, 4, TOP - 1); S.floor = floorKind(f) === 'pool' ? 26 : f; S.view = 'floor'; walk.on = false; activeScene = T.scene;
    T.showPlate(S.floor); T.hover(0); T.select(0);
    Object.assign(orbit, { minR: 45, maxR: 420, minPh: .12, maxPh: 1.4 }); camera.fov = 42; camera.near = 1; camera.far = 32000; orbit.auto = 0;
    orbitTo(0, floorY(S.floor), 0, innerWidth < 820 ? 170 : 96, .72, floorRot(S.floor), opts.snap);
    Object.keys(labelGroups).forEach(k => labelGroups[k] = false); labelGroups.units = true; setHash('level-' + S.floor);
    hint.textContent = 'Click a residence to step inside · Drag to orbit';
  } else {
    const u = findUnit(arg); if (!u) return go('tower');
    S.unit = u.id; S.floor = u.floor; S.view = 'unit'; activeScene = INT.scene; T.showPlate(0); INT.build(u);
    Object.keys(labelGroups).forEach(k => labelGroups[k] = false); setHash('res-' + u.id.toLowerCase());
    setMode(S.mode === 'tour' ? 'doll' : S.mode, true);
  }
  document.body.dataset.view = S.view; camera.updateProjectionMatrix(); resize();
  renderPanel(true); renderRail(); renderSteps();
}
function setMode(mode, snap) {
  const L = INT.L, W = L.w, D = L.d; S.mode = mode; tour = null; caption.classList.remove('on');
  $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  canvas.classList.toggle('walk', mode === 'walk' || mode === 'tour');
  if (mode === 'doll' || mode === 'plan') {
    walk.on = false; camera.fov = 42; camera.near = .3; camera.far = 32000; INT.ceilingShadow(false);
    Object.assign(orbit, { minR: 7, maxR: 90, minPh: .04, maxPh: 1.46 }); orbit.auto = 0;
    const narrow = innerWidth < 820 ? 1.7 : 1;
    if (mode === 'doll') orbitTo(W / 2, .8, D / 2 + .6, (11 + W * 1.12) * narrow, .86, .5, snap); else orbitTo(W / 2, 0, D / 2 + .9, (9 + W * 1.2) * narrow, .05, 0, snap);
    labelGroups.rooms = S.labels;
    hint.textContent = mode === 'doll' ? 'Drag to orbit · Scroll to zoom · Change finishes in the panel' : 'Floor plan from above · Scroll to zoom';
  } else {
    walk.on = true; camera.fov = 68; camera.near = .08; camera.far = 32000; INT.ceilingShadow(true); labelGroups.rooms = false;
    const v = INT.views[0].v; walk.x = v[0]; walk.z = v[1]; walk.yaw = yawTo(v[0], v[1], v[2], v[3]); walk.pitch = -.05; walk.fly = null; walk.target = null;
    if (mode === 'tour') { tour = { i: 0, t: 0 }; caption.textContent = INT.views[0].name; caption.classList.add('on'); hint.textContent = 'Guided tour · Drag to take over'; }
    else hint.textContent = 'Drag to look · Click the floor or use W A S D to move';
  }
  camera.updateProjectionMatrix();
}
function tourStep(dt) {
  if (!tour || walk.fly) return; tour.t += dt; walk.yaw += dt * .07;
  if (tour.t > 3.4) { tour.i = (tour.i + 1) % INT.views.length; tour.t = 0; const v = INT.views[tour.i]; walkFly(v.v, 2.4); caption.textContent = v.name; }
}
function jumpRoom(id) { const v = INT.views.find(v => v.id === id); if (!v) return; if (S.mode !== 'walk') setMode('walk'); walkFly(v.v, 1.2); caption.textContent = v.name; caption.classList.add('on'); setTimeout(() => S.mode === 'walk' && caption.classList.remove('on'), 2200); }

/* ---------- Pointer on the 3D view ---------- */
function showTip(e, html) { tip.innerHTML = html; tip.style.opacity = 1; tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 250)}px,${e.clientY + 16}px)`; }
const floorTip = f => { const k = floorKind(f); if (k === 'pool') return '<b>Level 25 · Sky pool deck</b><span>Residents’ amenity</span>'; if (k === 'crown') return '<b>Level 47 · Observatory lounge</b><span>Residents’ amenity</span>';
  const us = unitsOf(f), av = us.filter(u => u.status === 'available'); return `<b>Level ${f}${k === 'sky' ? ' · Sky villas' : ''}</b><span>${av.length} of ${us.length} available${av.length ? ' · from ' + money(Math.min(...av.map(u => u.price)), 1) : ''}</span>`; };
const unitTip = u => `<b>${u.id} · ${TYPES[u.type].label}</b><span>${area(u.m2)} · ${money(u.price, 1)} · ${u.status}</span>`;
let hotFloor = 0, hotUnit = null;
handlers.hover = e => {
  let f = 0, u = null;
  if (e && S.view !== 'unit') {
    if (S.view === 'floor') { const h = pick(e, T.unitMeshes); if (h) u = h.object.userData.unit; }
    if (!u) { const h = pick(e, T.pickFloors.filter(m => m.visible && m.parent.visible)); if (h) f = h.object.userData.floor; }
  }
  if (u) showTip(e, unitTip(u)); else if (f) showTip(e, floorTip(f)); else tip.style.opacity = 0;
  canvas.style.cursor = u || f ? 'pointer' : '';
  if (f !== hotFloor) { hotFloor = f; T.hover(f); $$('#rail button').forEach(b => b.classList.toggle('hot', +b.dataset.f === f)); }
  if ((u && u.id) !== hotUnit) { hotUnit = u && u.id; T.refreshPlate(hotUnit); $$('.ucard').forEach(c => c.classList.toggle('hot', c.dataset.v === hotUnit)); }
};
handlers.click = e => {
  if (S.view === 'unit') { if (S.mode === 'tour') return setMode('walk'); if (S.mode !== 'walk') return; const h = pick(e, INT.floorMeshes); if (h) { walk.target = { x: h.point.x, z: h.point.z }; walk.fly = null; } return; }
  if (S.view === 'floor') { const h = pick(e, T.unitMeshes); if (h) return go('unit', h.object.userData.unit.id); }
  const h = pick(e, T.pickFloors.filter(m => m.visible && m.parent.visible)); if (!h) return;
  pickFloor(h.object.userData.floor);
};
function pickFloor(f) { const k = floorKind(f); if (k === 'pool') return showAmenity('pool'); if (k === 'crown') return showAmenity('obs'); if (f >= 4) go('floor', f); }
canvas.addEventListener('pointerdown', () => { if (tour) { tour = null; S.mode = 'walk'; $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === 'walk')); caption.classList.remove('on'); hint.textContent = 'Drag to look · Click the floor or use W A S D to move'; } });
function showAmenity(id) {
  const a = AMENITIES.find(a => a.id === id); if (!a) return; if (S.view !== 'tower') go('tower', null, { keepAngle: 1 });
  S.amen = id; orbit.auto = 0; const c = a.cam; orbitTo(c[0], c[1], c[2], c[3], c[4], c[5]);
  $$('.amen-list button').forEach(b => b.setAttribute('aria-expanded', b.dataset.v === id)); const el = $(`.amen-list button[data-v="${id}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
}

/* ---------- Panel ---------- */
const chip = (act, v, label, on) => `<button class="chip" data-act="${act}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const sw = (act, v, name, hex, on) => `<button data-act="${act}" data-v="${v}" aria-pressed="${on}" title="${name}" aria-label="${name}" style="background:${hex}"></button>`;
function matchCount() { return ALL_UNITS.filter(u => u.status === 'available' && matches(u)).length; }
function towerHTML() {
  return `<p class="eyebrow">Creekside Residences · Concept project, sample data</p>
  <h1>Altaira</h1>
  <p class="lede">A 47-storey tower that turns as it rises, so every level finds its own angle on the water. Choose a level, step inside a residence and finish it your way.</p>
  <dl class="stats"><div><dt>Storeys</dt><dd>47</dd></div><div><dt>Residences</dt><dd>${ALL_UNITS.length}</dd></div><div><dt>Handover</dt><dd>Q4 2029</dd></div><div><dt>From</dt><dd>${money(MIN_PRICE, 1)}</dd></div></dl>
  <h2>Find a residence</h2>
  <div class="chips" role="group" aria-label="Residence type">${chip('type', 'all', 'All', S.type === 'all')}${Object.keys(TYPES).map(k => chip('type', k, TYPES[k].short, S.type === k)).join('')}</div>
  <label class="field">Budget up to <b id="budOut"></b><input type="range" id="budget" min="${Math.ceil(MIN_PRICE / 1e5) * 1e5}" max="${Math.ceil(MAX_PRICE / 1e5) * 1e5}" step="100000" value="${S.budget || Math.ceil(MAX_PRICE / 1e5) * 1e5}"></label>
  <p class="sub" id="matchOut"></p>
  <label class="field">Level <b id="lvlOut"></b><input type="range" id="levelPick" min="4" max="46" step="1" value="${S.floor}"></label>
  <div class="row"><button class="btn" data-act="openLevel" id="openLevel"></button></div>
  <h2>Shared spaces</h2>
  <div class="amen-list">${AMENITIES.map(a => `<button data-act="amen" data-v="${a.id}" aria-expanded="${S.amen === a.id}"><b>${a.name}</b><i>${a.where}</i><p>${a.text}</p></button>`).join('')}</div>
  <p class="note">Altaira is a fictional development made to demonstrate this 3D sales experience. Prices, availability and dates are sample data.</p>`;
}
function floorHTML() {
  const f = S.floor, us = unitsOf(f), av = us.filter(u => u.status === 'available').length;
  return `<button class="back" data-act="home">‹ Tower</button>
  <p class="eyebrow">${floorKind(f) === 'sky' ? 'Sky villa collection' : 'Residences'}</p>
  <h1>Level ${f}</h1>
  <p class="sub">${Math.round(floorY(f))} m above the creek · ${av} of ${us.length} available</p>
  <div class="row"><button class="btn ghost sm" data-act="lvl" data-v="-1" ${f <= 4 ? 'disabled' : ''}>↓ Level below</button><button class="btn ghost sm" data-act="lvl" data-v="1" ${f >= 46 ? 'disabled' : ''}>↑ Level above</button></div>
  <div class="chips" role="group" aria-label="Residence type">${chip('type', 'all', 'All', S.type === 'all')}${Object.keys(TYPES).map(k => chip('type', k, TYPES[k].short, S.type === k)).join('')}</div>
  <div class="units">${us.map(u => `<button class="ucard${matches(u) ? '' : ' off'}" data-act="unit" data-v="${u.id}" data-s="${u.status}">
    <span class="id">${u.id}</span><span class="t">${TYPES[u.type].label}</span><span class="p">${money(u.price, 1)}<small class="st ${u.status}">${u.status}</small></span>
    <span class="m">${area(u.m2)} · ${u.face === 'S' ? 'Creek view' : 'Park view'}${u.corner ? ' · Corner' : ''}</span></button>`).join('')}</div>
  <div class="legend"><span class="st available">Available</span><span class="st reserved">Reserved</span><span class="st sold">Sold</span></div>`;
}
function planHTML(u) {
  const p = PLANS[S.plan];
  return `<table class="plan"><tbody>${p.rows.map(r => `<tr><td>${r[0]} · ${Math.round(r[1] * 100)}%${r[2] ? `<small>${r[2]}</small>` : ''}</td><td>${money(u.price * r[1])}</td></tr>`).join('')}
  <tr class="fee"><td>Registration fee, about 4%<small>Paid to the land registry, not included in the price</small></td><td>${money(u.price * .04)}</td></tr></tbody></table>`;
}
function unitHTML() {
  const u = curUnit(), t = TYPES[u.type], inList = S.shortlist.includes(u.id);
  return `<button class="back" data-act="backLevel">‹ Level ${u.floor}</button>
  <p class="eyebrow">${t.label}${t.note ? ' · ' + t.note : ''}</p>
  <h1 class="sm">Residence ${u.id}</h1>
  <p class="sub"><span class="st ${u.status}">${u.status}</span> · ${VIEWS[u.face]}${u.face === 'N' ? ' · soft, even daylight' : ' · direct sun through the day'}</p>
  <p class="price">${money(u.price)}<small>${perArea(u)}</small></p>
  <dl class="facts"><div><dt>Interior</dt><dd>${area(u.m2)}</dd></div><div><dt>Balcony</dt><dd>${area(u.balc)}</dd></div><div><dt>Bedrooms</dt><dd>${t.beds}</dd></div><div><dt>Bathrooms</dt><dd>${t.baths}</dd></div>
  <div><dt>Level</dt><dd>${u.floor} · ${Math.round(floorY(u.floor))} m up</dd></div><div><dt>Ceiling</dt><dd>2.9 m</dd></div></dl>
  <div class="row"><button class="btn" data-act="enquire">${u.status === 'sold' ? 'Ask about similar homes' : 'Request a viewing'}</button><button class="btn ghost" data-act="short">${inList ? '✓ Shortlisted' : '+ Shortlist'}</button></div>
  <h2>Walk to a room</h2>
  <div class="chips">${INT.views.map(v => `<button class="chip" data-act="room" data-v="${v.id}" aria-pressed="false">${v.name}</button>`).join('')}</div>
  <h2>Finishes</h2>
  <div class="pal">${Object.keys(PALETTES).map(k => { const p = PALETTES[k]; return `<button data-act="pal" data-v="${k}" aria-pressed="${S.finish.palette === k}"><span class="sw"><i style="background:${p.wall}"></i><i style="background:${FLOORS_OPT[p.floor][1]}"></i><i style="background:${KITCHEN_OPT[p.kitchen][1]}"></i><i style="background:${ACCENT_OPT[p.accent][1]}"></i></span>${p.name}</button>`; }).join('')}</div>
  <div class="swrow">Flooring<div class="sws">${Object.keys(FLOORS_OPT).map(k => sw('fl', k, FLOORS_OPT[k][0], FLOORS_OPT[k][1], fl() === k)).join('')}</div></div>
  <div class="swrow">Kitchen<div class="sws">${Object.keys(KITCHEN_OPT).map(k => sw('ki', k, KITCHEN_OPT[k][0], KITCHEN_OPT[k][1], ki() === k)).join('')}</div></div>
  <div class="swrow">Textiles<div class="sws">${Object.keys(ACCENT_OPT).map(k => sw('ac', k, ACCENT_OPT[k][0], ACCENT_OPT[k][1], ac() === k)).join('')}</div></div>
  <p class="note">${PALETTES[S.finish.palette].name} scheme · ${FLOORS_OPT[fl()][0]} floor · ${KITCHEN_OPT[ki()][0]} kitchen · ${ACCENT_OPT[ac()][0]} textiles</p>
  <label class="tog"><input type="checkbox" id="togFurn" ${S.furniture ? 'checked' : ''}> Show furniture</label>
  <label class="tog"><input type="checkbox" id="togLab" ${S.labels ? 'checked' : ''}> Show room names and sizes</label>
  <h2>Payment plan</h2>
  <div class="chips" role="group" aria-label="Payment plan">${Object.keys(PLANS).map(k => chip('plan', k, PLANS[k].name, S.plan === k)).join('')}</div>
  ${planHTML(u)}
  <div class="row"><button class="btn ghost" data-act="copy">Copy link to this residence</button></div>
  <p class="note">Concept project. Prices, availability and dates are sample data.</p>`;
}
function renderPanel(top) {
  const st = panel.scrollTop, ae = document.activeElement, key = ae && panel.contains(ae) && ae.dataset.act ? `[data-act="${ae.dataset.act}"]${ae.dataset.v ? `[data-v="${ae.dataset.v}"]` : ''}` : null;
  panel.innerHTML = S.view === 'tower' ? towerHTML() : S.view === 'floor' ? floorHTML() : unitHTML();
  panel.scrollTop = top ? 0 : st; if (key) { const el = $(key, panel); if (el) el.focus({ preventScroll: true }); }
  if (S.view === 'tower') syncTowerInputs();
  $('#curBtn').textContent = S.cur; $('#areaBtn').textContent = S.areaUnit === 'sqft' ? 'sq ft' : 'm²'; $('#slCount').textContent = S.shortlist.length;
}
function syncTowerInputs() {
  const b = $('#budget'); if (!b) return; const max = +b.max, v = +b.value;
  $('#budOut').textContent = v >= max ? 'Any' : money(v, 1); $('#matchOut').textContent = `${matchCount()} available residences match. Levels without a match are dimmed on the rail.`;
  const f = +$('#levelPick').value, k = floorKind(f); $('#lvlOut').textContent = f + (k === 'pool' ? ' · Sky pool deck' : k === 'sky' ? ' · Sky villas' : '');
  $('#openLevel').textContent = k === 'pool' ? 'See the sky pool deck' : `Open level ${f}`;
}
function renderSteps() {
  const u = curUnit();
  $('#steps').innerHTML = `<button data-act="home" ${S.view === 'tower' ? 'aria-current="step"' : ''}>Tower</button><i></i>
  <button data-act="backLevel" ${S.view === 'floor' ? 'aria-current="step"' : ''}>Level ${S.floor}</button><i></i>
  <button data-act="unit" data-v="${u ? u.id : ''}" ${S.view === 'unit' ? 'aria-current="step"' : ''} ${u ? '' : 'disabled'}>${u ? 'Residence ' + u.id : 'Residence'}</button>`;
}
function renderRail() {
  let h = '';
  for (let f = TOP; f >= 4; f--) { const k = floorKind(f);
    if (k === 'pool' || k === 'crown') { h += `<button class="amen" data-f="${f}" aria-label="Level ${f}, ${k === 'pool' ? 'sky pool deck' : 'observatory lounge'}"><span>${f}</span><i></i></button>`; continue; }
    const us = unitsOf(f), av = us.filter(u => u.status === 'available'), m = av.filter(matches).length;
    h += `<button data-f="${f}" class="${av.length ? '' : 'none'}${m ? '' : ' off'}" aria-label="Level ${f}, ${av.length} of ${us.length} available" ${S.view === 'floor' && f === S.floor ? 'aria-current="true"' : ''}><span>${f}</span><i style="width:${av.length ? Math.max(18, av.length / us.length * 100) : 100}%"></i></button>`; }
  rail.innerHTML = h;
}
rail.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickFloor(+b.dataset.f); });
rail.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && S.view === 'tower') { T.hover(+b.dataset.f); const r = b.getBoundingClientRect(); tip.innerHTML = floorTip(+b.dataset.f); tip.style.opacity = 1; tip.style.transform = `translate(${r.left - 250}px,${r.top - 8}px)`; } });
rail.addEventListener('pointerleave', () => { T.hover(0); tip.style.opacity = 0; });

/* ---------- Shortlist and enquiry ---------- */
function renderDrawer() {
  const us = S.shortlist.map(findUnit).filter(Boolean), body = $('#drawerBody');
  if (!us.length) { body.innerHTML = '<p class="lede">Nothing here yet. Open a residence and choose “+ Shortlist” to compare homes side by side.</p>'; return; }
  const best = Math.min(...us.map(u => u.price / u.sqft)), row = (h, fn, cls) => `<tr><th scope="row">${h}</th>${us.map(u => `<td class="${cls && cls(u) ? 'best' : ''}">${fn(u)}</td>`).join('')}</tr>`;
  body.innerHTML = `<div class="cmp"><table><thead><tr><th></th>${us.map(u => `<th scope="col">${u.id}</th>`).join('')}</tr></thead><tbody>
  ${row('Type', u => TYPES[u.type].label)}${row('Level', u => u.floor)}${row('Outlook', u => u.face === 'S' ? 'Creek and skyline' : 'Park and city')}${row('Interior', u => area(u.m2))}${row('Balcony', u => area(u.balc))}
  ${row('Price', u => money(u.price))}${row('Rate', perArea, u => u.price / u.sqft === best && us.length > 1)}${row('Status', u => `<span class="st ${u.status}">${u.status}</span>`)}
  ${row('', u => `<button class="btn sm" data-act="unit" data-v="${u.id}">Open</button> <button class="btn ghost sm" data-act="unshort" data-v="${u.id}">Remove</button>`)}</tbody></table></div>
  <p class="note" style="margin-top:14px">The lowest rate is marked in green. Your shortlist is kept in this browser only.</p>`;
}
function overlay(which) {
  const d = $('#drawer'), g = $('#dialog'); d.classList.toggle('on', which === 'drawer'); g.classList.toggle('on', which === 'dialog'); $('#scrim').classList.toggle('on', !!which);
  d.setAttribute('aria-hidden', which !== 'drawer'); g.setAttribute('aria-hidden', which !== 'dialog');
  if (which === 'drawer') { renderDrawer(); $('#drawer .x').focus(); }
  if (which === 'dialog') { const u = curUnit(); $('#enq').hidden = false; $('#enqDone').hidden = true; $('#enqErr').textContent = '';
    $('#enqSum').innerHTML = `<b>Residence ${u.id} · ${TYPES[u.type].label} · ${money(u.price)}</b>${summaryLine()}`;
    ['name', 'phone', 'email', 'note'].forEach(k => $('#f-' + k).value = S.form[k] || ''); $('#f-name').focus(); }
}
const summaryLine = () => `${PALETTES[S.finish.palette].name} scheme, ${FLOORS_OPT[fl()][0].toLowerCase()} floor, ${KITCHEN_OPT[ki()][0].toLowerCase()} kitchen, ${ACCENT_OPT[ac()][0].toLowerCase()} textiles · ${PLANS[S.plan].name} plan`;
$('#enq').addEventListener('input', e => { const k = e.target.name; if (k in S.form) S.form[k] = e.target.value; });
$('#enq').addEventListener('submit', e => {
  e.preventDefault(); const u = curUnit();
  if (!S.form.name.trim() || S.form.phone.replace(/\D/g, '').length < 7) { $('#enqErr').textContent = 'Add your name and a phone number with at least 7 digits so the team can reach you.'; return; }
  const text = `Viewing request: Altaira residence ${u.id} (${TYPES[u.type].label}, level ${u.floor}, ${money(u.price)}). ${summaryLine()}. Name: ${S.form.name.trim()}. Phone: ${S.form.phone.trim()}.${S.form.email ? ' Email: ' + S.form.email.trim() + '.' : ''}${S.form.note ? ' Note: ' + S.form.note.trim() : ''}`;
  $('#enq').hidden = true; const d = $('#enqDone'); d.hidden = false;
  d.innerHTML = `<p class="lede">Your request is ready, ${esc(S.form.name.trim().split(' ')[0])}. This concept demo has no sales office behind it, so nothing was sent. Copy the summary to share it yourself.</p><div class="sum">${esc(text)}</div><div class="row"><button class="btn" data-act="copyText">Copy summary</button><button class="btn ghost" data-act="closeall">Done</button></div>`;
  d.dataset.text = text;
});
function copy(text, ok) { try { navigator.clipboard.writeText(text).then(() => toast(ok), () => toast('Copy was blocked. Select the text and copy it by hand.')); } catch (e) { toast('Copy was blocked. Select the text and copy it by hand.'); } }

/* ---------- Actions ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) { const m = e.target.closest('#modes button'); if (m && S.view === 'unit') setMode(m.dataset.mode); return; }
  const v = b.dataset.v, u = curUnit();
  switch (b.dataset.act) {
    case 'home': overlay(null); go('tower'); break;
    case 'backLevel': go('floor', S.floor); break;
    case 'openLevel': pickFloor(+$('#levelPick').value); break;
    case 'lvl': { let f = S.floor + (+v); if (floorKind(f) === 'pool') f += +v; go('floor', f); break; }
    case 'unit': if (v) { overlay(null); go('unit', v); } break;
    case 'amen': showAmenity(v); break;
    case 'type': S.type = v; renderPanel(); renderRail(); T.refreshPlate(); break;
    case 'room': jumpRoom(v); break;
    case 'pal': S.finish = { palette: v, floor: null, kitchen: null, accent: null }; INT.applyFinish(); renderPanel(); break;
    case 'fl': S.finish.floor = v; INT.applyFinish(); renderPanel(); break;
    case 'ki': S.finish.kitchen = v; INT.applyFinish(); renderPanel(); break;
    case 'ac': S.finish.accent = v; INT.applyFinish(); renderPanel(); break;
    case 'plan': S.plan = v; renderPanel(); break;
    case 'short': if (S.shortlist.includes(u.id)) S.shortlist = S.shortlist.filter(i => i !== u.id); else { S.shortlist.push(u.id); toast(`Residence ${u.id} added to your shortlist`); } saveShortlist(); renderPanel(); break;
    case 'unshort': S.shortlist = S.shortlist.filter(i => i !== v); saveShortlist(); renderDrawer(); renderPanel(); break;
    case 'drawer': overlay('drawer'); break;
    case 'enquire': overlay('dialog'); break;
    case 'closeall': overlay(null); break;
    case 'copy': copy(location.href, 'Link copied'); break;
    case 'copyText': copy($('#enqDone').dataset.text, 'Summary copied'); break;
    case 'cur': S.cur = S.cur === 'AED' ? 'USD' : 'AED'; renderPanel(); if ($('#drawer').classList.contains('on')) renderDrawer(); break;
    case 'area': S.areaUnit = S.areaUnit === 'sqft' ? 'm2' : 'sqft'; renderPanel(); if ($('#drawer').classList.contains('on')) renderDrawer(); break;
    case 'playday': playing = !playing; b.textContent = playing ? '❚❚' : '▶'; b.setAttribute('aria-label', playing ? 'Pause the day' : 'Play a full day'); if (playing && S.hour > 22.5) S.hour = 5; break;
  }
});
panel.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'budget') { S.budget = +t.value >= +t.max ? 0 : +t.value; syncTowerInputs(); renderRail(); }
  else if (t.id === 'levelPick') { S.floor = +t.value; T.select(S.floor); orbit.auto = 0; syncTowerInputs(); renderSteps(); }
  else if (t.id === 'togFurn') { S.furniture = t.checked; INT.furniture(S.furniture); }
  else if (t.id === 'togLab') { S.labels = t.checked; labelGroups.rooms = S.labels && (S.mode === 'doll' || S.mode === 'plan'); }
});
$('#hour').addEventListener('input', e => { S.hour = +e.target.value; playing = false; $('#playday').textContent = '▶'; updateSun(); });
addEventListener('keydown', e => { if (e.key === 'Escape') overlay(null); });
addEventListener('hashchange', () => route(location.hash));
function route(hash) {
  const h = (hash || '').replace('#', ''), m = h.match(/^(level|res)-(\w+)$/);
  if (m && m[1] === 'res' && findUnit(m[2])) { if (S.view !== 'unit' || S.unit !== m[2].toUpperCase()) go('unit', m[2]); return true; }
  if (m && m[1] === 'level' && unitsOf(+m[2]).length) { if (S.view !== 'floor' || S.floor !== +m[2]) go('floor', +m[2]); return true; }
  if (h === 'tower' && S.view !== 'tower') { go('tower'); return true; }
  return false;
}

/* ---------- Loop and boot ---------- */
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (playing) { S.hour += dt * .9; if (S.hour >= 23) { S.hour = 23; playing = false; $('#playday').textContent = '▶'; } updateSun(); }
  if (walk.on) { tourStep(dt); walkStep(dt); } else orbitStep(dt);
  renderer.render(activeScene, camera); labelStep();
  if (!window.__TEST) requestAnimationFrame(frame);
}
function boot(saved) {
  if (saved && saved.view) { const sl = S.shortlist; Object.assign(S, saved); S.shortlist = sl.length ? sl : (saved.shortlist || []); }
  AMENITIES.forEach(a => addLabel('amen', a.name, 'amen', a.wp, () => showAmenity(a.id)));
  resize(); updateSun();
  if (!route(location.hash)) { if (S.view === 'unit' && curUnit()) go('unit', S.unit); else if (S.view === 'floor') go('floor', S.floor); else go('tower', null, { snap: REDUCED }); }
  window.__app = { frame, go, setMode, S, orbit, walk, jumpRoom };
  requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => JSON.parse(JSON.stringify(S)));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
