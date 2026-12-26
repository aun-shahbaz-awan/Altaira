import { applyOverrides, allUnits } from '@/lib/units';
import { loadOverrides } from '@/lib/availability';

/* Read-only feed of every residence with its current status and price, for other systems to consume. */
export async function GET() {
  applyOverrides(loadOverrides());
  return Response.json(allUnits().map(({ id, floor, type, face, m2, sqft, status, price }) => ({ id, floor, type, face, m2, sqft, status, price })));
}
