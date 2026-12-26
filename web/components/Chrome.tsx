'use client';
import { TOP, TYPES } from '@/data/altaira';
import type { Mode } from '@/engine/types';
import { money, area, timeLabel } from '@/lib/format';
import { eng, matcher, useUI } from '@/lib/store';
import { findUnit, floorKind, unitsOf } from '@/lib/units';

export function TopBar() {
  const { view, floor, unit, hour, playing, cur, areaUnit, shortlist } = useUI();
  const u = findUnit(unit);
  return (
    <header id="bar">
      <button className="brand" onClick={() => { useUI.setState({ overlay: null }); eng()?.go('tower'); }} aria-label="Altaira, back to the tower"><b>ALTAIRA</b><span>Creekside Residences</span></button>
      <nav id="steps" aria-label="Steps">
        <button onClick={() => eng()?.go('tower')} aria-current={view === 'tower' ? 'step' : undefined}>Tower</button><i />
        <button onClick={() => eng()?.go('floor', floor)} aria-current={view === 'floor' ? 'step' : undefined}>Level {floor}</button><i />
        <button onClick={() => u && eng()?.go('unit', u.id)} aria-current={view === 'unit' ? 'step' : undefined} disabled={!u}>{u ? 'Residence ' + u.id : 'Residence'}</button>
      </nav>
      <div className="bar-r">
        <div className="sun" title="Time of day">
          <button onClick={() => eng()?.setPlaying(!playing)} aria-label={playing ? 'Pause the day' : 'Play a full day'}>{playing ? '❚❚' : '▶'}</button>
          <input type="range" id="hour" min={5} max={23} step={0.05} value={hour} onChange={e => eng()?.setHour(+e.target.value)} aria-label="Time of day" />
          <output htmlFor="hour">{timeLabel(hour)}</output>
        </div>
        <button className="pill opt" onClick={() => useUI.setState({ cur: cur === 'AED' ? 'USD' : 'AED' })} aria-label="Switch currency">{cur}</button>
        <button className="pill opt" onClick={() => useUI.setState({ areaUnit: areaUnit === 'sqft' ? 'm2' : 'sqft' })} aria-label="Switch area unit">{areaUnit === 'sqft' ? 'sq ft' : 'm²'}</button>
        <button className="pill" onClick={() => useUI.setState({ overlay: 'drawer' })}>Shortlist<em>{shortlist.length}</em></button>
      </div>
    </header>
  );
}

export function Rail() {
  const { view, floor, type, budget, hover } = useUI();
  const ok = matcher(type, budget), rows = [];
  const enter = (f: number) => (e: React.PointerEvent) => {
    if (view !== 'tower') return; eng()?.hoverFloor(f);
    const r = e.currentTarget.getBoundingClientRect(); useUI.setState({ hover: { floor: f, unitId: null, x: r.left - 266, y: r.top - 24 } });
  };
  for (let f = TOP; f >= 4; f--) {
    const k = floorKind(f), hot = hover && !hover.unitId && hover.floor === f ? ' hot' : '';
    if (k === 'pool' || k === 'crown') { rows.push(<button key={f} className={'amen' + hot} onClick={() => eng()?.pickFloor(f)} onPointerEnter={enter(f)} aria-label={`Level ${f}, ${k === 'pool' ? 'sky pool deck' : 'observatory lounge'}`}><span>{f}</span><i /></button>); continue; }
    const us = unitsOf(f), av = us.filter(u => u.status === 'available'), m = av.filter(ok).length;
    rows.push(
      <button key={f} className={(av.length ? '' : 'none') + (m ? '' : ' off') + hot} onClick={() => eng()?.pickFloor(f)} onPointerEnter={enter(f)}
        aria-label={`Level ${f}, ${av.length} of ${us.length} available`} aria-current={view === 'floor' && f === floor ? 'true' : undefined}>
        <span>{f}</span><i style={{ width: (av.length ? Math.max(18, av.length / us.length * 100) : 100) + '%' }} />
      </button>);
  }
  return <nav id="rail" aria-label="Levels" onPointerLeave={() => { eng()?.hoverFloor(0); useUI.setState({ hover: null }); }}>{rows}</nav>;
}

const MODES: [Mode, string][] = [['doll', 'Dollhouse'], ['plan', 'Plan'], ['walk', 'Walk'], ['tour', 'Tour']];
export function ModeBar() {
  const mode = useUI(s => s.mode), pano = useUI(s => s.pano);
  return <div id="modes" role="group" aria-label="View mode">{(pano ? [...MODES, ['pano', '360°'] as [Mode, string]] : MODES).map(([m, label]) => <button key={m} aria-pressed={mode === m} onClick={() => eng()?.setMode(m)}>{label}</button>)}</div>;
}

export function Tip() {
  const { hover, cur, areaUnit } = useUI();
  if (!hover) return <div id="tip" role="status" />;
  let title = '', sub = '';
  const u = findUnit(hover.unitId);
  if (u) { title = `${u.id} · ${TYPES[u.type].label}`; sub = `${area(u.m2, areaUnit)} · ${money(u.price, cur, true)} · ${u.status}`; }
  else {
    const f = hover.floor, k = floorKind(f);
    if (k === 'pool') { title = 'Level 25 · Sky pool deck'; sub = 'Residents’ amenity'; }
    else if (k === 'crown') { title = 'Level 47 · Observatory lounge'; sub = 'Residents’ amenity'; }
    else { const us = unitsOf(f), av = us.filter(x => x.status === 'available'); title = `Level ${f}${k === 'sky' ? ' · Sky villas' : ''}`;
      sub = `${av.length} of ${us.length} available${av.length ? ' · from ' + money(Math.min(...av.map(x => x.price)), cur, true) : ''}`; }
  }
  const x = Math.max(8, Math.min(hover.x + 16, (typeof window === 'undefined' ? 1200 : window.innerWidth) - 250));
  return <div id="tip" role="status" style={{ opacity: 1, transform: `translate(${x}px,${hover.y + 16}px)` }}><b>{title}</b><span>{sub}</span></div>;
}
