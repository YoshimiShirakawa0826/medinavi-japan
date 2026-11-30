import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { departments } from '@/types';
import { clinicSummary } from '@/lib/clinic-index';
import { clinicById } from '@/lib/clinic-store';
import { ClinicDetail } from './ClinicDetail';
import Link from 'next/link';
import { SITE_URL } from '@/lib/site';
import { hasClinicCoordinates } from '@/lib/clinic-utils';
import { LANDING_TOPICS, nearestLandingArea } from '@/lib/landing';
import type { Hospital } from '@/types';

const LANGUAGE_NAMES: Record<string, string> = { ja: 'Japanese', en: 'English', zh: 'Chinese', ko: 'Korean', es: 'Spanish' };
const DAY_NAMES: Record<string, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Regular hours from the open data. Omitted when the schedule is flagged as needing confirmation. */
function openingHoursSpecification(hospital: Hospital) {
  if (hospital.careGuide?.scheduleNeedsConfirmation || !hospital.openingHours) return [];
  return Object.entries(DAY_NAMES).flatMap(([key, day]) => (hospital.openingHours?.[key] ?? [])
    .filter(slot => TIME.test(slot.start) && TIME.test(slot.end) && slot.start < slot.end)
    .map(slot => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${day}`, opens: slot.start, closes: slot.end })));
}

type Props = { params: Promise<{ id: string }> };

// Complete HTML is rendered on the first request and then cached (ISR).
// Prebuilding all 4,430 pages would produce ~44k files (~0.5 GB) per deployment.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const clinic = clinicSummary(id);
  if (!clinic) return { title: 'Clinic not found', robots: { index: false } };
  const name = clinic.en && clinic.en !== clinic.ja ? `${clinic.en} (${clinic.ja.normalize('NFKC')})` : clinic.ja.normalize('NFKC');
  const depts = clinic.departments.map(d => departments.find(x => x.id === d)?.name.en ?? d).join(', ');
  return {
    title: name,
    description: [depts, clinic.address.normalize('NFKC'), 'Address in Japanese, phone, listed hours and languages. Confirm with the clinic before visiting.']
      .filter(Boolean).join(' · '),
    alternates: { canonical: `/hospitals/${id}` },
  };
}

export default async function ClinicPage({ params }: Props) {
  const { id } = await params;
  const summary = clinicSummary(id);
  const hospital = clinicById(id);
  if (!summary || !hospital) notFound();
  const hours = openingHoursSpecification(hospital);
  // Structured data helps search engines understand the listing. Only published facts are included.
  const address = summary.address.normalize('NFKC');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: summary.ja.normalize('NFKC'),
    ...(summary.en && summary.en !== summary.ja ? { alternateName: summary.en } : {}),
    url: `${SITE_URL}/hospitals/${id}`,
    ...(summary.phone ? { telephone: summary.phone } : {}),
    address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: '東京都', streetAddress: address.replace(/^東京都/, '') },
    ...(hasClinicCoordinates(hospital.latitude, hospital.longitude) ? { geo: { '@type': 'GeoCoordinates', latitude: hospital.latitude, longitude: hospital.longitude } } : {}),
    ...(hospital.website && /^https?:\/\//.test(hospital.website) ? { sameAs: hospital.website } : {}),
    ...(hospital.supportedLanguages.length ? { availableLanguage: hospital.supportedLanguages.map(code => LANGUAGE_NAMES[code]).filter(Boolean) } : {}),
    ...(hospital.departments.length ? { medicalSpecialty: hospital.departments.map(d => departments.find(x => x.id === d)?.name.en).filter(Boolean) } : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
  };
  const nearby = nearestLandingArea(hospital.latitude, hospital.longitude);
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <ClinicDetail hospital={hospital} />
    {nearby && <nav aria-label="Nearby clinics" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 text-sm text-slate-600">
      More clinics near {nearby.name}:{' '}
      <Link href={`/clinics/${nearby.slug}`} className="text-brand-700 underline">all</Link>
      {hospital.departments.flatMap(d => {
        const topic = LANDING_TOPICS.find(t => t.kind === 'department' && t.department === d);
        return topic ? [<span key={topic.slug}> · <Link href={`/clinics/${nearby.slug}/${topic.slug}`} className="text-brand-700 underline">{topic.label}</Link></span>] : [];
      })}
      {' · '}<Link href={`/clinics/${nearby.slug}/english-speaking`} className="text-brand-700 underline">English-speaking</Link>
    </nav>}
  </>;
}
