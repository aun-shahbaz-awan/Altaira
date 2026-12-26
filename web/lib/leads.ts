import { promises as fs } from 'fs';
import path from 'path';

export type Lead = { id: string; at: string; unitId: string; name: string; phone: string; email?: string; note?: string; summary?: string };

/* Where viewing requests go.
   1. If LEAD_WEBHOOK_URL is set, each lead is POSTed there as JSON (a CRM, Zapier, Make, a WhatsApp gateway).
   2. Each lead is also appended to .data/leads.jsonl. That file only persists on a server with a real disk,
      so on serverless hosting set the webhook or replace this function with a database insert. */
export async function saveLead(lead: Lead) {
  let delivered = false;
  const hook = process.env.LEAD_WEBHOOK_URL;
  if (hook) {
    try { const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(lead) }); delivered = r.ok; }
    catch { /* fall through to the file */ }
  }
  try {
    const dir = path.join(process.cwd(), '.data'); await fs.mkdir(dir, { recursive: true });
    await fs.appendFile(path.join(dir, 'leads.jsonl'), JSON.stringify(lead) + '\n'); delivered = true;
  } catch { /* read-only file system */ }
  if (!delivered) throw new Error('Lead could not be stored');
}
