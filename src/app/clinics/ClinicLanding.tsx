import Link from 'next/link';
import { ChevronRight, MapPin, Phone } from 'lucide-react';
import { internationalPhone } from '@/lib/clinic-contact';
import { SITE_URL } from '@/lib/site';
import {
  LANDING_AREAS, LANDING_RADIUS_KM, LANDING_TOPICS, departmentName, landingClinics,
  type LandingArea, type LandingTopic,
} from '@/lib/landing';

const LANGUAGE_LABEL: Record<string, string> = { ja: '日本語', en: 'English', zh: '中文', ko: '한국어', es: 'Español' };

export function landingTitle(area: LandingArea, topic: LandingTopic | null) {
  return topic ? topic.headline(area.name) : `Clinics near ${area.name}`;
}

export function landingDescription(area: LandingArea, topic: LandingTopic | null, total: number) {
  const what = topic ? topic.headline(area.name).replace(/^./, c => c.toLowerCase()) : `clinics near ${area.name}`;
  return `${total} ${what} (${area.nameJa}), Tokyo, within ${LANDING_RADIUS_KM} km. Japanese address to show a taxi driver, phone, listed hours and languages from MHLW open data. Confirm with the clinic before visiting.`;
}

export function ClinicLanding({ area, topic }: { area: LandingArea; topic: LandingTopic | null }) {
  const { clinics, total } = landingClinics(area, topic);
  const title = landingTitle(area, topic);
  const path = `/clinics/${area.slug}${topic ? `/${topic.slug}` : ''}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Clinics by area', item: `${SITE_URL}/clinics` },
          { '@type': 'ListItem', position: 2, name: area.name, item: `${SITE_URL}/clinics/${area.slug}` },
          ...(topic ? [{ '@type': 'ListItem', position: 3, name: topic.label, item: `${SITE_URL}${path}` }] : []),
        ],
      },
      {
        '@type': 'ItemList', name: title, numberOfItems: clinics.length,
        itemListElement: clinics.map((clinic, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/hospitals/${clinic.id}`, name: clinic.nameJa })),
      },
    ],
  };

  return <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex flex-wrap items-center gap-1">
      <Link href="/clinics" className="hover:underline">Clinics by area</Link><ChevronRight className="w-3 h-3" />
      {topic ? <><Link href={`/clinics/${area.slug}`} className="hover:underline">{area.name}</Link><ChevronRight className="w-3 h-3" /><span>{topic.label}</span></> : <span>{area.name}</span>}
    </nav>
    <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-slate-900">{title}</h1>
    <p className="mt-1 text-sm text-slate-600" lang="ja">{area.nameJa}{topic?.kind === 'department' ? `・${topic.labelJa}` : ''}</p>
    <p className="mt-3 text-sm text-slate-700 leading-relaxed">
      {total} {total === 1 ? 'clinic' : 'clinics'} within {LANDING_RADIUS_KM} km of {area.name}{topic?.kind === 'language' ? ` list ${topic.label.replace('-speaking', '')} among their languages` : topic ? ` list ${topic.label}` : ''} in Japan&apos;s Ministry of Health (MHLW) open data, nearest first{total > clinics.length ? ` (showing the nearest ${clinics.length})` : ''}. Cosmetic-only clinics are left out. Hours, languages and payment can change: call the clinic before you go.
    </p>
    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      Severe symptoms such as chest pain, trouble breathing or heavy bleeding: call <a href="tel:119" className="font-bold underline">119</a> now. <Link href="/emergency" className="font-semibold underline">Emergency guide</Link>
    </div>

    {clinics.length === 0
      ? <p className="mt-6 text-sm text-slate-600">No matching clinics were found in this area. <Link href="/hospitals" className="underline">Search all clinics</Link>.</p>
      : <ol className="mt-6 space-y-3">
        {clinics.map(clinic => <li key={clinic.id} className="rounded-2xl border border-slate-200 bg-white p-4">
          <Link href={`/hospitals/${clinic.id}`} className="text-base font-bold text-brand-700 hover:underline">
            {clinic.nameEn && clinic.nameEn !== clinic.nameJa ? clinic.nameEn : clinic.nameJa}
          </Link>
          {clinic.nameEn && clinic.nameEn !== clinic.nameJa && <p className="text-sm text-slate-700" lang="ja">{clinic.nameJa}</p>}
          <p className="mt-2 text-sm text-slate-600 flex gap-1.5"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /><span><span lang="ja">{clinic.address}</span> · {clinic.distanceKm.toFixed(1)} km</span></p>
          {clinic.phone && <p className="mt-1 text-sm text-slate-600 flex gap-1.5"><Phone className="w-4 h-4 shrink-0 mt-0.5" />{internationalPhone(clinic.phone)}</p>}
          <p className="mt-2 text-xs text-slate-500">
            {clinic.departments.map(departmentName).join(', ') || 'Departments not listed'}
            {clinic.languages.length > 0 && <> · Languages: {clinic.languages.map(l => LANGUAGE_LABEL[l] ?? l).join(', ')}</>}
          </p>
        </li>)}
      </ol>}

    <section className="mt-10">
      <h2 className="text-lg font-bold text-slate-900">More near {area.name}</h2>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {topic && <li><Link href={`/clinics/${area.slug}`} className="inline-block rounded-full border border-slate-200 px-3 py-1 hover:border-brand-400">All clinics</Link></li>}
        {LANDING_TOPICS.filter(t => t.slug !== topic?.slug).map(t => <li key={t.slug}>
          <Link href={`/clinics/${area.slug}/${t.slug}`} className="inline-block rounded-full border border-slate-200 px-3 py-1 hover:border-brand-400">{t.label}</Link>
        </li>)}
      </ul>
      <h2 className="mt-8 text-lg font-bold text-slate-900">{topic ? `${topic.label} in other areas` : 'Other areas'}</h2>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {LANDING_AREAS.filter(a => a.slug !== area.slug).map(a => <li key={a.slug}>
          <Link href={`/clinics/${a.slug}${topic ? `/${topic.slug}` : ''}`} className="inline-block rounded-full border border-slate-200 px-3 py-1 hover:border-brand-400">{a.name}</Link>
        </li>)}
      </ul>
    </section>
    <p className="mt-10 text-xs text-slate-500">Source: MHLW Medical Information Net (Nabii) open data. Distance is a straight line from a central point of the area. This page is a guide, not medical advice.</p>
  </div>;
}
