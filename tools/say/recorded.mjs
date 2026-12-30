// Tells the player (js/hear/bar.js) which pages have a recording of their own: writes js/hear/recorded.js. Part of tools/build.py.
import fs from 'node:fs';
const root = new URL('../../', import.meta.url), have = fs.readdirSync(new URL('data/say/', root)).filter(f => /^page-.*\.json$/.test(f)).map(f => f.slice(5, -5)).sort();
fs.writeFileSync(new URL('js/hear/recorded.js', root), `// Made by tools/say/recorded.mjs. Pages whose text is recorded (data/say/page-NAME.json).\nexport const RECORDED = new Set(${JSON.stringify(have)});\n`);
console.log(have.length, 'pages with a recording of their own');
