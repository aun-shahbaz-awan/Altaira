'use client';
import { useEffect, useRef } from 'react';
import { ACCENT_OPT, AMENITIES, FLOORS_OPT, KITCHEN_OPT, PALETTES, PLANS, PROJECT, TYPES, VIEWS, type UnitType } from '@/data/altaira';
import { area, money, perArea } from '@/lib/format';
import { actions, eng, matcher, useUI } from '@/lib/store';
import { allUnits, findUnit, floorKind, floorY, priceRange, unitsOf } from '@/lib/units';

const TYPE_KEYS = Object.keys(TYPES) as UnitType[];
function TypeChips() {
  const type = useUI(s => s.type);
  return (
    <div className="chips" role="group" aria-label="Residence type">
      <button className="chip" aria-pressed={type === 'all'} onClick={() => actions.setType('all')}>All</button>
      {TYPE_KEYS.map(k => <button key={k} className="chip" aria-pressed={type === k} onClick={() => actions.setType(k)}>{TYPES[k].short}</button>)}
    </div>
  );
}

function TowerPanel() {
  const { floor, type, budget, cur, amen } = useUI();
  const { min, max } = priceRange(), lo = Math.ceil(min / 1e5) * 1e5, hi = Math.ceil(max / 1e5) * 1e5;
  const ok = matcher(type, budget), count = allUnits().filter(u => u.status === 'available' && ok(u)).length, k = floorKind(floor);
  return (
    <>
      <p className="eyebrow">{PROJECT.tagline} · Concept project, sample data</p>
      <h1>{PROJECT.name}</h1>
      <p className="lede">A 47-storey tower that turns as it rises, so every level finds its own angle on the water. Choose a level, step inside a residence and finish it your way.</p>
      <dl className="stats">
        <div><dt>Storeys</dt><dd>{PROJECT.storeys}</dd></div><div><dt>Residences</dt><dd>{allUnits().length}</dd></div>
        <div><dt>Handover</dt><dd>{PROJECT.handover}</dd></div><div><dt>From</dt><dd>{money(min, cur, true)}</dd></div>
      </dl>
      <h2>Find a residence</h2>
      <TypeChips />
      <label className="field">Budget up to <b>{budget ? money(budget, cur, true) : 'Any'}</b>
        <input type="range" id="budget" min={lo} max={hi} step={100000} value={budget || hi} onChange={e => actions.setBudget(+e.target.value >= hi ? 0 : +e.target.value)} />
      </label>
      <p className="sub">{count} available residences match. Levels without a match are dimmed on the rail.</p>
      <label className="field">Level <b>{floor}{k === 'pool' ? ' · Sky pool deck' : k === 'sky' ? ' · Sky villas' : ''}</b>
        <input type="range" id="levelPick" min={4} max={46} step={1} value={floor} onChange={e => actions.setFloor(+e.target.value)} />
      </label>
      <div className="row"><button className="btn" onClick={() => eng()?.pickFloor(floor)}>{k === 'pool' ? 'See the sky pool deck' : `Open level ${floor}`}</button></div>
      <h2>Shared spaces</h2>
      <div className="amen-list">
        {AMENITIES.map(a => <button key={a.id} aria-expanded={amen === a.id} onClick={() => eng()?.showAmenity(a.id)}><b>{a.name}</b><i>{a.where}</i><p>{a.text}</p></button>)}
      </div>
      <p className="note">Altaira is a fictional development made to demonstrate this 3D sales experience. Prices, availability and dates are sample data. <a href="/models/CREDITS.txt" target="_blank" rel="noreferrer">3D model credits</a></p>
    </>
  );
}

function FloorPanel() {
  const { floor, type, budget, cur, areaUnit, hover } = useUI();
  const us = unitsOf(floor), av = us.filter(u => u.status === 'available').length, ok = matcher(type, budget);
  const step = (d: number) => { let f = floor + d; if (floorKind(f) === 'pool') f += d; eng()?.go('floor', f); };
  return (
    <>
      <button className="back" onClick={() => eng()?.go('tower')}>‹ Tower</button>
      <p className="eyebrow">{floorKind(floor) === 'sky' ? 'Sky villa collection' : 'Residences'}</p>
      <h1>Level {floor}</h1>
      <p className="sub">{Math.round(floorY(floor))} m above the creek · {av} of {us.length} available</p>
      <div className="row">
        <button className="btn ghost sm" disabled={floor <= 4} onClick={() => step(-1)}>↓ Level below</button>
        <button className="btn ghost sm" disabled={floor >= 46} onClick={() => step(1)}>↑ Level above</button>
      </div>
      <TypeChips />
      <div className="units">
        {us.map(u => (
          <button key={u.id} className={'ucard' + (ok(u) ? '' : ' off') + (hover?.unitId === u.id ? ' hot' : '')} data-s={u.status} onClick={() => eng()?.go('unit', u.id)}
            onPointerEnter={() => eng()?.hoverUnit(u.id)} onPointerLeave={() => eng()?.hoverUnit(null)}>
            <span className="id">{u.id}</span><span className="t">{TYPES[u.type].label}</span>
            <span className="p">{money(u.price, cur, true)}<small className={'st ' + u.status}>{u.status}</small></span>
            <span className="m">{area(u.m2, areaUnit)} · {u.face === 'S' ? 'Creek view' : 'Park view'}{u.corner ? ' · Corner' : ''}</span>
          </button>
        ))}
      </div>
      <div className="legend"><span className="st available">Available</span><span className="st reserved">Reserved</span><span className="st sold">Sold</span></div>
    </>
  );
}

function Swatches({ label, options, value, onPick }: { label: string; options: Record<string, [string, string]>; value: string; onPick: (k: string) => void }) {
  return (
    <div className="swrow">{label}
      <div className="sws">{Object.keys(options).map(k => <button key={k} aria-pressed={value === k} title={options[k][0]} aria-label={options[k][0]} style={{ background: options[k][1] }} onClick={() => onPick(k)} />)}</div>
    </div>
  );
}

function UnitPanel() {
  const { unit, rooms, finish, furniture, labels, plan, cur, areaUnit, shortlist } = useUI();
  const u = findUnit(unit); if (!u) return null;
  const t = TYPES[u.type], p = PALETTES[finish.palette], fl = finish.floor || p.floor, ki = finish.kitchen || p.kitchen, ac = finish.accent || p.accent;
  return (
    <>
      <button className="back" onClick={() => eng()?.go('floor', u.floor)}>‹ Level {u.floor}</button>
      <p className="eyebrow">{t.label}{t.note ? ' · ' + t.note : ''}</p>
      <h1 className="sm">Residence {u.id}</h1>
      <p className="sub"><span className={'st ' + u.status}>{u.status}</span> · {VIEWS[u.face]}{u.face === 'N' ? ' · soft, even daylight' : ' · direct sun through the day'}</p>
      <p className="price">{money(u.price, cur)}<small>{perArea(u, cur, areaUnit)}</small></p>
      <dl className="facts">
        <div><dt>Interior</dt><dd>{area(u.m2, areaUnit)}</dd></div><div><dt>Balcony</dt><dd>{area(u.balc, areaUnit)}</dd></div>
        <div><dt>Bedrooms</dt><dd>{t.beds}</dd></div><div><dt>Bathrooms</dt><dd>{t.baths}</dd></div>
        <div><dt>Level</dt><dd>{u.floor} · {Math.round(floorY(u.floor))} m up</dd></div><div><dt>Ceiling</dt><dd>2.9 m</dd></div>
      </dl>
      <div className="row">
        <button className="btn" onClick={() => useUI.setState({ overlay: 'dialog' })}>{u.status === 'sold' ? 'Ask about similar homes' : 'Request a viewing'}</button>
        <button className="btn ghost" onClick={() => actions.toggleShortlist(u.id)}>{shortlist.includes(u.id) ? '✓ Shortlisted' : '+ Shortlist'}</button>
      </div>
      <h2>Walk to a room</h2>
      <div className="chips">{rooms.map(r => <button key={r.id} className="chip" onClick={() => eng()?.jumpRoom(r.id)}>{r.name}</button>)}</div>
      <h2>Finishes</h2>
      <div className="pal">
        {Object.keys(PALETTES).map(k => { const q = PALETTES[k]; return (
          <button key={k} aria-pressed={finish.palette === k} onClick={() => actions.setFinish({ palette: k, floor: null, kitchen: null, accent: null })}>
            <span className="sw"><i style={{ background: q.wall }} /><i style={{ background: FLOORS_OPT[q.floor][1] }} /><i style={{ background: KITCHEN_OPT[q.kitchen][1] }} /><i style={{ background: ACCENT_OPT[q.accent][1] }} /></span>{q.name}
          </button>); })}
      </div>
      <Swatches label="Flooring" options={FLOORS_OPT} value={fl} onPick={k => actions.setFinish({ ...finish, floor: k })} />
      <Swatches label="Kitchen" options={KITCHEN_OPT} value={ki} onPick={k => actions.setFinish({ ...finish, kitchen: k })} />
      <Swatches label="Textiles" options={ACCENT_OPT} value={ac} onPick={k => actions.setFinish({ ...finish, accent: k })} />
      <p className="note">{p.name} scheme · {FLOORS_OPT[fl][0]} floor · {KITCHEN_OPT[ki][0]} kitchen · {ACCENT_OPT[ac][0]} textiles</p>
      <label className="tog"><input type="checkbox" id="togFurn" checked={furniture} onChange={e => actions.setFurniture(e.target.checked)} /> Show furniture</label>
      <label className="tog"><input type="checkbox" id="togLab" checked={labels} onChange={e => actions.setLabels(e.target.checked)} /> Show room names and sizes</label>
      <h2>Payment plan</h2>
      <div className="chips" role="group" aria-label="Payment plan">{Object.keys(PLANS).map(k => <button key={k} className="chip" aria-pressed={plan === k} onClick={() => useUI.setState({ plan: k })}>{PLANS[k].name}</button>)}</div>
      <table className="plan"><tbody>
        {PLANS[plan].rows.map(r => <tr key={r[0]}><td>{r[0]} · {Math.round(r[1] * 100)}%{r[2] && <small>{r[2]}</small>}</td><td>{money(u.price * r[1], cur)}</td></tr>)}
        <tr className="fee"><td>Registration fee, about 4%<small>Paid to the land registry, not included in the price</small></td><td>{money(u.price * .04, cur)}</td></tr>
      </tbody></table>
      <div className="row"><button className="btn ghost" onClick={() => actions.copy(location.href, 'Link copied')}>Copy link to this residence</button></div>
      <p className="note">Concept project. Prices, availability and dates are sample data.</p>
    </>
  );
}

export default function Panel() {
  const view = useUI(s => s.view), floor = useUI(s => s.floor), unit = useUI(s => s.unit), amen = useUI(s => s.amen);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [view, view === 'tower' ? 0 : floor, unit]);
  useEffect(() => { if (amen) ref.current?.querySelector('.amen-list [aria-expanded="true"]')?.scrollIntoView({ block: 'nearest' }); }, [amen]);
  return <aside id="panel" ref={ref}>{view === 'tower' ? <TowerPanel /> : view === 'floor' ? <FloorPanel /> : <UnitPanel />}</aside>;
}
