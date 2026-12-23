// Last Zone India: the match. No page code here, so every level can be played by a test without a browser.
// Metres and seconds on flat ground. The player and the robots all try to be the last one inside the shrinking zone.
export const GUNS = {
  pistol: { n: 'Pistol', dmg: 17, rate: .3, mag: 12, load: 1.1, spread: .012, range: 45 },
  smg: { n: 'SMG', dmg: 11, rate: .085, mag: 32, load: 1.7, spread: .035, range: 32 },
  rifle: { n: 'Rifle', dmg: 22, rate: .15, mag: 30, load: 1.9, spread: .016, range: 60 },
  shotgun: { n: 'Shotgun', dmg: 62, rate: .85, mag: 6, load: 2.1, spread: .07, range: 15 },
  sniper: { n: 'Sniper', dmg: 95, rate: 1.25, mag: 5, load: 2.4, spread: .002, range: 90 },
};
// kind: [energy, speed, width, height, height above the ground]
export const BOTS = { g1: [70, 2.6, .75, 1.45, 0], dog: [55, 4, .9, .85, 0], drone: [40, 3.6, .95, .5, 2.1], tank: [130, 1.7, 1.15, 1.05, 0] };
const NAMES = ['First Drop', 'Morning Patrol', 'Dog Pack', 'Dust Road', 'Evening Shift', 'Drone Hour', 'Golden Hour', 'Night Watch', 'Heavy Metal', 'Monsoon', 'Fog Bank', 'Swarm', 'Hot Zone', 'Blackout', 'Storm Front', 'No Mercy', 'Iron Rain', 'Last Light', 'Red Night', 'Champion'];
const LIGHT = ['day', 'day', 'day', 'dust', 'dusk', 'day', 'dusk', 'night', 'day', 'rain', 'fog', 'dusk', 'dust', 'night', 'rain', 'day', 'rain', 'dusk', 'night', 'night'];
const KINDS = [['g1'], ['g1', 'dog'], ['dog'], ['g1', 'dog'], ['g1', 'g1', 'dog'], ['drone', 'g1'], ['g1', 'dog', 'drone'], ['g1', 'dog'], ['tank', 'g1'], ['g1', 'dog', 'drone'], ['dog', 'g1', 'tank'], ['drone'], ['g1', 'tank', 'drone'], ['g1', 'dog', 'drone'], ['tank', 'dog', 'g1'], ['g1', 'dog', 'drone', 'tank'], ['tank', 'drone'], ['g1', 'dog', 'drone', 'tank'], ['g1', 'dog', 'drone', 'tank'], ['g1', 'tank', 'dog', 'drone']];
export const LEVELS = NAMES.map((n, i) => ({ n, light: LIGHT[i], kinds: KINDS[i], bots: Math.min(24, 5 + i), aim: .3 + i * .017, hit: 6 + i * .75, tough: .9 + i * .05, wake: 1.5 - i * .045, zone: 62 - i, turn: i * 1.7 % 6.28 }));
export const R0 = 34, EYE = 1.6;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, H = Math.hypot;

export function match(level, seed = 1) {
  const L = LEVELS[level], rnd = rng(seed * 6271 + level * 97), log = [];
  const p = { x: 0, z: 0, yaw: L.turn, pitch: 0, hp: 100, vest: 0, kits: 1, walls: 2, guns: { pistol: 12 }, gun: 'pistol', cool: 0, load: 0, heal: 0, shots: 0, hits: 0, kos: 0, mx: 0, mz: 0, fire: false };
  const m = { L, p, bots: [], crates: [], walls: [], beams: [], t: 0, zone: { x: 0, z: 0, r: R0, nx: 0, nz: 0, nr: R0, phase: 0, wait: 16, move: 0 }, over: null, log, assist: .012 };
  const say = (k, text, more) => log.push({ k, text, ...more });
  for (let i = 0; i < L.bots; i++) { const a = rnd() * 6.283, d = 13 + rnd() * 19, kind = L.kinds[i % L.kinds.length], [hp, sp, w, h, up] = BOTS[kind]; m.bots.push({ id: i, kind, x: Math.sin(a) * d, z: Math.cos(a) * d, hp: hp * L.tough, max: hp * L.tough, sp, w, h, up, aim: 0, cool: 2 + rnd() * 3 + L.wake, dir: rnd() * 6.283, turn: rnd() * 2, foe: null, hurt: 0, seen: false, step: rnd() * 9 }); }
  const drops = ['smg', 'rifle', 'kit', 'vest', 'shotgun', 'wall', 'sniper', 'kit', 'vest', 'rifle'];
  for (let i = 0; i < 8 + (level >> 2); i++) { const a = i === 0 ? L.turn : rnd() * 6.283, d = i === 0 ? 5 : 5 + rnd() * 20; m.crates.push({ what: drops[i % drops.length], x: Math.sin(a) * d, z: Math.cos(a) * d }); }
  const alive = () => m.bots.length + (p.hp > 0 ? 1 : 0); m.alive = alive;
  // is there a wall between two points?
  const blocked = (ax, az, bx, bz) => m.walls.some(w => { const cx = Math.cos(w.a), cz = -Math.sin(w.a), nx = Math.sin(w.a), nz = Math.cos(w.a), s0 = (ax - w.x) * nx + (az - w.z) * nz, s1 = (bx - w.x) * nx + (bz - w.z) * nz; if (s0 * s1 >= 0) return false; const t = s0 / (s0 - s1), hx = ax + (bx - ax) * t - w.x, hz = az + (bz - az) * t - w.z; return Math.abs(hx * cx + hz * cz) < 1.7; });
  m.blocked = blocked;
  const drop = b => { if (rnd() < .4) m.crates.push({ what: ['kit', 'vest', 'wall', 'smg', 'rifle', 'shotgun', 'sniper'][Math.floor(rnd() * 7)], x: b.x, z: b.z }); };
  const out = (b, by) => { m.bots.splice(m.bots.indexOf(b), 1); drop(b); if (by === 'you') { p.kos++; say('ko', `Robot switched off! ${alive() - 1} left`, { x: b.x, z: b.z }); } else say('feed', by === 'zone' ? 'A robot stayed outside the zone' : 'A robot was switched off by another robot'); };

  m.shoot = () => {
    const g = GUNS[p.gun]; if (p.cool > 0 || p.load > 0 || p.heal > 0) return null; if (!p.guns[p.gun]) { m.reload(); return null; }
    p.guns[p.gun]--; p.cool = g.rate; p.shots++; let best = null, near = 1e9; const moving = p.mx || p.mz ? 1.6 : 1, dy = p.yaw + (rnd() - .5) * 2 * g.spread * moving, dp = p.pitch + (rnd() - .5) * 2 * g.spread * moving;
    for (const b of m.bots) { const dx = b.x - p.x, dz = b.z - p.z, d = H(dx, dz); if (d > g.range || d >= near) continue; let da = Math.atan2(dx, dz) - dy; da = Math.atan2(Math.sin(da), Math.cos(da)); const lo = Math.atan2(b.up - EYE, d), hi = Math.atan2(b.up + b.h - EYE, d), pad = m.assist + (p.gun === 'shotgun' ? .07 : 0); if (Math.abs(da) < Math.atan2(b.w / 2, d) + pad && dp > lo - pad && dp < hi + pad && !blocked(p.x, p.z, b.x, b.z)) { best = b; near = d; } }
    say('shot', '', { gun: p.gun }); if (best) { p.hits++; const f = p.gun === 'shotgun' ? Math.max(.25, 1 - near / 18) : 1; best.hp -= g.dmg * f; best.hurt = .18; best.foe = 'you'; if (best.hp <= 0) out(best, 'you'); else say('hit', ''); } if (!p.guns[p.gun]) m.reload(); return best;
  };
  m.reload = () => { const g = GUNS[p.gun]; if (p.load > 0 || p.guns[p.gun] >= g.mag) return; p.load = g.load; say('load', 'Reloading'); };
  m.swap = () => { const k = Object.keys(p.guns); p.gun = k[(k.indexOf(p.gun) + 1) % k.length]; p.load = 0; p.cool = .25; say('swap', GUNS[p.gun].n); };
  m.heal = () => { if (!p.kits || p.hp >= 100 || p.heal > 0) return; p.kits--; p.heal = 1.6; say('heal', 'Using a medical kit'); };
  m.wall = () => { if (!p.walls) return; p.walls--; m.walls.push({ x: p.x + Math.sin(p.yaw) * 2, z: p.z + Math.cos(p.yaw) * 2, a: p.yaw, hp: 130, t: 16 }); say('wall', 'Energy wall up'); };
  const hitYou = (n, b) => { if (p.vest > 0) { const s = Math.min(p.vest, n * .55); p.vest -= s; n -= s; } p.hp -= n; say('hurt', '', { x: b?.x, z: b?.z }); };

  m.step = dt => {
    if (m.over) return; m.t += dt; const z = m.zone; p.cool = Math.max(0, p.cool - dt);
    if (p.load > 0 && (p.load -= dt) <= 0) { p.load = 0; p.guns[p.gun] = GUNS[p.gun].mag; } if (p.heal > 0 && (p.heal -= dt) <= 0) { p.heal = 0; p.hp = Math.min(100, p.hp + 55); }
    // zone: wait, then close in to the next circle
    if (z.wait > 0) { z.wait -= dt; if (z.wait <= 0) { z.phase++; z.fx = z.x; z.fz = z.z; z.fr = z.r; z.nr = [22, 14, 8, 4, 1.5][z.phase - 1] ?? 0; const a = rnd() * 6.283, d = rnd() * Math.max(0, z.r - z.nr) * .7; z.nx = z.x + Math.sin(a) * d; z.nz = z.z + Math.cos(a) * d; z.move = 0; say('zone', 'The zone is closing'); } }
    else { z.move += dt / 9; const k = Math.min(1, z.move); z.x = z.fx + (z.nx - z.fx) * k; z.z = z.fz + (z.nz - z.fz) * k; z.r = z.fr + (z.nr - z.fr) * k; if (k >= 1) z.wait = L.zone / 6; }
    const burn = 2.5 + z.phase * 1.4;
    // you
    const sp = p.heal > 0 ? 1.6 : 4.4, n = Math.max(1, H(p.mx, p.mz)), s = Math.sin(p.yaw), c = Math.cos(p.yaw); p.x += (c * p.mx / n + s * p.mz / n) * sp * dt; p.z += (-s * p.mx / n + c * p.mz / n) * sp * dt; const pd = H(p.x, p.z); if (pd > R0 - 2) { p.x *= (R0 - 2) / pd; p.z *= (R0 - 2) / pd; }
    p.out = H(p.x - z.x, p.z - z.z) > z.r; if (p.out) p.hp -= burn * dt; if (p.fire) m.shoot();
    for (const k of m.crates) if (H(k.x - p.x, k.z - p.z) < 1.5) { const w = k.what; k.gone = true; if (GUNS[w]) { p.guns[w] = GUNS[w].mag; if (p.gun === 'pistol' || GUNS[w].mag && w === 'rifle') p.gun = w; say('loot', GUNS[w].n); } else if (w === 'kit') { p.kits++; say('loot', 'Medical kit'); } else if (w === 'vest') { p.vest = 100; say('loot', 'Vest'); } else { p.walls++; say('loot', 'Energy wall'); } } m.crates = m.crates.filter(k => !k.gone);
    for (const w of m.walls) w.t -= dt; m.walls = m.walls.filter(w => w.t > 0 && w.hp > 0); for (const b of m.beams) b.t -= dt; m.beams = m.beams.filter(b => b.t > 0);
    // robots
    for (const b of [...m.bots]) {
      if (b.hp <= 0) continue; b.hurt = Math.max(0, b.hurt - dt); b.cool -= dt; b.turn -= dt; b.step += dt * b.sp * 2.2; const dy = H(p.x - b.x, p.z - b.z);
      if (b.turn <= 0) { b.turn = .8 + rnd() * 1.6; let best = dy < 26 ? dy * (b.foe === 'you' ? .5 : 1) : 1e9, who = dy < 26 ? 'you' : null; for (const o of m.bots) if (o !== b) { const d = H(o.x - b.x, o.z - b.z) * 1.15; if (d < best && d < 24) { best = d; who = o; } } b.foe = who; const f = who === 'you' ? p : who; const far = f ? H(f.x - b.x, f.z - b.z) : 0; b.dir = f ? Math.atan2(f.x - b.x, f.z - b.z) + (far > 14 ? (rnd() - .5) * 1.2 : far < 7 ? 3.1 + (rnd() - .5) : (rnd() < .5 ? 1 : -1) * (1.2 + rnd() * .7)) : rnd() * 6.283; }
      const zx = z.wait > 0 ? z.x : z.nx, zz = z.wait > 0 ? z.z : z.nz, zr = z.wait > 0 ? z.r : z.nr; if (H(b.x - zx, b.z - zz) > Math.max(.6, zr - 1.5)) b.dir = Math.atan2(zx - b.x, zz - b.z) + Math.sin(b.step) * .3;
      const v = b.sp * (b.aim > 0 ? .25 : 1); b.x += Math.sin(b.dir) * v * dt; b.z += Math.cos(b.dir) * v * dt; if (H(b.x - z.x, b.z - z.z) > z.r) { b.hp -= burn * 1.3 * dt; if (b.hp <= 0) { out(b, 'zone'); continue; } }
      const f = b.foe === 'you' ? p : b.foe; if (!f || f.hp <= 0) { b.foe = null; b.aim = 0; continue; } const d = H(f.x - b.x, f.z - b.z);
      if (b.aim > 0) { b.aim -= dt; if (b.aim <= 0) { // the shot, after a warning light
        b.cool = 1.1 + rnd() * 1.5; const wall = blocked(b.x, b.z, f.x, f.z); m.beams.push({ x: b.x, z: b.z, y: b.up + b.h * .7, tx: f.x, tz: f.z, ty: f === p ? 1.2 : f.up + f.h * .5, t: .12, you: f === p }); if (wall) { const w = m.walls[0]; if (w) w.hp -= 12; }
        else if (f === p) { const run = p.mx || p.mz ? .55 : 1; if (rnd() < Math.min(.9, L.aim * run * (1.35 - d / 34))) hitYou(L.hit * (b.kind === 'tank' ? 1.7 : b.kind === 'drone' ? .7 : 1), b); else say('miss', '', { x: b.x, z: b.z }); }
        else if (rnd() < .3) { f.hp -= 15; f.hurt = .18; if (f.hp <= 0) out(f, 'bot'); } } }
      else if (b.cool <= 0 && d < 26) b.aim = Math.max(.35, .5 + L.wake * .35);
    }
    if (p.hp <= 0) { p.hp = 0; m.place = m.bots.length + 1; m.over = 'out'; } else if (!m.bots.length) { m.place = 1; m.over = 'won'; m.stars = p.hp >= 60 ? 3 : p.hp >= 25 ? 2 : 1; }
  };
  return m;
}
