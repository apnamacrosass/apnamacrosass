import type { Metadata } from 'next';
import { MyPlaylists } from '@/components/Pages';
export const metadata: Metadata = { title: { absolute: 'My playlists | ApNamaCroSasS' } };
export default function Page() { return <MyPlaylists />; }
