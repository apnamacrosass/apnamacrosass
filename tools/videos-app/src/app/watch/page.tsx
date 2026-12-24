import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Watch } from '@/components/Watch';
export const metadata: Metadata = { title: { absolute: 'Video player | ApNamaCroSasS' }, robots: { index: false, follow: true } };
export default function Page() { return <Suspense><Watch /></Suspense>; }
