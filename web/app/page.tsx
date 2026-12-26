import Experience from '@/components/Experience';
import { loadOverrides } from '@/lib/availability';

export const dynamic = 'force-dynamic';   // availability is read from the database on every visit

export default async function Home() {
  return <Experience initial={{ view: 'tower' }} overrides={await loadOverrides()} />;
}
