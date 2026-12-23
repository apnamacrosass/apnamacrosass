import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VideoBrowser } from '@/components/VideoBrowser';
import { countOf, nameOf, taxonomy, topicIds } from '@/lib/data';

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...taxonomy.areas.map(a => a.id), ...topicIds].map(id => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: nameOf(id, 'en'), description: `${countOf.get(id)} videos about ${nameOf(id, 'en')}, as one auto-playing playlist.` };
}
export default async function Page({ params }: Props) {
  const { id } = await params;
  return <Suspense fallback={<h1 className="text-3xl font-extrabold">{nameOf(id, 'en')}</h1>}><VideoBrowser key={id} topic={id} /></Suspense>;
}
