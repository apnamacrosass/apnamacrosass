import type { NextConfig } from 'next';

// Fully static: every page is written to ./out, so any host can serve it and there is no server to secure.
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  images: { unoptimized: true },
  poweredByHeader: false,
};
export default config;
