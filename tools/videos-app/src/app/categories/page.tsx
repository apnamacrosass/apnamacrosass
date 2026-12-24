import type { Metadata } from 'next';
import { Directory } from '@/components/Pages';
import { PageData } from '@/components/PageData';
export const metadata: Metadata = { title: { absolute: 'Video categories | ApNamaCroSasS' }, description: 'All 150 topics of the videos, in 16 areas.' };
export default function Page() { return <><PageData name="Video categories" about="All 150 topics of the videos, in 16 areas." path="categories/" /><Directory /></>; }
