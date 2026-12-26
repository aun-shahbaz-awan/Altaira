/* Units are generated from the project data, then availability.json can override status or price per residence. */
import { LAYOUTS, SLOTS, TYPES, FH, TOP, type UnitType } from '@/data/altaira';

export type Status = 'available' | 'reserved' | 'sold';
export type Override = { status?: Status; price?: number };
export type Unit = {
  id: string; floor: number; letter: string; type: UnitType; face: 'S' | 'N';
  x0: number; x1: number; z0: number; z1: number; m2: number; balc: number; sqft: number;
  status: Status; price: number; corner: boolean;
};

export const floorKind = (f: number) => f <= 3 ? 'podium' : f === 25 ? 'pool' : f === TOP ? 'crown' : f >= 40 ? 'sky' : 'typ';
export const floorRot = (f: number) => Math.max(0, f - 4) * 0.016;
export const floorY = (f: number) => (f - 1) * FH;
export function rnd(seed: number) {
  let t = seed + 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

let overrides: Record<string, Override> = {};
let cache: Record<number, Unit[]> = {};
let all: Unit[] | null = null;

/* Call once with the contents of data/availability.json before reading units. */
export function applyOverrides(o: Record<string, Override> | null | undefined) { overrides = o || {}; cache = {}; all = null; }

export function unitsOf(f: number): Unit[] {
  if (cache[f]) return cache[f];
  const slots = SLOTS[floorKind(f)] || [];
  return cache[f] = slots.map((s, i) => {
    const [letter, type, face, x0, x1] = s, L = LAYOUTS[type];
    const m2 = L.w * L.d, balc = L.w * 1.8, sqft = Math.round(m2 * 10.7639), corner = x0 === -22 || x1 === 22;
    const r = rnd(f * 97 + i * 13 + 5);
    let status: Status = r < .56 ? 'available' : r < .72 ? 'reserved' : 'sold';
    let price = Math.round(sqft * TYPES[type].rate * (1 + .006 * (f - 4)) * (face === 'S' ? 1.08 : 1) * (corner ? 1.03 : 1) / 1000) * 1000;
    const id = f + letter, o = overrides[id];
    if (o) { if (o.status) status = o.status; if (o.price) price = o.price; }
    return { id, floor: f, letter, type, face, x0, x1, z0: face === 'S' ? 1 : -11, z1: face === 'S' ? 11 : -1, m2, balc, sqft, status, price, corner };
  });
}
export const RES_FLOORS: number[] = []; for (let f = 4; f < TOP; f++) if ((SLOTS[floorKind(f)] || []).length) RES_FLOORS.push(f);
export function allUnits(): Unit[] { return all || (all = RES_FLOORS.flatMap(unitsOf)); }
export const findUnit = (id: string | null | undefined) => id ? allUnits().find(u => u.id === String(id).toUpperCase()) : undefined;
export function priceRange() {
  const us = allUnits(), av = us.filter(u => u.status === 'available');
  return { min: Math.min(...(av.length ? av : us).map(u => u.price)), max: Math.max(...us.map(u => u.price)) };
}
