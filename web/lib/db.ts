/* Storage for availability overrides and leads.
   With SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) set, it uses Supabase (run supabase/schema.sql once).
   Without them it uses a local file, .data/db.json, so the admin screen works on a laptop with no setup.
   The local file does not persist on serverless hosting such as Vercel. Use Supabase there. */
import { promises as fs } from 'fs';
import path from 'path';
import seed from '@/data/availability.json';
import type { Override, Status } from './units';

export type LeadStatus = 'new' | 'contacted' | 'closed';
export type Lead = { id: string; at: string; unitId: string; name: string; phone: string; email?: string; note?: string; summary?: string; status: LeadStatus };
export interface Store {
  kind: 'supabase' | 'file';
  getOverrides(): Promise<Record<string, Override>>;
  setOverride(unitId: string, o: Override | null): Promise<void>;
  listLeads(): Promise<Lead[]>;
  addLead(lead: Lead): Promise<void>;
  setLeadStatus(id: string, status: LeadStatus): Promise<boolean>;
}

/* data/availability.json stays as the starting point. Anything saved from the admin screen wins over it. */
function seedOverrides(): Record<string, Override> {
  const out: Record<string, Override> = {};
  for (const [k, v] of Object.entries(seed as Record<string, unknown>)) if (!k.startsWith('_') && v && typeof v === 'object') out[k.toUpperCase()] = v as Override;
  return out;
}

/* ---------- Local file ---------- */
type FileData = { overrides: Record<string, Override>; leads: Lead[] };
const FILE = path.join(process.cwd(), '.data', 'db.json');
let queue: Promise<unknown> = Promise.resolve();
async function readFile(): Promise<FileData> {
  try { const d = JSON.parse(await fs.readFile(FILE, 'utf8')); return { overrides: d.overrides || {}, leads: d.leads || [] }; } catch { return { overrides: {}, leads: [] }; }
}
function mutate<T>(fn: (d: FileData) => T): Promise<T> {
  const run = queue.then(async () => { const d = await readFile(), r = fn(d); await fs.mkdir(path.dirname(FILE), { recursive: true }); await fs.writeFile(FILE, JSON.stringify(d, null, 2)); return r; });
  queue = run.catch(() => undefined); return run;
}
const fileStore: Store = {
  kind: 'file',
  async getOverrides() { return { ...seedOverrides(), ...(await readFile()).overrides }; },
  async setOverride(id, o) { await mutate(d => { if (o && (o.status || o.price)) d.overrides[id] = o; else delete d.overrides[id]; }); },
  async listLeads() { return (await readFile()).leads.sort((a, b) => b.at.localeCompare(a.at)); },
  async addLead(lead) { await mutate(d => { d.leads.push(lead); }); },
  async setLeadStatus(id, status) { return mutate(d => { const l = d.leads.find(x => x.id === id); if (l) l.status = status; return !!l; }); }
};

/* ---------- Supabase, through its REST API so no extra package is needed ---------- */
function supabaseStore(url: string, key: string): Store {
  const call = async (pathAndQuery: string, init: RequestInit = {}) => {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${pathAndQuery}`, { ...init, cache: 'no-store',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.status === 204 ? null : r.json().catch(() => null);
  };
  return {
    kind: 'supabase',
    async getOverrides() {
      const rows = (await call('unit_overrides?select=unit_id,status,price')) as { unit_id: string; status: Status | null; price: number | null }[];
      const out = seedOverrides(); for (const r of rows) out[r.unit_id] = { ...(r.status ? { status: r.status } : {}), ...(r.price ? { price: r.price } : {}) }; return out;
    },
    async setOverride(id, o) {
      if (o && (o.status || o.price)) await call('unit_overrides', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ unit_id: id, status: o.status ?? null, price: o.price ?? null, updated_at: new Date().toISOString() }) });
      else await call(`unit_overrides?unit_id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    },
    async listLeads() {
      const rows = (await call('leads?select=*&order=created_at.desc&limit=1000')) as Record<string, string>[];
      return rows.map(r => ({ id: r.id, at: r.created_at, unitId: r.unit_id, name: r.name, phone: r.phone, email: r.email || '', note: r.note || '', summary: r.summary || '', status: (r.status || 'new') as LeadStatus }));
    },
    async addLead(l) {
      await call('leads', { method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ id: l.id, created_at: l.at, unit_id: l.unitId, name: l.name, phone: l.phone, email: l.email || null, note: l.note || null, summary: l.summary || null, status: l.status }) });
    },
    async setLeadStatus(id, status) {
      const rows = await call(`leads?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status }) });
      return Array.isArray(rows) && rows.length > 0;
    }
  };
}

export function db(): Store {
  /* The URL may come from either name. The key must be the secret (service role) key: the publishable key cannot read these tables. */
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  return url && key ? supabaseStore(url, key) : fileStore;
}
