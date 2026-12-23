import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Shell } from '@/components/Shell';
import { BOOT } from '@/lib/i18n-boot';
import { MAIN, SITE } from '@/lib/site';
import './globals.css';

// GitHub Pages cannot send headers, so the content policy travels with the page.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com; frame-src https://www.youtube.com; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

export const metadata: Metadata = {
  applicationName: SITE,
  manifest: `${MAIN}manifest.webmanifest`,
  icons: { icon: `${MAIN}assets/ams-logo.svg`, apple: `${MAIN}assets/icon-192.png` },
  referrer: 'strict-origin-when-cross-origin',
  title: { default: '6,454 videos in auto-playing playlists | ApNamaCroSasS', template: '%s videos | ApNamaCroSasS' },
  description: 'The videos Hacker News keeps recommending, sorted into 150 topics. Pick one and press play. In English, Hindi, Japanese, Arabic, French and Spanish.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" data-theme="dark" suppressHydrationWarning>
      <head>{process.env.NODE_ENV === 'production' && <meta httpEquiv="Content-Security-Policy" content={CSP} />}<script dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
