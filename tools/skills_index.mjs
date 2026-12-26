#!/usr/bin/env node
// Reads the lesson files data/skills/<id>.json and writes
//   data/skills/index.json   the small index: names, groups, countries, titles of the lessons, and what is planned where no lessons exist yet
//   skills.html              the workshop wall between the marks "wall: start" and "wall: end" (drawings from js/skills/drawings.js)
//   node tools/skills_index.mjs            write what has changed; run it after every new or changed lesson file
//   node tools/skills_index.mjs --check    only say whether everything is up to date
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS } from '../js/skills/drawings.js';
import { OUTLINES } from '../js/skills/outlines.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = f => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
// [board, [[id, name, what the person does, what is planned, other words that people search for]]]. A lesson file replaces the line and brings its own, sometimes longer name; the wall keeps the short one.
const BOARDS = [
  ['Care, food and land', [
    ['care', 'Care worker', 'A care worker helps old, ill or disabled people to wash, eat, move and feel safe.', ['Clean hands and gloves', 'Helping a person to sit up and stand', 'Food, drink and washing with respect', 'Talking with a person who forgets', 'Writing down what you saw', 'What only a nurse may do'], 'nurse nursing caregiver hospital old people dekhbhal seva'],
    ['cook', 'Cook', 'A cook prepares food for many guests, fast, clean and always with the same taste.', ['A clean kitchen, cold and hot storage', 'Holding and moving the knife', 'Everything ready before the rush', 'Boil, fry, bake and steam', 'Allergies and labels', 'Working in a kitchen team'], 'chef kitchen restaurant khana rasoiya baker'],
    ['hotel', 'Hotel worker', 'A hotel worker welcomes guests, keeps rooms clean and solves small problems quickly.', ['Welcoming a guest', 'Making a bed and cleaning a room', 'Check-in and check-out', 'Serving at the table', 'Complaints and calm answers', 'Keys and the safety of guests'], 'housekeeping reception waiter tourism'],
    ['farming', 'Farm worker', 'A farm worker plants, waters, protects and harvests, and looks after machines or animals.', ['Soil and water', 'Planting and spacing', 'Drip irrigation', 'Working safely with sprays', 'Harvest and packing', 'Small machines'], 'kisan kheti agriculture greenhouse farmer fruit'],
  ]],
  ['Build and repair', [
    ['electrician', 'Electrician', 'An electrician brings power safely to every lamp and socket.', ['Safe work', 'Wires and breakers', 'Lamps and switches', 'Measuring', 'Finding a fault'], 'bijli wireman electric mistri'],
    ['plumber', 'Plumber', 'A plumber brings clean water in, takes dirty water out, and finds leaks.', ['Pipes, sizes and fittings', 'Cutting and joining a pipe', 'Water pressure and valves', 'Drains and the right slope', 'Finding a leak', 'Toilet, tap and shower'], 'pipe nal water heating sanitary pipefitter mistri'],
    ['welder', 'Welder', 'A welder joins metal parts with heat so that they hold like one piece.', ['Light, smoke and fire: protection first', 'Stick, MIG and TIG', 'Current, speed and angle', 'Reading a weld symbol', 'Typical faults', 'Preparing for a welding test'], 'welding fabrication metal'],
    ['construction', 'Building worker', 'A building worker makes foundations, walls and floors after a drawing, straight and safe.', ['Safe on the building site', 'Reading a simple drawing', 'Measuring, level and right angle', 'Concrete and mortar', 'Laying bricks', 'Scaffold and ladders'], 'construction mason raj mistri bricklayer carpenter civil builder'],
  ]],
  ['Vehicles and goods', [
    ['driver', 'Truck driver', 'A truck driver brings goods safely and on time, and looks after the truck, the load and the papers.', ['The walk around the truck', 'Mirrors, blind spots and braking distance', 'Securing the load', 'Driving times and rest', 'Papers at the border', 'Breakdown and accident'], 'lorry bus taxi gaadi driving transport'],
    ['warehouse', 'Warehouse worker', 'A warehouse worker receives, stores, picks and packs goods without mistakes.', ['How a warehouse is organised', 'Barcode and scanner', 'Lifting without hurting your back', 'Picking and packing', 'Pallets and pallet truck', 'Counting the stock'], 'logistics godown forklift packing store'],
    ['ev', 'EV technician', 'An EV technician checks, repairs and charges electric cars, scooters and buses.', ['Parts of an electric vehicle', 'High voltage: who may touch what', 'Battery care', 'Chargers and plugs', 'Brakes and motor', 'Reading a fault code'], 'electric vehicle car mechanic scooter battery gaadi automobile'],
  ]],
  ['Computers and office', [
    ['accounts', 'Accounts assistant', 'An accounts assistant writes down every payment, checks bills and makes the numbers of the month correct.', ['Money in, money out', 'Debit and credit', 'Bills and tax', 'Checking the bank at the end of the month', 'A sheet that calculates', 'Reading a balance sheet'], 'accountant accounting hisab bookkeeping finance office commerce excel'],
    ['software', 'Software developer', 'A software developer turns a problem into clear steps and writes them as code.', ['First program', 'Web page', 'Data', 'Testing', 'Working in a team'], 'programmer coding programming web app javascript python computer engineer'],
    ['data', 'Data analyst', 'A data analyst turns tables of numbers into answers that help people decide.', ['Cleaning a table', 'Averages that tell the truth', 'Asking a database', 'Choosing the right chart', 'From question to answer', 'Showing your result'], 'data science sql excel statistics python'],
    ['security', 'Cyber security analyst', 'A security analyst watches computers and networks, stops attacks and closes gaps.', ['What attackers want', 'Passwords and the second factor', 'Networks and logs', 'False messages', 'Updates and weak points', 'What to do in an attack'], 'cybersecurity hacker hacking infosec network'],
    ['cloud', 'Cloud technician', 'A cloud technician keeps servers, networks and websites running day and night.', ['What a server does', 'First steps in Linux', 'Networks and addresses', 'Containers', 'Backup and restore', 'Costs and alarms'], 'server linux devops data center network'],
  ]],
  ['Machines and energy', [
    ['robotics', 'Robot technician', 'A robot technician sets up, teaches and repairs robots and machines in a factory.', ['Parts of a robot arm', 'Safe around a robot', 'Sensors and motors', 'Teaching points to a robot', 'Reading a wiring plan', 'Finding a fault'], 'robotics mechatronics automation factory plc machine'],
    ['chips', 'Chip technician', 'A chip technician runs the machines that make and test computer chips in a clean room.', ['From sand to chip', 'Rules of the clean room', 'The steps on a wafer', 'Measuring and testing', 'Packing a chip', 'Working in shifts'], 'semiconductor fab wafer electronics vlsi'],
    ['solar', 'Solar technician', 'A solar technician puts panels on roofs and fields, connects them and checks the power.', ['From light to current', 'Roof, angle and shadow', 'Safe on the roof', 'Strings, volts and inverter', 'Cleaning and checking', 'Reading a solar plan'], 'sun panel energy installer surya'],
    ['wind', 'Wind technician', 'A wind technician climbs wind turbines to check, service and repair them.', ['Inside a wind turbine', 'Climbing and rescue', 'Bolts and torque', 'Oil, gears and brakes', 'Electric parts', 'A day on the turbine'], 'turbine energy pawan'],
  ]],
];
// one name for each country, the one that abroad.html uses
const SAME = { USA: 'United States', 'United States of America': 'United States', UK: 'United Kingdom', 'Great Britain': 'United Kingdom', UAE: 'United Arab Emirates', Emirates: 'United Arab Emirates' };
const LANDS = ['australia', 'canada', 'germany', 'ireland', 'italy', 'japan', 'newzealand', 'saudi', 'singapore', 'uae', 'uk', 'usa'].filter(x => existsSync(join(ROOT, `data/abroad/${x}.json`))).map(x => read(`data/abroad/${x}.json`));

const skills = BOARDS.flatMap(([group, list]) => list.map(([id, name, line, plan, also]) => {
  const file = `data/skills/${id}.json`, d = existsSync(join(ROOT, file)) ? read(file) : null;
  // which countries ask for this work, in the words of abroad.html: [id of the country, name of the job there]
  const asked = LANDS.flatMap(c => c.skills.filter(s => s.playlist === id).map(s => [c.id, s.name]));
  const countries = [...new Set([...(d?.countries ?? []).map(c => SAME[c] ?? c), ...asked.map(([c]) => LANDS.find(x => x.id === c).name)])].sort();
  return { id, name: d?.name ?? name, short: name, group, line: d?.line ?? line, also, countries, asked, ...(d ? { lessons: d.lessons.map(l => l.title), minutes: d.lessons.map(l => l.minutes) } : { plan }) };
}));
const index = JSON.stringify({ lands: Object.fromEntries(LANDS.map(c => [c.name, c.id])), skills }).replace(/\{"id"/g, '\n{"id"') + '\n';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function spot(s) {
  const t = TOOLS[s.id], w = t.w + 24, h = t.h + 24, box = `viewBox="-12 -12 ${w} ${h}" aria-hidden="true"`;
  return `<li class="sk-spot${s.lessons ? ' has' : ''}" id="${s.id}" style="--w:${w};--h:${h}"><a href="#${s.id}"><span class="sk-hang"><svg class="sk-pt" ${box}><path id="line-${s.id}" pathLength="100" d="${OUTLINES[s.id]}"/><use href="#line-${s.id}"/>${t.pegs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}</svg><svg class="sk-art" ${box}>${t.art}</svg></span><b>${esc(s.short)}</b><small>${s.lessons ? `${s.lessons.length} lessons` : 'planned'}</small></a></li>`;
}
const ready = skills.filter(s => s.lessons), many = ready.reduce((a, s) => a + s.lessons.length, 0);
const parts = {
  count: ready.length === skills.length ? `<b>${many} lessons</b> are ready to read and to hear.` : `<b>${many} lessons</b> in ${ready.length} of the ${skills.length} skills are ready to read and to hear. For the others you see what is planned, and which countries ask for this work.`,
  groups: `<button type="button" data-group="" aria-pressed="true">All tools</button>${BOARDS.map(([g]) => `<button type="button" data-group="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join('')}`,
  wall: BOARDS.map(([g], i) => `\n<section class="sk-board b${i + 1}" aria-label="${esc(g)}"><h3>${esc(g)}</h3><ul>\n${skills.filter(s => s.group === g).map(spot).join('\n')}\n</ul></section>`).join('') + '\n',
};
let page = readFileSync(join(ROOT, 'skills.html'), 'utf8');
for (const [name, html] of Object.entries(parts)) { const at = new RegExp(`(<!-- ${name}: start -->)[\\s\\S]*?(<!-- ${name}: end -->)`); if (!at.test(page)) { console.error(`skills.html has no place for "${name}"`); process.exit(1); } page = page.replace(at, (_, a, b) => a + html + b); }

const old = [];
for (const [file, text] of [['data/skills/index.json', index], ['skills.html', page]]) if (!existsSync(join(ROOT, file)) || readFileSync(join(ROOT, file), 'utf8') !== text) { old.push(file); if (!process.argv.includes('--check')) writeFileSync(join(ROOT, file), text); }
if (process.argv.includes('--check') && old.length) { console.error(`out of date, run node tools/skills_index.mjs: ${old.join(', ')}`); process.exit(1); }
console.log(`${ready.length} skills with ${many} lessons, ${skills.length - ready.length} planned; ${old.length ? `written: ${old.join(', ')}` : 'up to date'}`);
