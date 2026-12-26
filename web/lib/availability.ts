import { db } from './db';
import { applyOverrides, type Override } from './units';

/* The one place availability comes from: the database, read fresh on every request. */
export async function loadOverrides(): Promise<Record<string, Override>> {
  let o: Record<string, Override> = {};
  try { o = await db().getOverrides(); } catch (e) { console.error('Could not load availability, showing defaults.', e); }
  applyOverrides(o);
  return o;
}
