import raw from '@/data/availability.json';
import type { Override } from './units';

/* The one place availability comes from. Swap this for a database or CMS call when sales goes live. */
export function loadOverrides(): Record<string, Override> {
  const out: Record<string, Override> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (!k.startsWith('_') && v && typeof v === 'object') out[k.toUpperCase()] = v as Override;
  return out;
}
