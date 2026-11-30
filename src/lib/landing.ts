// Server only: area × topic landing pages built from the compact search index (≈3.7 MB).
import records from '@/generated/clinic-search.json';
import { departments, type Language } from '@/types';
import { AREA_PRESETS, haversineKm } from '@/lib/areas';
import { hasClinicCoordinates, isCosmeticFocused } from '@/lib/clinic-utils';
import type { SearchRecord } from '@/lib/chat/clinic-search';

export const LANDING_RADIUS_KM = 3;
export const LANDING_LIMIT = 30;
/** Pages with fewer results than this are kept out of the index and the sitemap. */
export const MIN_INDEXABLE = 3;

export type LandingArea = { slug: string; name: string; nameJa: string; lat: number; lng: number };
const AREA_META: Record<string, { slug: string; ja: string }> = {
  'Shinjuku': { slug: 'shinjuku', ja: '新宿' },
  'Tokyo Sta.': { slug: 'tokyo-station', ja: '東京駅' },
  'Shibuya': { slug: 'shibuya', ja: '渋谷' },
  'Ikebukuro': { slug: 'ikebukuro', ja: '池袋' },
  'Ueno': { slug: 'ueno', ja: '上野' },
  'Shinagawa': { slug: 'shinagawa', ja: '品川' },
  'Asakusa': { slug: 'asakusa', ja: '浅草' },
  'Ginza': { slug: 'ginza', ja: '銀座' },
  'Akihabara': { slug: 'akihabara', ja: '秋葉原' },
  'Roppongi': { slug: 'roppongi', ja: '六本木' },
};
export const LANDING_AREAS: LandingArea[] = AREA_PRESETS.map(area => ({
  slug: AREA_META[area.name]?.slug ?? area.name.toLowerCase().replace(/[^a-z]+/g, '-'),
  name: area.name === 'Tokyo Sta.' ? 'Tokyo Station' : area.name,
  nameJa: AREA_META[area.name]?.ja ?? area.name,
  lat: area.lat, lng: area.lng,
}));

export type LandingTopic =
  | { slug: string; kind: 'language'; language: Language; label: string; headline: (area: string) => string }
  | { slug: string; kind: 'department'; department: string; label: string; labelJa: string; headline: (area: string) => string };

const LANGUAGE_TOPICS: Array<[Language, string, string]> = [
  ['en', 'english-speaking', 'English'], ['zh', 'chinese-speaking', 'Chinese'],
  ['ko', 'korean-speaking', 'Korean'], ['es', 'spanish-speaking', 'Spanish'],
];
const DEPARTMENT_SLUGS: Record<string, string> = { internal: 'internal-medicine' };

export const LANDING_TOPICS: LandingTopic[] = [
  ...LANGUAGE_TOPICS.map(([language, slug, label]) => ({
    slug, kind: 'language' as const, language, label: `${label}-speaking`,
    headline: (area: string) => `${label}-speaking clinics near ${area}`,
  })),
  ...departments.map(dept => ({
    slug: DEPARTMENT_SLUGS[dept.id] ?? dept.id, kind: 'department' as const, department: dept.id,
    label: dept.name.en, labelJa: dept.name.ja,
    headline: (area: string) => `${dept.name.en} clinics near ${area}`,
  })),
];

export type LandingClinic = {
  id: string; nameJa: string; nameEn: string; address: string; phone: string;
  departments: string[]; languages: Language[]; distanceKm: number;
};

const all = records as unknown as SearchRecord[];

export function landingArea(slug: string) { return LANDING_AREAS.find(area => area.slug === slug) ?? null; }
export function landingTopic(slug: string) { return LANDING_TOPICS.find(topic => topic.slug === slug) ?? null; }

/** Clinics within the radius of the area, nearest first. Cosmetic-focused clinics are excluded. */
export function landingClinics(area: LandingArea, topic: LandingTopic | null, limit = LANDING_LIMIT): { clinics: LandingClinic[]; total: number } {
  const matches = all.flatMap(record => {
    if (!hasClinicCoordinates(record.latitude, record.longitude)) return [];
    if (isCosmeticFocused({ name: { ...record.name, zh: record.name.en, ko: record.name.en, es: record.name.en } })) return [];
    if (topic?.kind === 'department' && !record.departments.includes(topic.department)) return [];
    if (topic?.kind === 'language' && !record.supportedLanguages.includes(topic.language)) return [];
    const distanceKm = haversineKm(area.lat, area.lng, record.latitude, record.longitude);
    if (distanceKm > LANDING_RADIUS_KM) return [];
    return [{
      id: record.id, nameJa: record.name.ja.normalize('NFKC'), nameEn: record.name.en, address: record.address.normalize('NFKC'),
      phone: record.phone, departments: record.departments, languages: record.supportedLanguages, distanceKm,
    }];
  }).sort((a, b) => a.distanceKm - b.distanceKm || a.id.localeCompare(b.id));
  return { clinics: matches.slice(0, limit), total: matches.length };
}

export function departmentName(id: string) { return departments.find(d => d.id === id)?.name.en ?? id; }

/** Every landing path with enough results to be worth indexing. */
export function indexableLandingPaths(): string[] {
  const paths: string[] = [];
  for (const area of LANDING_AREAS) {
    if (landingClinics(area, null, 0).total >= MIN_INDEXABLE) paths.push(`/clinics/${area.slug}`);
    for (const topic of LANDING_TOPICS) {
      if (landingClinics(area, topic, 0).total >= MIN_INDEXABLE) paths.push(`/clinics/${area.slug}/${topic.slug}`);
    }
  }
  return paths;
}

/** The closest landing area within the radius, if any (for links from clinic pages). */
export function nearestLandingArea(lat: number, lng: number): LandingArea | null {
  if (!hasClinicCoordinates(lat, lng)) return null;
  let best: { area: LandingArea; km: number } | null = null;
  for (const area of LANDING_AREAS) {
    const km = haversineKm(area.lat, area.lng, lat, lng);
    if (km <= LANDING_RADIUS_KM && (!best || km < best.km)) best = { area, km };
  }
  return best?.area ?? null;
}
