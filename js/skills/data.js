// The index of all skills, and the lessons of one skill at the moment when it is opened.
const files = new Map(); let list = null;
async function read(file) { const r = await fetch(file); if (r.status === 404) return null; if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); }
export function index() { list ??= read('data/skills/index.json').catch(e => { list = null; throw e; }); return list; }
// null: this skill has no lessons yet, the index says so (tools/skills_index.mjs writes it in every build).
// When only the index did not arrive, the file of the skill itself is asked.
export async function lessons(id) {
  const all = await index().catch(() => null); if (all && !all.skills.find(s => s.id === id)?.lessons) return null;
  if (!files.has(id)) files.set(id, read(`data/skills/${id}.json`).catch(e => { files.delete(id); throw e; }));
  return files.get(id);
}
