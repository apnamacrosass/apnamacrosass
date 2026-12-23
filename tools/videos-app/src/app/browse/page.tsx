import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VideoBrowser } from '@/components/VideoBrowser';
export const metadata: Metadata = { title: { absolute: 'All videos | ApNamaCroSasS' } };
export default function Page() { return <Suspense><VideoBrowser /></Suspense>; }
