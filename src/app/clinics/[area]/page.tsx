import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LANDING_AREAS, MIN_INDEXABLE, landingArea, landingClinics } from '@/lib/landing';
import { ClinicLanding, landingDescription, landingTitle } from '../ClinicLanding';

type Props = { params: Promise<{ area: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return LANDING_AREAS.map(area => ({ area: area.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const area = landingArea((await params).area);
  if (!area) return { title: 'Not found', robots: { index: false } };
  const { total } = landingClinics(area, null, 0);
  return {
    title: `${landingTitle(area, null)} (${area.nameJa}), Tokyo`,
    description: landingDescription(area, null, total),
    alternates: { canonical: `/clinics/${area.slug}` },
    ...(total < MIN_INDEXABLE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function AreaPage({ params }: Props) {
  const area = landingArea((await params).area);
  if (!area) notFound();
  return <ClinicLanding area={area} topic={null} />;
}
