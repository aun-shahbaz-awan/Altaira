import { AED_PER_USD } from '@/data/altaira';
import type { Unit } from './units';

export type Cur = 'AED' | 'USD';
export type AreaUnit = 'sqft' | 'm2';

export function money(aed: number, cur: Cur, short = false) {
  const v = cur === 'USD' ? aed / AED_PER_USD : aed;
  return cur + ' ' + (short ? (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1e3) + 'K') : Math.round(v).toLocaleString('en-US'));
}
export const area = (m2: number, unit: AreaUnit) => unit === 'sqft' ? Math.round(m2 * 10.7639).toLocaleString('en-US') + ' sq ft' : Math.round(m2) + ' m²';
export const perArea = (u: Unit, cur: Cur, unit: AreaUnit) => unit === 'sqft' ? money(u.price / u.sqft, cur) + ' / sq ft' : money(u.price / u.m2, cur) + ' / m²';
export function timeLabel(h: number) {
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  const part = h < 6 ? 'Night' : h < 7.6 ? 'Sunrise' : h < 11 ? 'Morning' : h < 15 ? 'Midday' : h < 17 ? 'Afternoon' : h < 18.6 ? 'Golden hour' : h < 19.7 ? 'Dusk' : 'Night';
  return `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'} · ${part}`;
}
