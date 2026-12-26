import { loadOverrides } from '@/lib/availability';
import { allUnits } from '@/lib/units';

export const dynamic = 'force-dynamic';

/* Read-only feed of every residence with its current status and price, for other systems to consume. */
export async function GET() {
  await loadOverrides();
  return Response.json(allUnits().map(({ id, floor, type, face, m2, sqft, status, price }) => ({ id, floor, type, face, m2, sqft, status, price })));
}
