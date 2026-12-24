import type { NextConfig } from 'next';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';

// Name, year and address of the whole website: change them in tools/site.json and nowhere else.
const site = JSON.parse(readFileSync('../site.json', 'utf8'));

// The number of a build comes from its content: the same sources give the same files.
const all = (d: string): string[] => readdirSync(d).sort().flatMap(f => statSync(`${d}/${f}`).isDirectory() ? all(`${d}/${f}`) : [`${d}/${f}`]);
const number = () => { const h = createHash('sha256'); for (const f of [...all('src'), ...all('public'), 'package-lock.json', '../site.json']) h.update(f).update(readFileSync(f)); return h.digest('hex').slice(0, 20); };

// Fully static: every page is written to ./out, so any host can serve it and there is no server to secure.
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  images: { unoptimized: true },
  poweredByHeader: false,
  generateBuildId: async () => number(),
  env: { NEXT_PUBLIC_OWNER: site.owner, NEXT_PUBLIC_YEAR: String(site.year), NEXT_PUBLIC_HOME: site.url },
};
export default config;
