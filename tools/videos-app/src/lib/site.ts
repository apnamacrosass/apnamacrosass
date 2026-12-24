// The videos live inside the ApNamaCroSasS website. Both values are set when building (see README).
export const SITE = 'ApNamaCroSasS';
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
/** Folder of the main website, one level above the videos. */
export const MAIN = BASE.replace(/[^/]*$/, '') || '/';
/** Who owns the website, from tools/site.json. The videos belong to their channels. */
export const OWNER = process.env.NEXT_PUBLIC_OWNER || '', YEAR = process.env.NEXT_PUBLIC_YEAR || '';
/** Full address of the main website, and of this section. */
export const HOME = process.env.NEXT_PUBLIC_HOME || 'http://localhost:3000/', URL_HERE = `${HOME}${BASE.split('/').pop() || ''}/`;
