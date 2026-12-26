import { TYPES } from '@/data/altaira';
import { db, type Lead } from './db';
import { applyOverrides, allUnits, type Override, type Status } from './units';

export type AdminUnit = { id: string; floor: number; type: string; typeLabel: string; face: 'S' | 'N'; sqft: number; status: Status; price: number; basePrice: number; baseStatus: Status; edited: boolean };
export type AdminData = { units: AdminUnit[]; leads: Lead[]; store: 'supabase' | 'file' };

/* Everything the admin screen shows: each residence with its live and original values, and all leads. */
export async function adminData(): Promise<AdminData> {
  const store = db(), overrides: Record<string, Override> = await store.getOverrides();
  applyOverrides({}); const base = new Map(allUnits().map(u => [u.id, { price: u.price, status: u.status }]));
  applyOverrides(overrides);
  const units = allUnits().map(u => ({ id: u.id, floor: u.floor, type: u.type, typeLabel: TYPES[u.type].label, face: u.face, sqft: u.sqft, status: u.status, price: u.price,
    basePrice: base.get(u.id)!.price, baseStatus: base.get(u.id)!.status, edited: !!overrides[u.id] }));
  return { units, leads: await store.listLeads(), store: store.kind };
}
