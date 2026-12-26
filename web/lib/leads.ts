import { db, type Lead } from './db';

/* Stores a viewing request, and also forwards it to LEAD_WEBHOOK_URL when that is set (a CRM, Zapier, Make, a WhatsApp gateway). */
export async function saveLead(lead: Lead) {
  await db().addLead(lead);
  const hook = process.env.LEAD_WEBHOOK_URL;
  if (hook) { try { await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) }); } catch (e) { console.error('Lead webhook failed', e); } }
}
