import { saveLead } from '@/lib/leads';
import { loadOverrides } from '@/lib/availability';
import { findUnit } from '@/lib/units';

const clean = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Send the request as JSON.' }, { status: 400 }); }
  await loadOverrides();
  const unit = findUnit(clean(body.unitId, 8));
  const name = clean(body.name, 120), phone = clean(body.phone, 40), email = clean(body.email, 160);
  if (!unit) return Response.json({ ok: false, error: 'That residence does not exist.' }, { status: 400 });
  if (!name || phone.replace(/\D/g, '').length < 7) return Response.json({ ok: false, error: 'Add your name and a phone number with at least 7 digits.' }, { status: 400 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Response.json({ ok: false, error: 'That email address does not look right.' }, { status: 400 });
  const lead = { id: crypto.randomUUID(), at: new Date().toISOString(), unitId: unit.id, name, phone, email, note: clean(body.note, 1000), summary: clean(body.summary, 300), status: 'new' as const };
  try { await saveLead(lead); } catch (e) { console.error(e); return Response.json({ ok: false, error: 'We could not save your request. Please try again.' }, { status: 500 }); }
  return Response.json({ ok: true, id: lead.id });
}
