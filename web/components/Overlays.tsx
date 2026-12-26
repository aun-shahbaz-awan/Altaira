'use client';
import { useEffect, useState } from 'react';
import { ACCENT_OPT, FLOORS_OPT, KITCHEN_OPT, PALETTES, PLANS, TYPES } from '@/data/altaira';
import { area, money, perArea } from '@/lib/format';
import { actions, eng, useUI } from '@/lib/store';
import { findUnit, type Unit } from '@/lib/units';

const close = () => useUI.setState({ overlay: null });

export function Shortlist() {
  const { overlay, shortlist, cur, areaUnit } = useUI();
  const on = overlay === 'drawer', us = shortlist.map(findUnit).filter(Boolean) as Unit[];
  const best = Math.min(...us.map(u => u.price / u.sqft));
  const row = (h: string, fn: (u: Unit) => React.ReactNode, mark?: (u: Unit) => boolean) =>
    <tr><th scope="row">{h}</th>{us.map(u => <td key={u.id} className={mark?.(u) ? 'best' : ''}>{fn(u)}</td>)}</tr>;
  return (
    <>
      <div id="scrim" className={overlay ? 'on' : ''} onClick={close} />
      <aside id="drawer" className={on ? 'on' : ''} aria-label="Shortlist" aria-hidden={!on}>
        <header><h2>Shortlist</h2><button className="x" onClick={close} aria-label="Close shortlist">✕</button></header>
        <div id="drawerBody">
          {!us.length ? <p className="lede">Nothing here yet. Open a residence and choose “+ Shortlist” to compare homes side by side.</p> : (
            <>
              <div className="cmp"><table>
                <thead><tr><th />{us.map(u => <th key={u.id} scope="col">{u.id}</th>)}</tr></thead>
                <tbody>
                  {row('Type', u => TYPES[u.type].label)}{row('Level', u => u.floor)}{row('Outlook', u => u.face === 'S' ? 'Creek and skyline' : 'Park and city')}
                  {row('Interior', u => area(u.m2, areaUnit))}{row('Balcony', u => area(u.balc, areaUnit))}{row('Price', u => money(u.price, cur))}
                  {row('Rate', u => perArea(u, cur, areaUnit), u => us.length > 1 && u.price / u.sqft === best)}
                  {row('Status', u => <span className={'st ' + u.status}>{u.status}</span>)}
                  {row('', u => <><button className="btn sm" onClick={() => { close(); eng()?.go('unit', u.id); }}>Open</button>{' '}<button className="btn ghost sm" onClick={() => actions.toggleShortlist(u.id)}>Remove</button></>)}
                </tbody>
              </table></div>
              <p className="note" style={{ marginTop: 14 }}>The lowest rate is marked in green. Your shortlist is kept in this browser only.</p>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export function Enquiry() {
  const { overlay, unit, finish, plan, cur } = useUI();
  const on = overlay === 'dialog', u = findUnit(unit);
  const [form, setForm] = useState({ name: '', phone: '', email: '', note: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle'), [err, setErr] = useState('');
  useEffect(() => { if (on) { setState('idle'); setErr(''); } }, [on, unit]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  if (!u) return <div id="dialog" aria-hidden />;
  const p = PALETTES[finish.palette];
  const summary = `${p.name} scheme, ${FLOORS_OPT[finish.floor || p.floor][0].toLowerCase()} floor, ${KITCHEN_OPT[finish.kitchen || p.kitchen][0].toLowerCase()} kitchen, ${ACCENT_OPT[finish.accent || p.accent][0].toLowerCase()} textiles · ${PLANS[plan].name} plan`;
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value }) });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (!form.name.trim() || form.phone.replace(/\D/g, '').length < 7) { setErr('Add your name and a phone number with at least 7 digits so the team can reach you.'); return; }
    setState('sending');
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unitId: u!.id, ...form, summary }) });
      const j = await r.json(); if (!j.ok) throw new Error(j.error);
      setState('done');
    } catch (x) { setState('idle'); setErr(x instanceof Error && x.message ? x.message : 'We could not send your request. Check your connection and try again.'); }
  }
  return (
    <div id="dialog" className={on ? 'on' : ''} role="dialog" aria-modal="true" aria-labelledby="dlgT" aria-hidden={!on}>
      <header><h2 id="dlgT">{state === 'done' ? 'Request received' : 'Request a viewing'}</h2><button className="x" onClick={close} aria-label="Close">✕</button></header>
      {state === 'done' ? (
        <div className="done">
          <p className="lede">Thank you, {form.name.trim().split(' ')[0]}. Your request for residence {u.id} has been received. The sales team will contact you on {form.phone.trim()}.</p>
          <div className="row"><button className="btn" onClick={close}>Done</button></div>
        </div>
      ) : (
        <form id="enq" noValidate onSubmit={submit}>
          <div className="sum"><b>Residence {u.id} · {TYPES[u.type].label} · {money(u.price, cur)}</b>{summary}</div>
          <label>Full name<input id="f-name" name="name" autoComplete="name" required {...field('name')} /></label>
          <label>Phone or WhatsApp<input id="f-phone" name="phone" autoComplete="tel" inputMode="tel" required {...field('phone')} /></label>
          <label>Email<input id="f-email" name="email" type="email" autoComplete="email" {...field('email')} /></label>
          <label>Anything we should prepare<textarea id="f-note" name="note" {...field('note')} /></label>
          <p className="note" role="alert">{err}</p>
          <button className="btn" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my request'}</button>
        </form>
      )}
    </div>
  );
}

export function Toast() {
  const toast = useUI(s => s.toast);
  return <div id="toast" role="status" className={toast ? 'on' : ''}>{toast}</div>;
}
