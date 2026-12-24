// Is the database complete and does it keep its promises? (engineering/data)
import assert from 'node:assert/strict';
import { SECTIONS } from './setup.mjs';

const KINDS = ['technology', 'machine', 'factory', 'lab', 'chip', 'robot', 'component', 'software', 'event'];
const VIDEO_KINDS = ['maker', 'university', 'research', 'museum', 'agency', 'press', 'community'];
const SOURCE_KINDS = ['official', 'paper', 'museum', 'encyclopedia', 'code', 'press', 'agency'];

const filled = value => typeof value === 'string' && value.trim() !== '';
const texts = value => Array.isArray(value) && value.every(filled);
const web = value => { try { return /^https?:$/.test(new URL(value).protocol); } catch { return false; } };
const host = value => { try { return new URL(value).hostname; } catch { return ''; } };
const unique = values => new Set(values).size === values.length;

/** Collects everything that is wrong, so that one run shows all mistakes. */
function collect(check) { const wrong = []; check((right, message) => { if (!right) wrong.push(message); }); assert.deepEqual(wrong, []); }

export const tests = {
  'every entry has all its fields': ({ data }) => collect(expect => {
    for (const section of SECTIONS) {
      const { section: name, topics, entries } = data[section], topicIds = topics.map(topic => topic.id);
      expect(name === section, `${section}: wrong section name ${name}`);
      expect(entries.length > 0 && unique(entries.map(entry => entry.id)), `${section}: ids are missing or there twice`);
      expect(unique(topicIds) && topics.every(topic => filled(topic.id) && filled(topic.name)), `${section}: topics`);
      for (const e of entries) {
        const at = `${section} ${e.id}:`;
        expect(/^[\w-]+$/.test(e.id), `${at} id cannot be used in an address`);
        for (const key of ['name', 'maker', 'line']) expect(filled(e[key]), `${at} no ${key}`);
        for (const key of ['country', 'explain', 'how', 'uses']) expect(texts(e[key]) && e[key].length > 0, `${at} ${key}`);
        for (const key of ['place', 'year']) expect(typeof e[key] === 'string', `${at} ${key} is no text`);
        expect(KINDS.includes(e.kind), `${at} unknown kind ${e.kind}`);
        expect(e.topics.length > 0 && e.topics.every(id => topicIds.includes(id)), `${at} unknown topic in ${e.topics}`);
        expect(e.parts.length > 0 && e.parts.every(part => part.length === 2 && texts(part)), `${at} parts`);
        expect(e.process === null ? filled(e.processNote) : texts(e.process) && e.process.length > 0, `${at} neither process nor note`);
        expect(e.facts.every(([label, value, number]) => filled(label) && filled(value) && Number.isInteger(number) && number >= 0 && number <= e.refs.length), `${at} facts`);
        expect(e.refs.length > 0 && e.refs.every(ref => filled(ref.title) && web(ref.url)), `${at} references`);
        for (const { kind } of e.refs) expect(SOURCE_KINDS.includes(kind), `${at} unknown kind of reference: ${kind}`);
        expect(e.learn.every(item => filled(item.title) && web(item.url)), `${at} learning resources`);
        expect(e.photos.length + e.videos.length > 0, `${at} neither photo nor video`);
      }
    }
  }),

  'every photo has an author, a licence and a page on Wikimedia Commons': ({ data }) => collect(expect => {
    for (const { id, photos } of SECTIONS.flatMap(section => data[section].entries)) for (const p of photos) {
      expect(['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(host(p.src)), `${id}: photo from ${host(p.src)}`);
      expect(host(p.page) === 'commons.wikimedia.org', `${id}: photo page on ${host(p.page)}`);
      expect(filled(p.by) && filled(p.lic) && web(p.licUrl) && filled(p.alt), `${id}: author, licence or description is missing`);
      expect([p.w, p.h, p.fullW, p.fullH].every(size => size > 0) && p.w <= 500, `${id}: photo size ${p.w} × ${p.h}`);
    }
  }),

  'videos and entries belong together in both directions': ({ data }) => collect(expect => {
    const { groups, videos } = data.videos, entries = SECTIONS.flatMap(section => data[section].entries), ids = new Set(videos.map(video => video.id));
    expect(ids.size === videos.length && videos.every(video => /^[\w-]{11}$/.test(video.id)), 'video ids');
    for (const v of videos) {
      expect(filled(v.title) && filled(v.by) && VIDEO_KINDS.includes(v.kind), `${v.id}: title, channel or kind`);
      expect(v.groups.length > 0 && v.groups.every(id => groups.some(group => group.id === id)), `${v.id}: unknown group in ${v.groups}`);
      for (const id of v.entries) expect(entries.some(entry => entry.id === id && entry.videos.includes(v.id)), `${v.id}: entry ${id} does not use it`);
    }
    for (const e of entries) for (const id of e.videos) expect(ids.has(id) && videos.find(video => video.id === id).entries.includes(e.id), `${e.id}: video ${id}`);
  }),
};
