import { cookies } from 'next/headers';
import { COOKIE, adminConfigured, checkPassword, newSession } from '@/lib/auth';

export async function POST(req: Request) {
  if (!adminConfigured()) return Response.json({ ok: false, error: 'Admin is not set up. Add ADMIN_PASSWORD (8 characters or more) to .env.local and restart.' }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(typeof body.password === 'string' ? body.password : '')) {
    await new Promise(r => setTimeout(r, 600));   // slows down guessing
    return Response.json({ ok: false, error: 'That password is not right.' }, { status: 401 });
  }
  const s = newSession();
  (await cookies()).set(COOKIE, s.value, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: s.maxAge });
  return Response.json({ ok: true });
}
