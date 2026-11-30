import type { Metadata } from 'next';
import Link from 'next/link';
import { LANDING_AREAS, LANDING_TOPICS, landingClinics } from '@/lib/landing';

export const metadata: Metadata = {
  title: 'Clinics in Tokyo by area, language and department',
  description: 'Find clinics near Shinjuku, Shibuya, Tokyo Station, Ginza, Asakusa and other Tokyo areas: English-, Chinese-, Korean- and Spanish-speaking clinics and clinics by department, from MHLW open data.',
  alternates: { canonical: '/clinics' },
};

export default function ClinicsIndexPage() {
  return <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Clinics in Tokyo by area</h1>
    <p className="mt-3 text-sm text-slate-700 leading-relaxed">Choose an area to see nearby clinics, then narrow by the language you speak or the kind of doctor you need. Listings come from Japan&apos;s Ministry of Health (MHLW) open data. Always call the clinic before you go. For severe symptoms, call <a href="tel:119" className="font-bold underline">119</a>.</p>
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      {LANDING_AREAS.map(area => <section key={area.slug} className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-bold"><Link href={`/clinics/${area.slug}`} className="text-brand-700 hover:underline">{area.name}</Link> <span className="text-sm font-medium text-slate-500" lang="ja">{area.nameJa}</span></h2>
        <p className="text-xs text-slate-500">{landingClinics(area, null, 0).total} clinics within 3 km</p>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {LANDING_TOPICS.map(topic => <li key={topic.slug}><Link href={`/clinics/${area.slug}/${topic.slug}`} className="text-slate-700 hover:underline">{topic.label}</Link></li>)}
        </ul>
      </section>)}
    </div>
  </div>;
}
