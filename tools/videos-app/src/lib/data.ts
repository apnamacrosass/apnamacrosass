import names from '@/generated/names.json';
import taxonomyJson from '@/generated/taxonomy.json';
import version from '@/generated/version.json';
import { BASE } from './site';
import { LANGS, type Lang } from '@/i18n/ui';

export type Video = { row: number; vid: string; title: string; channel: string; format: number; cats: number[]; people: number; lastYear: number };
export type Mention = [id: number, author: string, month: string, story: string, stance: number, text: string];
export type Detail = { s: string; w: string; q: [string, number, string] | null; m: Mention[]; r: number[] };
export type Area = { id: string; count: number; topics: { id: string; count: number }[] };

export const taxonomy = taxonomyJson as { total: number; formats: string[]; areas: Area[] };
export const topicIds = taxonomy.areas.flatMap(a => a.topics.map(t => t.id));
export const countOf = new Map(taxonomy.areas.flatMap(a => [[a.id, a.count] as const, ...a.topics.map(t => [t.id, t.count] as const)]));
export const areaOf = new Map(taxonomy.areas.flatMap(a => a.topics.map(t => [t.id, a.id] as const)));
export const STANCES = ['strong_rec', 'rec', 'reference', 'joke', 'critical'] as const;

const NAMES = names as Record<string, string[]>;
export const nameOf = (id: string, lang: Lang) => NAMES[id]?.[LANGS.indexOf(lang)] ?? id;
export const formatName = (f: string, lang: Lang) => nameOf(`f:${f}`, lang);
export const thumb = (vid: string) => `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;

const url = (f: string) => `${BASE}/data/${f}?v=${version.v}`;
async function get<T>(f: string): Promise<T> {
  const r = await fetch(url(f));
  if (!r.ok) throw new Error(`${f}: ${r.status}`);
  return r.json() as Promise<T>;
}
// A failed load is forgotten, so "Try again" really tries again.
function once<T>(load: () => Promise<T>) {
  let p: Promise<T> | null = null;
  return () => (p ??= load().catch(e => { p = null; throw e; }));
}

export type Index = { videos: Video[]; byId: Map<string, Video> };
export const loadIndex = once(async (): Promise<Index> => {
  type Row = [string, string, string, number, number[], number, number];
  const videos = (await get<Row[]>('index.json')).map(([vid, title, channel, format, cats, people, lastYear], row) => ({ row, vid, title, channel, format, cats, people, lastYear }));
  return { videos, byId: new Map(videos.map(v => [v.vid, v])) };
});
export const loadTags = once(() => get<string[]>('search.json'));

const shards = new Map<string, () => Promise<Record<string, unknown>>>();
async function fromShard<T>(folder: string, count: number, row: number): Promise<T> {
  const file = `${folder}/${row % count}.json`;
  if (!shards.has(file)) shards.set(file, once(() => get(file)));
  return (await shards.get(file)!())[row] as T;
}
export const loadDetail = (row: number) => fromShard<Detail>('d', version.shards, row);
/** Summary, why and quote in another language. Made once by machine, so it works on every phone. */
export type Translation = [summary: string, why: string, quote: string];
export const loadTranslation = (lang: Lang, row: number) => fromShard<Translation>(`t/${lang}`, version.tshards, row);
