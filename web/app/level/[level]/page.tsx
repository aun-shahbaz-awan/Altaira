import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Experience from '@/components/Experience';
import { loadOverrides } from '@/lib/availability';
import { unitsOf } from '@/lib/units';

type Props = { params: Promise<{ level: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = Number((await params).level);
  await loadOverrides();
  const us = unitsOf(f), av = us.filter(u => u.status === 'available').length;
  return { title: `Level ${f}`, description: `${av} of ${us.length} residences available on level ${f} of Altaira.` };
}

export default async function LevelPage({ params }: Props) {
  const f = Number((await params).level);
  const overrides = await loadOverrides();
  if (!Number.isInteger(f) || !unitsOf(f).length) notFound();
  return <Experience initial={{ view: 'floor', floor: f }} overrides={overrides} />;
}
