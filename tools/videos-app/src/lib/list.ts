import { areaOf, nameOf, taxonomy, topicIds, type Index, type Video } from './data';
import type { Lang } from '@/i18n/ui';

/** What a playlist is made of. It lives in the URL, so every list can be shared and reloaded. */
export type Spec = { c?: string; f?: string; q?: string; o?: 'recent'; p?: string };

export function readSpec(get: (k: string) => string | null): Spec {
  const c = get('c') ?? '', f = get('f') ?? '';
  return {
    c: topicIds.includes(c) || taxonomy.areas.some(a => a.id === c) ? c : undefined,
    f: taxonomy.formats.includes(f) ? f : undefined,
    q: get('q')?.trim().slice(0, 100) || undefined,
    o: get('o') === 'recent' ? 'recent' : undefined,
    p: get('p')?.slice(0, 40) || undefined,
  };
}
export function toQuery(spec: Spec, extra: Record<string, string | undefined> = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...spec, ...extra })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
}
export const watchHref = (spec: Spec, extra: Record<string, string | undefined> = {}) => `/watch/${toQuery(spec, extra)}`;

export const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

let titles: string[] | null = null;
/** Videos of a topic or area and search, before the format filter, best first. */
export function selectBase(index: Index, spec: Spec, tags: string[] | null, lang: Lang): Video[] {
  let out = index.videos;
  if (spec.c) {
    const wanted = new Set(topicIds.flatMap((id, i) => (id === spec.c || areaOf.get(id) === spec.c ? [i] : [])));
    out = out.filter(v => v.cats.some(c => wanted.has(c)));
  }
  if (spec.q) {
    titles ??= index.videos.map(v => norm(`${v.title} ${v.channel}`));
    const words = norm(spec.q).split(/\s+/).filter(Boolean);
    const topicText = topicIds.map(id => norm(`${nameOf(id, 'en')} ${nameOf(id, lang)}`));
    const strong: Video[] = [], weak: Video[] = [];
    for (const v of out) {
      const t = titles[v.row];
      if (words.every(w => t.includes(w))) strong.push(v);
      else {
        const all = `${t} ${tags?.[v.row] ?? ''} ${v.cats.map(c => topicText[c]).join(' ')}`;
        if (words.every(w => all.includes(w))) weak.push(v);
      }
    }
    out = [...strong, ...weak];
  }
  return out;
}
export function applyFormat(base: Video[], spec: Spec): Video[] {
  let out = base;
  if (spec.f) { const n = taxonomy.formats.indexOf(spec.f); out = out.filter(v => v.format === n); }
  if (spec.o === 'recent') out = [...out].sort((a, b) => b.lastYear - a.lastYear || a.row - b.row);
  return out;
}
/** The same seed always gives the same order, so a reload does not reshuffle the queue. */
export function shuffled<T>(list: T[], seed: number): T[] {
  const out = [...list]; let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
