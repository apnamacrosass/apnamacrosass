// Checks the library itself: the fields, unique ids, links between projects and videos in both directions,
// author and licence of every photo, and that every address leads where it may.
const KINDS = ['technology', 'machine', 'factory', 'lab', 'chip', 'robot', 'component', 'software', 'event'],
  REFS = ['official', 'agency', 'paper', 'museum', 'encyclopedia', 'code', 'press'];
const CHANNELS = ['maker', 'university', 'research', 'museum', 'agency', 'press', 'community'],
  PHOTOS = ['upload.wikimedia.org', 'thumb.wikimedia.org'];
const text = v => typeof v === 'string' && v.trim() !== '',
  list = (v, ok = text) => Array.isArray(v) && v.every(ok),
  size = v => Number.isFinite(v) && v > 0;
const link = (u, ...hosts) => {
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) && (!hosts.length || (x.protocol === 'https:' && hosts.includes(x.hostname)));
  } catch {
    return false;
  }
};
const twice = l => l.filter((x, i) => l.indexOf(x) !== i);

// gives { bad: what must be repaired, odd: what somebody should look at }
export function checkData({ semiconductors, humanoids, videos }) {
  const bad = [],
    odd = [],
    need = (ok, where, what) => {
      if (!ok) bad.push(`${where}: ${what}`);
    },
    entries = new Map(),
    films = new Map(videos.videos.map(v => [v.id, v]));
  for (const [name, d] of Object.entries({ semiconductors, humanoids })) {
    need(d.section === undefined || text(d.section), name, 'section');
    need(text(d.updated), name, 'the date "updated"');
    need(
      list(d.topics, t => /^[\w-]+$/.test(t.id) && text(t.name)),
      name,
      'topics need an id and a name',
    );
    need(d.entries.length > 0, name, 'no projects');
    const topics = new Set(d.topics.map(t => t.id));
    need(topics.size === d.topics.length, name, 'a topic id is used twice');
    for (const e of d.entries) {
      const at = `${name} ${e.id}`;
      need(/^[\w-]+$/.test(e.id), at, 'the id may hold letters, digits and - only');
      need(!entries.has(e.id), at, 'this id is used twice');
      entries.set(e.id, e);
      for (const f of ['name', 'line']) need(text(e[f]), at, `"${f}" is missing`);
      for (const f of ['maker', 'place', 'year']) need(typeof e[f] === 'string', at, `"${f}" is no text`); // may be empty: some methods are used everywhere
      if (!text(e.maker) || !e.country?.length) odd.push(`${at}: no maker or no country`);
      need(KINDS.includes(e.kind), at, `unknown kind "${e.kind}"`);
      need(list(e.country), at, 'country');
      need(list(e.topics, t => topics.has(t)) && e.topics.length > 0, at, `topics: ${e.topics}`);
      for (const f of ['explain', 'how', 'uses']) need(list(e[f]), at, f);
      for (const f of ['explain', 'how', 'uses', 'parts', 'refs']) if (!e[f]?.length) odd.push(`${at}: "${f}" is empty; this part is left out`);
      need(
        list(e.parts, p => Array.isArray(p) && p.length === 2 && p.every(text)),
        at,
        'parts are pairs: name, what it is for',
      );
      need(e.process === null ? text(e.processNote) : list(e.process), at, 'process: a list of steps, or null with a processNote');
      need(
        list(
          e.facts,
          f => Array.isArray(f) && text(f[0]) && text(String(f[1] ?? '')) && Number.isInteger(f[2]) && f[2] >= 0 && f[2] <= e.refs.length,
        ),
        at,
        'facts: label, value, number of a reference that exists (0 = none)',
      );
      need(
        list(e.refs, r => REFS.includes(r.kind) && text(r.title) && link(r.url)),
        at,
        'references need kind, title and address',
      );
      need(
        list(e.learn, r => text(r.title) && link(r.url)),
        at,
        'learning resources need title and address',
      );
      need(
        list(e.videos, v => films.has(v)),
        at,
        `unknown video in ${e.videos}`,
      );
      need(e.photos.length + e.videos.length > 0, at, 'neither a photo nor a video');
      for (const v of e.videos) need(!films.has(v) || films.get(v).entries.includes(e.id), at, `the video ${v} does not name this project`);
      e.photos.forEach((p, i) => {
        const pic = `${at}, photo ${i + 1}`;
        need(link(p.src, ...PHOTOS), pic, `address ${p.src}`);
        need([p.w, p.h, p.fullW, p.fullH].every(size), pic, 'width and height');
        need(text(p.alt), pic, 'no description (alt)');
        need(text(p.by), pic, 'no author');
        need(text(p.lic) && link(p.licUrl), pic, 'no licence with address');
        need(link(p.page, 'commons.wikimedia.org'), pic, `page ${p.page}`);
      });
      for (const [what, l] of Object.entries({
        topics: e.topics,
        videos: e.videos,
        photos: e.photos.map(p => p.src),
        references: e.refs.map(r => r.url),
      }))
        if (twice(l).length) odd.push(`${at}: ${what} named twice: ${twice(l)}`);
      if (/<\/?[a-z][^>]*>|&(amp|lt|gt|quot|nbsp|#\d+);/i.test(JSON.stringify(e)))
        odd.push(`${at}: looks like HTML; it will be shown letter by letter`);
    }
    for (const t of d.topics) if (!d.entries.some(e => e.topics.includes(t.id))) odd.push(`${name}: the topic "${t.name}" has no projects yet`);
  }
  const groups = new Set(videos.groups.map(g => g.id));
  need(text(videos.updated), 'videos', 'the date "updated"');
  need(
    list(videos.groups, g => /^[\w-]+$/.test(g.id) && text(g.name) && text(g.line)),
    'videos',
    'groups need id, name and line',
  );
  need(films.size === videos.videos.length, 'videos', `used twice: ${twice(videos.videos.map(v => v.id))}`);
  for (const v of videos.videos) {
    const at = `video ${v.id}`;
    need(/^[\w-]{11}$/.test(v.id), at, 'this is no YouTube id');
    need(text(v.title) && text(v.by), at, 'title or name of the channel');
    need(link(v.channel, 'www.youtube.com', 'youtube.com'), at, `channel ${v.channel}`);
    need(CHANNELS.includes(v.kind), at, `unknown kind "${v.kind}"`);
    need(list(v.groups, g => groups.has(g)) && v.groups.length > 0, at, `groups: ${v.groups}`);
    need(typeof v.tall === 'boolean', at, 'tall is true or false');
    need(
      list(v.entries, id => entries.has(id)),
      at,
      `unknown project in ${v.entries}`,
    );
    for (const id of v.entries) need(!entries.has(id) || entries.get(id).videos.includes(v.id), at, `the project ${id} does not name this video`);
  }
  return { bad, odd };
}
