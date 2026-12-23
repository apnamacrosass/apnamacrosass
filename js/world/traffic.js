// Shows the vehicles of a traffic simulation in the 3D street, and the traffic that comes the other way.
import { vehicle, rng } from './kit.js';
export function traffic(S, cc, { seed = 3, busy = 1 } = {}) {
  const held = new Map(), spare = {}, R = rng(seed), IN = ['IN', 'TH'].includes(cc), mix = IN ? ['car', 'auto', 'bike', 'bus', 'suv', 'auto', 'bike', 'truck', 'car', 'taxi'] : ['car', 'taxi', 'suv', 'car', 'bus', 'van', 'car', 'truck'], ox = -S.kerb * (S.half + S.med), opp = [];
  const n = Math.round(9 * busy); for (let i = 0; i < n * 2; i++) { const l = i % 2, o = vehicle(mix[Math.floor(R() * mix.length)], Math.floor(R() * 8), cc); o.rotation.y = Math.PI; o.position.x = ox - S.kerb * (1.7 + l * 3.3); S.scene.add(o); opp.push({ o, l, y: Math.floor(i / 2) * (190 / n) - 20 + R() * 7, v: l ? 7.5 : 9.5 }); }
  const take = c => { const k = c.kind + c.hue, a = (spare[k] ??= []).pop() ?? vehicle(c.kind, c.hue, cc); S.scene.add(a); return a; };
  return { sync(list, dt, y) { // list: { kind, hue, x, y, v, ry? }
    const now = new Set(list); for (const [c, o] of held) if (!now.has(c)) { S.scene.remove(o); (spare[c.kind + c.hue] ??= []).push(o); held.delete(c); }
    for (const c of list) { let o = held.get(c); if (!o) { held.set(c, o = take(c)); o.rotation.set(0, 0, 0); o.position.x = c.x; o.px = c.x; } const side = (c.x - o.px) / Math.max(.001, dt); o.px = c.x; o.position.set(c.x, 0, -c.y); if (c.ry !== undefined) o.rotation.y = c.ry; else o.rotation.y += (Math.max(-.32, Math.min(.32, -side / Math.max(4, c.v))) - o.rotation.y) * Math.min(1, dt * 7); }
    for (const c of opp) { const stop = S.stops?.(c.y); if (!stop) c.y -= c.v * dt; if (c.y < y - 30) c.y += 190; else if (c.y > y + 160) c.y -= 190; c.o.position.z = -c.y; } } };
}
