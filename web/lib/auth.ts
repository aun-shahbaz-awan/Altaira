/* Admin sign-in: one shared password from the ADMIN_PASSWORD environment variable and a signed, http-only session cookie.
   There is no default password. If ADMIN_PASSWORD is not set, the admin screen stays locked. */
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'altaira_admin';
const HOURS = 12;
const secret = () => process.env.ADMIN_PASSWORD || '';
const sign = (exp: number) => createHmac('sha256', 'altaira-admin:' + secret()).update(String(exp)).digest('hex');
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export const adminConfigured = () => secret().length >= 8;
export function checkPassword(input: string) { return adminConfigured() && same(createHmac('sha256', 'pw').update(input).digest('hex'), createHmac('sha256', 'pw').update(secret()).digest('hex')); }
export function newSession() { const exp = Date.now() + HOURS * 3600e3; return { value: `${exp}.${sign(exp)}`, maxAge: HOURS * 3600 }; }
export async function isAdmin() {
  if (!adminConfigured()) return false;
  const v = (await cookies()).get(COOKIE)?.value; if (!v) return false;
  const [exp, sig] = v.split('.'); const n = Number(exp);
  return !!sig && Number.isFinite(n) && n > Date.now() && same(sig, sign(n));
}
