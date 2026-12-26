import { isAdmin } from '@/lib/auth';
import { db, type LeadStatus } from '@/lib/db';

const STATUSES: LeadStatus[] = ['new', 'contacted', 'closed'];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return Response.json({ ok: false, error: 'Sign in first.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (!STATUSES.includes(body.status)) return Response.json({ ok: false, error: 'Status must be new, contacted or closed.' }, { status: 400 });
  try { if (!(await db().setLeadStatus((await params).id, body.status))) return Response.json({ ok: false, error: 'That request no longer exists.' }, { status: 404 }); }
  catch (e) { console.error(e); return Response.json({ ok: false, error: 'The change could not be saved. Try again.' }, { status: 500 }); }
  return Response.json({ ok: true });
}
