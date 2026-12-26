'use client';
import { useEffect, useMemo, useState } from 'react';
import type { AdminData, AdminUnit } from '@/lib/admin';
import type { LeadStatus } from '@/lib/db';
import type { Status } from '@/lib/units';

const aed = (n: number) => 'AED ' + Math.round(n).toLocaleString('en-US');
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function send(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({ ok: false, error: 'The server did not answer. Check your connection and try again.' }));
  if (!j.ok) throw new Error(j.error || 'Something went wrong. Try again.');
  return j;
}

export function AdminLogin({ configured }: { configured: boolean }) {
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await send('/api/admin/login', 'POST', { password: pw }); location.reload(); } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  return (
    <form className="ad-login" onSubmit={submit}>
      <p className="eyebrow">Altaira</p>
      <h1>Sales admin</h1>
      {configured ? (
        <>
          <label htmlFor="ad-pw">Password</label>
          <input id="ad-pw" type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
          <p className="ad-err" role="alert">{err}</p>
          <button className="btn" disabled={busy || !pw}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </>
      ) : (
        <p className="lede">The admin screen is locked because no password is set. Add <code>ADMIN_PASSWORD</code> (8 characters or more) to <code>.env.local</code>, restart the app, and reload this page.</p>
      )}
    </form>
  );
}

function UnitRow({ u, onChange }: { u: AdminUnit; onChange: (id: string, body: object) => Promise<void> }) {
  const [price, setPrice] = useState(String(u.price)), [state, setState] = useState<'' | 'saving' | 'saved'>('');
  useEffect(() => { setPrice(String(u.price)); }, [u.price]);
  const run = async (body: object) => { setState('saving'); try { await onChange(u.id, body); setState('saved'); setTimeout(() => setState(''), 1500); } catch { setState(''); setPrice(String(u.price)); } };
  const commitPrice = () => { const p = Math.round(Number(price)); if (p && p !== u.price) run({ price: p }); else setPrice(String(u.price)); };
  return (
    <tr className={u.edited ? 'edited' : ''}>
      <th scope="row"><a href={`/residences/${u.id.toLowerCase()}`} target="_blank" rel="noreferrer">{u.id}</a></th>
      <td>{u.typeLabel}</td><td>{u.floor}</td><td>{u.face === 'S' ? 'Creek' : 'Park'}</td><td>{u.sqft.toLocaleString('en-US')}</td>
      <td><input id={`price-${u.id}`} aria-label={`Price of ${u.id} in AED`} inputMode="numeric" value={price} onChange={e => setPrice(e.target.value.replace(/[^\d]/g, ''))} onBlur={commitPrice} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></td>
      <td><select id={`status-${u.id}`} aria-label={`Status of ${u.id}`} className={'s-' + u.status} value={u.status} onChange={e => run({ status: e.target.value as Status })}>
        <option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option></select></td>
      <td className="ad-act">{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : u.edited ? <button className="link" onClick={() => { setPrice(String(u.basePrice)); run({ reset: true }); }} title={`Back to ${aed(u.basePrice)}, ${u.baseStatus}`}>Reset</button> : ''}</td>
    </tr>
  );
}

export function AdminApp({ initial }: { initial: AdminData }) {
  const [data, setData] = useState(initial), [tab, setTab] = useState<'units' | 'leads'>('units'), [err, setErr] = useState('');
  const [q, setQ] = useState(''), [type, setType] = useState('all'), [status, setStatus] = useState('all');
  const refresh = async () => { const j = await send('/api/admin/data', 'GET'); setData({ units: j.units, leads: j.leads, store: j.store }); };
  const guard = async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); await refresh(); } catch (x) { setErr((x as Error).message); throw x; } };
  const changeUnit = (id: string, body: object) => guard(() => send(`/api/admin/units/${id}`, 'PATCH', body));
  const changeLead = (id: string, s: LeadStatus) => guard(() => send(`/api/admin/leads/${id}`, 'PATCH', { status: s })).catch(() => undefined);
  const count = (s: Status) => data.units.filter(u => u.status === s).length;
  const types = useMemo(() => [...new Map(data.units.map(u => [u.type, u.typeLabel]))], [data.units]);
  const rows = data.units.filter(u => (type === 'all' || u.type === type) && (status === 'all' || u.status === status) && (!q || u.id.toLowerCase().includes(q.toLowerCase()) || String(u.floor) === q));
  const fresh = data.leads.filter(l => l.status === 'new').length;
  return (
    <div className="ad-wrap">
      <header className="ad-head">
        <div><p className="eyebrow">Altaira</p><h1>Sales admin</h1></div>
        <div className="row"><a className="btn ghost sm" href="/" target="_blank" rel="noreferrer">Open the site</a><button className="btn ghost sm" onClick={async () => { await send('/api/admin/logout', 'POST'); location.reload(); }}>Sign out</button></div>
      </header>
      {data.store === 'file' && <p className="ad-note">Changes are being saved to a file on this computer. That is fine for testing. Connect Supabase before you deploy, or changes and leads will not persist.</p>}
      <dl className="ad-tiles">
        <div><dt>Available</dt><dd className="t-available">{count('available')}</dd></div><div><dt>Reserved</dt><dd className="t-reserved">{count('reserved')}</dd></div>
        <div><dt>Sold</dt><dd className="t-sold">{count('sold')}</dd></div><div><dt>New requests</dt><dd>{fresh}</dd></div>
      </dl>
      <div className="ad-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'units'} onClick={() => setTab('units')}>Residences ({data.units.length})</button>
        <button role="tab" aria-selected={tab === 'leads'} onClick={() => setTab('leads')}>Viewing requests ({data.leads.length})</button>
      </div>
      <p className="ad-err" role="alert">{err}</p>
      {tab === 'units' ? (
        <>
          <div className="ad-filters">
            <input id="ad-q" placeholder="Search by residence or level, e.g. 18B or 18" value={q} onChange={e => setQ(e.target.value)} aria-label="Search residences" />
            <select id="ad-type" value={type} onChange={e => setType(e.target.value)} aria-label="Type"><option value="all">All types</option>{types.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <select id="ad-status" value={status} onChange={e => setStatus(e.target.value)} aria-label="Status"><option value="all">Any status</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="sold">Sold</option></select>
            <span className="sub">{rows.length} shown</span>
          </div>
          <div className="ad-table"><table>
            <thead><tr><th>Residence</th><th>Type</th><th>Level</th><th>View</th><th>Sq ft</th><th>Price (AED)</th><th>Status</th><th /></tr></thead>
            <tbody>{rows.map(u => <UnitRow key={u.id} u={u} onChange={changeUnit} />)}</tbody>
          </table></div>
          <p className="note">Change a status or type a new price and press Enter. The site shows it on the next page load. Edited rows are marked, and Reset returns a residence to its original price and status.</p>
        </>
      ) : !data.leads.length ? <p className="lede">No viewing requests yet. They appear here as soon as a buyer sends the form on a residence page.</p> : (
        <div className="ad-table"><table>
          <thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Email</th><th>Residence</th><th>Choices and note</th><th>Status</th></tr></thead>
          <tbody>{data.leads.map(l => (
            <tr key={l.id} className={l.status === 'new' ? 'fresh' : ''}>
              <td>{when(l.at)}</td><th scope="row">{l.name}</th><td>{l.phone}</td><td>{l.email || '—'}</td>
              <td><a href={`/residences/${l.unitId.toLowerCase()}`} target="_blank" rel="noreferrer">{l.unitId}</a></td>
              <td className="wrap">{l.summary}{l.note ? <><br /><em>“{l.note}”</em></> : null}</td>
              <td><select id={`lead-${l.id}`} aria-label={`Status of request from ${l.name}`} value={l.status} onChange={e => changeLead(l.id, e.target.value as LeadStatus)}>
                <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></td>
            </tr>))}</tbody>
        </table></div>
      )}
    </div>
  );
}
