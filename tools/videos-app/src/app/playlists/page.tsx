import type { Metadata } from 'next';
import { MyPlaylists } from '@/components/Pages';
export const metadata: Metadata = { title: { absolute: 'My playlists | ApNamaCroSasS' }, robots: { index: false, follow: true } };
export default function Page() { return <MyPlaylists />; }
