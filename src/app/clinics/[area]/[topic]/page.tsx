import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LANDING_AREAS, LANDING_TOPICS, MIN_INDEXABLE, landingArea, landingClinics, landingTopic } from '@/lib/landing';
import { ClinicLanding, landingDescription, landingTitle } from '../../ClinicLanding';

type Props = { params: Promise<{ area: string; topic: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return LANDING_AREAS.flatMap(area => LANDING_TOPICS.map(topic => ({ area: area.slug, topic: topic.slug })));
}

async function resolve(params: Props['params']) {
  const { area: areaSlug, topic: topicSlug } = await params;
  const area = landingArea(areaSlug);
  const topic = landingTopic(topicSlug);
  return area && topic ? { area, topic } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await resolve(params);
  if (!found) return { title: 'Not found', robots: { index: false } };
  const { area, topic } = found;
  const { total } = landingClinics(area, topic, 0);
  return {
    title: `${landingTitle(area, topic)} (${area.nameJa}), Tokyo`,
    description: landingDescription(area, topic, total),
    alternates: { canonical: `/clinics/${area.slug}/${topic.slug}` },
    ...(total < MIN_INDEXABLE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function AreaTopicPage({ params }: Props) {
  const found = await resolve(params);
  if (!found) notFound();
  return <ClinicLanding area={found.area} topic={found.topic} />;
}
