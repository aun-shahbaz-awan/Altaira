import type { Metadata } from 'next';
import { AdminApp, AdminLogin } from '@/components/Admin';
import { adminConfigured, isAdmin } from '@/lib/auth';
import { adminData } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sales admin', robots: { index: false, follow: false } };

export default async function AdminPage() {
  const ok = await isAdmin();
  return <div id="admin">{ok ? <AdminApp initial={await adminData()} /> : <AdminLogin configured={adminConfigured()} />}</div>;
}
