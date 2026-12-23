import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Watch } from '@/components/Watch';
export const metadata: Metadata = { title: { absolute: 'Video player | ApNamaCroSasS' } };
export default function Page() { return <Suspense><Watch /></Suspense>; }
