// Turns the database (engineering/data) into the small files and the parts of the pages. Only functions: nothing is read or written here.
import { createHash } from 'node:crypto';
import { plain, words, units, searchText } from '../js/text.js';
import { projectKind, videoKind } from '../js/labels.js';

export const SECTIONS = ['semiconductors', 'humanoids'];
export const hash = text => createHash('sha256').update(text).digest('hex').slice(0, 10);

const text = value => (value === null || value === undefined ? '' : String(value).trim());
const list = (value, each = text) => (Array.isArray(value) ? value.map(each) : []);
const lines = items => items.map(item => JSON.stringify(item)).join(',\n'); // one line for each item: small, and changes stay easy to read in git

/* ---------- the same shape for every entry, so that the page code never has to ask whether something is there ---------- */
const fromWikimedia = ({ src }) => /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(src); // no other photos: their licence could not be checked
const photo = p => ({ src: text(p.src), w: p.w, h: p.h, fullW: p.fullW, alt: text(p.alt), by: text(p.by), lic: text(p.lic), licUrl: text(p.licUrl), page: text(p.page) });
const video = v => ({ id: text(v.id), title: text(v.title), by: text(v.by), kind: text(v.kind), about: text(v.about), ...(v.tall && { tall: true }) });
const source = r => ({ kind: text(r.kind), title: text(r.title), url: text(r.url) });
const project = e => ({
  id: text(e.id), name: text(e.name), kind: text(e.kind), maker: text(e.maker), country: list(e.country), place: text(e.place), year: text(e.year), topics: list(e.topics),
  line: text(e.line), explain: list(e.explain), how: list(e.how), parts: list(e.parts, part => list(part)), process: list(e.process), processNote: text(e.processNote), uses: list(e.uses),
  facts: list(e.facts, ([label, value, number]) => [text(label), text(value), Number(number) || 0]), photos: list(e.photos, photo).filter(fromWikimedia), refs: list(e.refs, source), learn: list(e.learn, source),
});

/* ---------- small files that the pages load ---------- */

/** The words of explanation, parts and uses that the card does not have, without words that are inside of another one. */
export function extraWords(entry, card) {
  const long = plain([entry.explain, entry.parts, entry.uses].flat(Infinity).join(' '));
  const all = [...new Set([...words(long), ...units(long)])].filter(word => !card.includes(word));
  return all.filter(word => !all.some(other => other !== word && other.includes(word))).sort();
}

/** The file name of an entry: its id, or a short code if the id has signs that do not belong in a file name. */
const fileName = id => (/^[\w-]+$/.test(id) ? id : hash(id));

/** Files of one section: the list for the first view, the words for the search, and one file for each entry. */
function sectionFiles(section, data, videos) {
  const files = {}, extra = [], ids = new Set(), topics = data.topics.map(({ id, name }) => ({ id: text(id), name: text(name) }));
  const entries = data.entries.map(raw => {
    const full = project(raw), { id, name, kind, maker, country, topics: own, line } = full, called = fileName(id);
    if (!id || ids.has(id)) throw new Error(`${section}: "${name}" has no id, or the id "${id}" is there twice`);
    ids.add(id);

    const clips = list(raw.videos).map(clip => videos.get(clip)).filter(Boolean);
    const file = files[`${section}.${called}.json`] = JSON.stringify({ ...full, clips }) + '\n';
    extra.push([id, extraWords(full, searchText([name, maker, country, own.map(topic => topics.find(t => t.id === topic)?.name ?? ''), line])).join(' ')]);

    const [first] = full.photos, [clip] = clips, card = { id, ...(called !== id && { file: called }), name, kind, maker, country, topics: own, line, v: hash(file) };
    if (first) { const { fullW, ...small } = first; card.photo = small; } else if (clip) card.cover = { id: clip.id, title: clip.title, by: clip.by, kind: clip.kind };
    return card;
  });
  files[`${section}-words.json`] = `{\n${extra.map(([id, found]) => `${JSON.stringify(id)}:${JSON.stringify(found)}`).join(',\n')}\n}\n`;
  files[`${section}.json`] = `{"section":${JSON.stringify(section)},"words":"${hash(files[`${section}-words.json`])}","topics":[\n${lines(topics)}\n],"entries":[\n${lines(entries)}\n]}\n`;
  return files;
}

function videoFile(data, sections) {
  const projects = SECTIONS.flatMap(section => sections[section].entries.map(entry => ({ page: `${section}.html`, id: text(entry.id), name: text(entry.name), videos: list(entry.videos) })));
  const videos = data.videos.map(raw => ({
    ...video(raw), groups: list(raw.groups),
    projects: projects.filter(({ id, videos: used }) => used.includes(raw.id) || list(raw.entries).includes(id)).map(({ page, id, name }) => ({ page, id, name })),
  }));
  return `{"groups":[\n${lines(data.groups.map(({ id, name, line }) => ({ id: text(id), name: text(name), line: text(line) })))}\n],"videos":[\n${lines(videos)}\n]}\n`;
}

/** database: { semiconductors, humanoids, videos }. Gives { 'semiconductors.json': text, … } for the folder engineering/generated. */
export function makeFiles(database) {
  const videos = new Map(database.videos.videos.map(raw => [raw.id, video(raw)]));
  return Object.assign({ 'videos.json': videoFile(database.videos, database) }, ...SECTIONS.map(section => sectionFiles(section, database[section], videos)));
}

/* ---------- parts of the pages ---------- */
export const html = value => text(value).replace(/[&<>"']/g, sign => `&#${sign.charCodeAt(0)};`);

/** The row of buttons with the number of entries behind each name. name: 'topic' or 'group'. */
function buttons(name, all, choices, items) {
  const button = (id, label, count) => `<button type="button" data-${name}="${html(id)}" value="${html(id)}" aria-pressed="${id === ''}">${html(label)} <span>${count}</span></button>`;
  return [button('', all, items.length), ...choices.map(({ id, name: label }) => button(text(id), label, items.filter(item => list(item[`${name}s`]).includes(text(id))).length))].join('\n');
}

/** The choices of a menu in alphabetical order. label: gives the name for a value. */
function options(values, label) {
  const names = [...new Set(values.map(text))].filter(Boolean).map(value => [value, label(value)]).sort((a, b) => a[1].localeCompare(b[1], 'en'));
  return names.map(([value, name]) => `<option value="${html(value)}">${html(name)}</option>`).join('\n');
}

const link = (url, name) => (/^https?:\/\//.test(text(url)) ? `<a href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(name)}</a>` : html(name));

/** The parts of semiconductors.html and humanoids.html that come from the data. "plain" is the list for browsers without JavaScript. */
export function projectParts(data) {
  const entries = data.entries.map(project);
  return {
    topics: buttons('topic', 'All topics', data.topics, entries),
    countries: options(entries.flatMap(entry => entry.country), String),
    kinds: options(entries.map(entry => entry.kind), projectKind),
    plain: entries.map(e => `<li><b>${html(e.name)}</b> ${html([e.maker, e.country.join(', ')].filter(Boolean).join(' · '))}<br>${html(e.line)} ${e.refs.slice(0, 1).map(ref => link(ref.url, ref.title)).join('')}</li>`),
    picture: entries[0]?.photos[0]?.src ?? '',
  };
}

/** The same for engineering-videos.html. */
export function videoParts(data) {
  return {
    groups: buttons('group', 'All videos', data.groups, data.videos),
    kinds: options(data.videos.map(raw => raw.kind), videoKind),
    plain: data.videos.map(raw => `<li>${link(`https://www.youtube.com/watch?v=${encodeURIComponent(text(raw.id))}`, raw.title)} ${html(raw.by)}</li>`),
    picture: data.videos.length ? `https://i.ytimg.com/vi/${encodeURIComponent(text(data.videos[0].id))}/hqdefault.jpg` : '',
  };
}
