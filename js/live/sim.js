// Ambulance Run: the traffic. No page code here, so every level can be played by a test without a browser.
// Units are metres and seconds. y grows forward. Lane 0 is on the left of the screen.
export const RUNS = [
  { n: 'Morning', dist: 900, dens: 0.55, flow: 11, need: 8.2, red: 0.35 },
  { n: 'Rush hour', dist: 1050, dens: 0.85, flow: 7.5, need: 7.4, red: 0.5 },
  { n: 'Night emergency', dist: 1500, dens: 0.6, flow: 12, need: 9, red: 0.45, night: true },
];
// lanes, how busy, how quickly drivers make way (0-1), speed breakers per km, and what is on the road
export const ROADS = {
  Bengaluru: [3, 1.15, .45, 3], Delhi: [4, 1.1, .4, 2], Mumbai: [3, 1.15, .5, 2], London: [3, .95, .9, 1.5], Kolkata: [3, 1.1, .45, 2], Chennai: [3, 1.05, .5, 2], Hyderabad: [4, 1.05, .45, 2], 'New York': [4, 1.1, .6, 1], Dubai: [5, .9, .85, .5], Tokyo: [3, .95, .95, 0],
  Paris: [3, 1, .7, 1.5], Singapore: [4, .85, .95, .5], Bangkok: [4, 1.2, .45, 1], Istanbul: [4, 1.15, .5, 1], Rome: [3, 1.05, .55, 1.5], Berlin: [3, .85, .98, .5], 'Los Angeles': [5, 1.05, .75, .5], Toronto: [3, .95, .85, .5], Sydney: [3, .9, .9, 1], Seoul: [4, 1.05, .8, 1],
};
export const KINDS = { car: [4.2, 1.8, 1], suv: [4.6, 1.95, .95], taxi: [4.2, 1.8, 1], auto: [2.8, 1.4, .75], bike: [2, .75, 1.15], bus: [10.5, 2.5, .7], truck: [8, 2.4, .7], van: [5.2, 2, .9] };
const IND = ['car', 'car', 'suv', 'auto', 'auto', 'auto', 'bike', 'bike', 'bike', 'bus', 'taxi', 'truck'], WEST = ['car', 'car', 'car', 'suv', 'suv', 'taxi', 'taxi', 'van', 'bus', 'truck', 'bike'];
export const LANE = 3.3, AMB = { l: 5.8, w: 2.1 }, TOP = 25;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// what the garage sells: engine, siren, medical care and green signals, three steps each
export const UP = { engine: ['Engine', '🏎️', 'Higher top speed and faster start'], horn: ['Siren', '🚨', 'Drivers make way sooner'], care: ['Medical care', '🫀', 'The patient stays strong for longer'], green: ['Green corridor', '🚦', 'One more use in every run'] }, PRICE = [120, 260, 480];
export function game(city, run, seed = 1, up = {}) {
  const lv = k => Math.max(0, Math.min(3, up[k] | 0)), fast = TOP * (1 + lv('engine') * .05), R = RUNS[run], [lanes, busy, care0, humps] = ROADS[city.n], care = Math.min(1, care0 + lv('horn') * .09), rnd = rng(seed * 7919 + run * 131 + city.n.length * 17 + city.n.charCodeAt(0)), mix = ['IN', 'TH'].includes(city.cc) ? IND : WEST, kerb = city.side === 'L' ? -1 : 1;
  const dens = R.dens * busy, cx = l => (l - (lanes - 1) / 2) * LANE, pick = a => a[Math.floor(rnd() * a.length)];
  const g = { city, run: R, lanes, kerb, y: 0, x: cx(lanes >> 1), lane: lanes >> 1, v: 0, patient: 100, t: 0, siren: false, call: 0, over: null, cars: [], cross: [], marks: [], log: [], gas: false, brake: false, crashes: 0, hold: 0, helped: 0, greens: 1 + lv('green'), greenT: 0 };
  const say = (k, text) => g.log.push({ k, text });
  // The road: signals, crossings for people, speed breakers.
  for (let y = 230 + rnd() * 80; y < R.dist - 90; y += 260 + rnd() * 160) g.marks.push({ k: 'signal', y, off: rnd() * 20, len: 20 });
  for (let y = 120 + rnd() * 60; y < R.dist - 60; y += 300 + rnd() * 220) if (g.marks.every(m => Math.abs(m.y - y) > 45)) g.marks.push({ k: 'zebra', y, who: null });
  for (let i = 0, n = Math.round(humps * R.dist / 1000); i < n; i++) { const y = 80 + rnd() * (R.dist - 160); if (g.marks.every(m => Math.abs(m.y - y) > 35)) g.marks.push({ k: 'hump', y, done: false }); }
  g.marks.sort((a, b) => a.y - b.y);
  const red = m => !(g.greenT > 0 && m.y > g.y - 15 && m.y - g.y < 420) && (g.t + m.off) % m.len < m.len * R.red; g.isRed = red;
  const add = (lane, y) => { const kind = pick(mix), [l, w, s] = KINDS[kind], c = { kind, l, w, lane, x: cx(lane) + (kind === 'bike' ? (rnd() - .5) * .9 : 0), y, v: R.flow * s * .6, max: R.flow * s * (.85 + rnd() * .35), hue: Math.floor(rnd() * 8), think: 0, slow: .5 + (1 - care) * 2.6 * rnd(), side: 0 }; if (g.cars.every(o => o.lane !== lane || Math.abs(o.y - y) > (o.l + l) / 2 + 2.5)) { g.cars.push(c); return true; } return false; };
  for (let l = 0; l < lanes; l++) for (let y = 16 + rnd() * 12; y < 130; y += 9 + rnd() * 16 / dens) add(l, y);
  const home = c => cx(c.lane) + c.side * LANE * .3;
  const free = (lane, y, l, me, gap = 2) => lane >= 0 && lane < lanes && g.cars.every(o => o === me || o.lane !== lane || Math.abs(o.y - y) > (o.l + l) / 2 + gap);

  g.steer = d => {   // one lane left (-1) or right (+1)
    if (g.over || g.hold > 0) return false; const to = g.lane + d; if (to < 0 || to >= lanes) return false;
    if (g.cars.some(o => o.lane === to && !o.side && Math.abs(o.y - g.y) < (o.l + AMB.l) / 2 + .3)) { say('no', d < 0 ? 'No gap on the left' : 'No gap on the right'); return false; }
    g.lane = to; return true;
  };
  g.announce = () => { if (g.call > 0 || g.over) return false; g.call = 12; let n = 0; for (const c of g.cars) if (c.y > g.y && c.y - g.y < 60 && Math.abs(c.lane - g.lane) <= 1) { c.think += 9; n++; } say('call', n ? 'Announcement: please give way to the ambulance' : 'Announcement made'); return true; };
  g.green = () => { if (!g.greens || g.greenT > 0 || g.over) return false; g.greens--; g.greenT = 14; say('call', 'Green corridor: the signals ahead are green for you'); return true; };
  const hurt = (n, why, text) => { g.patient -= n; say(why, text); };

  g.step = dt => {
    if (g.over) return; g.t += dt; g.call = Math.max(0, g.call - dt); g.hold = Math.max(0, g.hold - dt); g.greenT = Math.max(0, g.greenT - dt);
    g.patient -= dt * 100 / (R.dist / R.need) * (1 - lv('care') * .06);
    // --- the ambulance ---
    let want = g.hold > 0 ? 0 : g.brake ? 0 : g.gas ? fast : 0, acc = g.brake || g.hold > 0 ? -9 : g.gas ? 4.2 + lv('engine') * .5 : -1.6;
    const ahead = g.cars.filter(c => c.y > g.y && Math.abs(c.x - g.x) < (c.w + AMB.w) / 2 - .15).sort((a, b) => a.y - b.y)[0];
    if (ahead) { // the driver brakes softly behind traffic, but closing in fast is still a crash
      const gap = ahead.y - g.y - (ahead.l + AMB.l) / 2, dv = g.v - ahead.v;
      if (gap < 1.2 + Math.max(0, dv) * .95) { acc = Math.min(acc, -7); want = Math.min(want, ahead.v); }
      if (gap <= 0) { if (dv > 5) { g.crashes++; hurt(9, 'crash', 'Crash! The patient is worse'); g.hold = 1.4; ahead.think += 9; } g.v = Math.min(g.v, Math.max(0, ahead.v - .5)); g.y = Math.min(g.y, ahead.y - (ahead.l + AMB.l) / 2); }
    }
    g.v += (g.v > want ? -1 : 1) * Math.min(Math.abs(want - g.v), Math.abs(acc) * dt); g.v = Math.max(0, g.v);
    const y0 = g.y; g.y += g.v * dt; const tx = cx(g.lane); g.x += Math.sign(tx - g.x) * Math.min(Math.abs(tx - g.x), dt * (3.5 + g.v * .25));
    // --- traffic ---
    for (const c of g.cars) {
      const off = home(c) - tx, inWay = c.y > g.y && (Math.abs(off) < (c.w + AMB.w) / 2 || Math.abs(c.x - tx) < (c.w + AMB.w) / 2 - .1) && c.y - g.y < (g.siren ? 42 : 0) + 0.01;
      if (inWay) c.think += dt; else if (c.think > 0 && (!g.siren || c.y < g.y)) c.think = Math.max(0, c.think - dt);
      if (inWay && Math.abs(off) > LANE * .6) c.away = c.away && Math.sign(off) !== c.away ? 0 : c.think > .5 + c.slow ? Math.sign(off) : c.away;   // in the lane beside us: keep clear of ours
      else if (inWay && c.think > .5 + c.slow) {
        const tries = [kerb, -kerb].filter(d => c.lane + d >= 0 && c.lane + d < lanes), gap = tries.find(d => free(c.lane + d, c.y, c.l, c, 1));
        if (gap) { c.lane += gap; c.think = 0; c.side = 0; g.helped++; }
        else if (c.think > 1.6 + c.slow * 1.5) { // no gap: squeeze to the side, half into the next lane, and slow down
          const d = c.lane === 0 ? -1 : c.lane === lanes - 1 ? 1 : kerb; c.away = d; c.think = Math.min(c.think, 12);
        }
      } else if (c.away && (c.y < g.y - 6 || c.y - g.y > 60)) c.away = 0;
      const hx = home(c) + (c.away ? c.away * (LANE * .5 + c.w / 2 - .1) : 0); c.x += Math.sign(hx - c.x) * Math.min(Math.abs(hx - c.x), dt * 2.4);
      let gap = 1e9, lead = 0; for (const o of g.cars) if (o !== c && o.lane === c.lane && o.y > c.y && !(o.away && !c.away)) { const q = o.y - c.y - (o.l + c.l) / 2; if (q < gap) { gap = q; lead = o.v; } }
      if (g.y > c.y && Math.abs(g.x - c.x) < (AMB.w + c.w) / 2) { const q = g.y - c.y - (AMB.l + c.l) / 2; if (q < gap) { gap = q; lead = g.v; } }
      for (const m of g.marks) if ((m.k === 'signal' && red(m)) || (m.k === 'zebra' && m.who)) { const q = m.y - 5 - c.y - c.l / 2; if (q > -1 && q < gap) { gap = q; lead = 0; } }
      const vt = Math.min(c.away ? c.max * .5 : c.max, Math.max(0, (gap - 1.6) * .9 + lead * .7)); c.v += Math.max(-8, Math.min(2.6, (vt - c.v) * 2)) * dt; c.v = Math.max(0, c.v); c.y += c.v * dt;
    }
    g.cars = g.cars.filter(c => c.y > g.y - 45 && c.y < g.y + 170);
    for (let l = 0; l < lanes; l++) { const top = g.cars.reduce((m, c) => c.lane === l ? Math.max(m, c.y) : m, g.y + 70); if (top < g.y + 125 && g.y + 125 < R.dist - 25) add(l, top + 9 + rnd() * 26 / dens); }
    // --- signals, people, speed breakers ---
    for (const m of g.marks) {
      const d = m.y - g.y;
      if (m.k === 'signal' && d < 110 && d > -25 && red(m) && rnd() < dt * 1.1 * busy) { const dir = rnd() < .5 ? 1 : -1, kind = pick(mix), [l, w] = KINDS[kind]; if (!g.cross.some(c => c.m === m && c.dir === dir && Math.abs(c.x + dir * (lanes * LANE / 2 + 24)) < 12)) g.cross.push({ m, dir, kind, l, w, hue: Math.floor(rnd() * 8), x: -dir * (lanes * LANE / 2 + 24), y: m.y + 5 - dir * kerb * 2.2, v: 9 }); }
      if (m.k === 'zebra' && !m.who && !m.used && d < 75 && d > 45) { m.used = true; if (rnd() < .75) m.who = { x: -(lanes * LANE / 2 + 2), n: 2 + Math.floor(rnd() * 4), wait: g.siren && rnd() < care }; }
      if (m.k === 'zebra' && m.who) {
        const w = m.who, half = lanes * LANE / 2; if (!w.wait || d < -6) w.x += dt * 1.9; if (w.x > half + 7) { m.who = null; continue; }
        const on = !w.wait && w.x > -half - 1 && w.x - 3 < half; if (on && d > 0 && d < AMB.l / 2 + 2.2 && g.x > w.x - 5.5 && g.x < w.x + 2.5) { if (g.v > 4 && !m.hit) { m.hit = true; g.crashes++; hurt(9, 'people', 'Emergency stop for people on the crossing'); } g.v = 0; g.y = Math.min(g.y, m.y - AMB.l / 2 - 2.2); }
      }
      if (m.k === 'hump' && !m.done && y0 < m.y && g.y >= m.y) { m.done = true; if (g.v > 9.8) hurt(5, 'hump', 'Too fast over the speed breaker'); }
    }
    for (const c of g.cross) {
      const near = g.siren && c.m.y - g.y < 40 && c.m.y - g.y > -12 && g.v < 11 && Math.abs(c.x) > lanes * LANE / 2 - 1 && c.x * c.dir < 0; c.v += Math.max(-14, Math.min(4, (near ? 0 : 9) - c.v)) * Math.min(1, dt * 4); c.x += c.v * c.dir * dt;
      if (!c.hit && Math.abs(c.x - g.x) < (c.l + AMB.w) / 2 && Math.abs(c.y - g.y) < (c.w + AMB.l) / 2) { c.hit = true; g.crashes++; hurt(12, 'crash', 'Crash at the red signal! Slow down before you cross'); g.hold = 1.6; }
    }
    g.cross = g.cross.filter(c => Math.abs(c.x) < lanes * LANE / 2 + 30 && c.m.y > g.y - 40);
    if (g.patient <= 0) { g.patient = 0; g.over = 'late'; } else if (g.y >= R.dist) { g.over = 'saved'; g.stars = g.patient >= 45 ? 3 : g.patient >= 22 ? 2 : 1; }
  };
  return g;
}
