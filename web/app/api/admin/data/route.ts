import { isAdmin } from '@/lib/auth';
import { adminData } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return Response.json({ ok: false, error: 'Sign in first.' }, { status: 401 });
  return Response.json({ ok: true, ...(await adminData()) });
}
