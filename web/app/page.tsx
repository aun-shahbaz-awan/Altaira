import Experience from '@/components/Experience';
import { loadOverrides } from '@/lib/availability';

export default function Home() {
  return <Experience initial={{ view: 'tower' }} overrides={loadOverrides()} />;
}
