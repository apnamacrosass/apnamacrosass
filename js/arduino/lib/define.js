// Library functions are written as { 'name(type value, type other=5):result': (m, value, other) => … }.
// m is the machine. Types: the C++ names in one word (int uint long ulong uchar char bool float double String),
// str (any text), ptr (any address), fn (a function of the sketch), any, and the names of classes. … takes further values.
const more = key => (run, extra) => ({ run, [key]: true, ...extra });
export const wait = more('wait');      // may answer m.WAIT and is then asked again later
export const back = more('back');      // may answer { f, a }: a function of the sketch that has to run now
export const change = more('change');  // a String function that gives the new text
export const esp = run => ({ ...(run.run ? run : { run }), board: 'esp32' });
export const uno = run => ({ ...(run.run ? run : { run }), board: 'uno' });

export function read(table, costs = {}) {
  const map = new Map();
  for (const [text, def] of Object.entries(table)) {
    const [, name, inside, ret] = /^(#?\w+)\((.*)\)(?::(\w+))?$/.exec(text), list = inside ? inside.split(',').map(s => s.trim()) : [], open = list.at(-1) === '...'; if (open) list.pop();
    const params = list.map(p => { const [, t, n, d] = /^(\w+) (\w+)(?:=(.*))?$/.exec(p); return { t, n, d: d === undefined ? undefined : t === 'str' ? d : Number(d) }; });
    const g = { name, text: `${name}(${params.map(p => p.n).join(', ')})`, params, need: params.filter(p => p.d === undefined).length, more: open, ret: ret ?? 'void', us: costs[name], ...(typeof def === 'function' ? { run: def } : def) };
    if (!map.has(name)) map.set(name, []); map.get(name).push(g);
  }
  return map;
}
