// What the pages read aloud, as plain text. The pages and tools/say/collect.mjs use the same functions,
// so every recorded sentence fits the sentence on the page.

// A sentence ends at . ! or ? when a capital letter, a number or another script follows ("0.5 mm" stays whole), and at the full stops of Hindi, Urdu and Japanese.
export const split = text => (String(text).replace(/\s+/g, ' ').replace(/(?<!\.)([.!?।؟۔])\.(?=\s|$)/g, '$1').trim().match(/\S.*?(?:[.!?]["')\]]*(?=\s+["'([]?[\p{Lu}\p{Lo}\d])|[।؟۔。？！]+["')\]]*|$)/gsu) ?? []).map(s => s.trim()).filter(Boolean);

// A short name for a sentence in a language: 53 bits are plenty for a few thousand of them.
export function key(text, lang = 'en') {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of lang === 'en' ? text : `${lang}|${text}`) { const x = c.codePointAt(0); a = Math.imul(a ^ x, 2654435761); b = Math.imul(b ^ x, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const num = (x, d = 0) => x.toLocaleString('en', { maximumFractionDigits: d });
export const lesson = l => `${l.t}. ${l.x}`;                                                 // robot and space course
export const robot = (r, why) => `${r.n}, made by ${r.maker}. It is used for this: ${r.use}. ${r.fact} Why was it built? ${why[0]} Why a robot? ${why[1]} What it cannot do well: ${why[2]}`;
export const job = (r, j) => `${r.n}. ${j.title}. ${j.steps.join('. ')}.`;
export const part = ([n, d, c]) => `${n}. ${d} ${c}`;
export const buildStep = (i, st, text) => `Step ${i + 1}. ${st.t}. ${text} Check before you go on. ${st.check}`;
export const machine = m => `${m.t}. ${m.d} Change the values, then press test. Each check tells you which formula was used.`;
export const planet = (b, pull) => `${b.id === 'sun' || b.id === 'moon' ? 'The ' : ''}${b.n}. ${b.x} Its gravity is ${num(pull, 2)} times the gravity of Earth. Temperature: ${b.t.replace(/−/g, 'minus ')}.`;
export const planetHindi = b => `${b.hi}। ${b.hx}`;
export const land = (c, side) => `${c.n}. ${c.cap ? `Its capital is ${c.cap}. ` : ''}It is in ${c.sub}. ${c.area ? `Its area is about ${num(c.area)} square kilometres. ` : ''}${c.lang ? `Languages: ${c.lang}. ` : ''}People drive on the ${side} side of the road.`;
// what the recorded voice says for the emergency number outside India
export const ANY = { en: 'the emergency number', hi: 'आपातकालीन नंबर', es: 'el número de emergencias', fr: 'le numéro d’urgence' };
// the steps and tips of the safety page, joined the way it reads them
export const list = (...lines) => lines.join('. ');
export const place = p => `${p.n}. ${p.about}`;
export const AMBULANCE = { hi: 'कृपया एम्बुलेंस को रास्ता दीजिए', en: 'Please give way to the ambulance' };
// The calls of the battle game and of the ambulance game (js/live/caller.js)
export const CALLS = {
  jump: 'You are in the air. Steer to a house and land near it.', land: 'You landed. Find a gun!', zone: 'The zone is closing. Go into the circle.', air: 'Air drop! Follow the orange light.',
  out: 'You are outside the zone. Go back!', three: 'Three are left.', one: 'One is left.', won: 'Last one standing. Well done!', lost: 'You are out. Keep moving, use the shield wall, and heal early.',
  ride: 'A patient is on board. Bring them to the hospital in time.', saved: 'You reached the hospital. Well done!', late: 'Too late this time. Try it once more.',
};
export const MARKET = { hi: 'ठीक है, बड़ी चाल पर मैं बोलूँगा।', en: 'All right. I speak when something big happens.' };

// The 3D lab on the first page: a machine of the campus, a stop of the power tour, a planet, and how a chip is made.
export const equipment = (e, lang) => lang === 'hi' ? e.hi : `${e.n}. ${e.p} ${e.w}`;
export const equipmentFacts = e => `${e.p} ${e.w} Input: ${e.i}. Output: ${e.o}. Power: ${e.pw}.`;
export const powerStop = (s, lang) => lang === 'hi' ? `${s.hi}। ${s.th}` : `${s.n}. ${s.t}`;
export const labPlanet = b => `${b.n}. ${b.f}`;
export const answer = a => `${a.title}. ${a.text}`;
export function chip(c, i) {
  const gpu = c.kind === 'gpu', hbm = gpu && /HBM/.test(c.mem), stacks = c.vram >= 192 ? 8 : 6, chiplets = c.form === 'cpu' && c.cores >= 64 && /Zen/.test(c.arch);
  return [
    `${c.n}. Step 1, design. Engineers draw the chip in software: ${gpu ? 'thousands of small compute cores grouped into blocks' : c.cores + ' CPU cores'}, a large shared cache, and the memory controllers around the edge. Every circuit is checked in simulation for months before anything is made.`,
    `Step 2, the silicon wafer. The design is printed onto a 300 millimetre silicon wafer with light, layer by layer, in about a thousand steps over roughly three months. Then the wafer is cut and the good chips are picked out.`,
    gpu ? (hbm ? `Step 3, packaging. The chip is placed beside ${stacks} stacks of ${c.mem} memory on one package, ${c.vram} gigabytes in total, linked at ${c.bw}.` : `Step 3, packaging. The chip is mounted on the circuit board and surrounded by ${c.mem} memory chips, ${c.vram} gigabytes in total.`)
      : (chiplets ? `Step 3, packaging. Several small compute chiplets and one input-output die are joined on a single package to give ${c.cores} cores.` : `Step 3, packaging. The silicon die is mounted on a package with hundreds of gold contacts underneath.`),
    c.form === 'cpu' ? `Step 4, assembly. A metal heat spreader is sealed on top of the silicon. In a server the chip sits in a socket under a large cooler.`
      : c.form === 'fans' ? `Step 4, assembly. A cooler with fans and a metal backplate is fitted over the chip and memory.`
      : c.form === 'pcie' ? `Step 4, assembly. A metal shroud with cooling fins covers the card; the server's fans blow air through it.`
      : `Step 4, assembly. A large heatsink or cold plate is fitted. In a server the module plugs into a board with other accelerators.`,
    `Step 5, testing. Every part is tested at full power${c.tdp ? ', up to ' + c.tdp + ' watts' : ''}, then installed in an ApNamaCroSasS server rack, ready for you to rent.`
  ][i];
}

// One lesson of a skill, line by line: [text on the page, text for the ear]. Program code is announced, not read.
const CODE = /^(?:const |let |var |function |if \(|for \(|while \(|console\.|document\.|fetch\(|SELECT |INSERT |UPDATE |CREATE |git |npm |sudo |docker |ssh |curl |import |from |def |print\(|<\/?[a-z!])/;
export const isCode = t => CODE.test(t) && !/[.!?]\s+[A-Z][a-z]+ /.test(t);
export const LOOK = 'Now look at the code on the page.';
