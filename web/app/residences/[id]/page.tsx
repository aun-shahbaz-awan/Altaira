import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Experience from '@/components/Experience';
import { TYPES } from '@/data/altaira';
import { loadOverrides } from '@/lib/availability';
import { money, area } from '@/lib/format';
import { applyOverrides, findUnit } from '@/lib/units';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  applyOverrides(loadOverrides());
  const u = findUnit((await params).id);
  if (!u) return { title: 'Residence not found' };
  const t = TYPES[u.type];
  return { title: `Residence ${u.id} · ${t.label}`, description: `${t.label} on level ${u.floor}, ${area(u.m2, 'sqft')}, ${money(u.price, 'AED')}. Walk through it in 3D.` };
}

export default async function ResidencePage({ params }: Props) {
  applyOverrides(loadOverrides());
  const u = findUnit((await params).id);
  if (!u) notFound();
  return <Experience initial={{ view: 'unit', floor: u.floor, unit: u.id }} overrides={loadOverrides()} />;
}
