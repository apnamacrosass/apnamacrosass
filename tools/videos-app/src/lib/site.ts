// The videos live inside the ApNamaCroSasS website. Both values are set when building (see README).
export const SITE = 'ApNamaCroSasS';
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
/** Folder of the main website, one level above the videos. */
export const MAIN = BASE.replace(/[^/]*$/, '') || '/';
