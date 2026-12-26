import { isAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { loadOverrides } from '@/lib/availability';
import { findUnit, type Override, type Status } from '@/lib/units';

const STATUSES: Status[] = ['available', 'reserved', 'sold'];

/* Body: { status?, price? } to change a residence, or { reset: true } to return it to its original values. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ ok: false, error: 'Sign in first.' }, { status: 401 });
  const overrides = await loadOverrides(), unit = findUnit((await params).id);
  if (!unit) return Response.json({ ok: false, error: 'That residence does not exist.' }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  try {
    if (body.reset) { await db().setOverride(unit.id, null); return Response.json({ ok: true }); }
    const next: Override = { ...(overrides[unit.id] || {}) };
    if (body.status !== undefined) { if (!STATUSES.includes(body.status)) return Response.json({ ok: false, error: 'Status must be available, reserved or sold.' }, { status: 400 }); next.status = body.status; }
    if (body.price !== undefined) { const p = Math.round(Number(body.price)); if (!Number.isFinite(p) || p < 100000 || p > 500000000) return Response.json({ ok: false, error: 'Enter a price between AED 100,000 and AED 500,000,000.' }, { status: 400 }); next.price = p; }
    await db().setOverride(unit.id, next);
  } catch (e) { console.error(e); return Response.json({ ok: false, error: 'The change could not be saved. Try again.' }, { status: 500 }); }
  return Response.json({ ok: true });
}
