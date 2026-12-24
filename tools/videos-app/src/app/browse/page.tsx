import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageData } from '@/components/PageData';
import { VideoBrowser } from '@/components/VideoBrowser';
export const metadata: Metadata = { title: { absolute: 'All videos | ApNamaCroSasS' }, description: 'Search and filter all videos by topic, format and language.' };
export default function Page() { return <><PageData name="All videos" about="Search and filter all videos by topic, format and language." path="browse/" /><Suspense><VideoBrowser /></Suspense></>; }
