// The camera of the scene: from which side we look, how large, and where the middle is. No picture here, only numbers.
import { dot } from './shapes.js';
const RAD = Math.PI / 180;
export const HOME = { yaw: -45, pitch: 33 };

export function axes(yaw, pitch) {
  const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), a = Math.sin(pitch * RAD), b = Math.cos(pitch * RAD);
  return { yaw, pitch, r: [-s, c, 0], u: [-c * a, -s * a, b], v: [c * b, s * b, a] };
}
// All corners of everything in the scene, taken once: the picture must not jump when a barrier rises
export function reach(scene) {
  if (scene.reach) return scene.reach; const all = [];
  for (const it of scene.items) { if (it.count !== it.g.count) { it.count = -1; scene.settle(it); } for (const x of [it.lo[0], it.hi[0]]) for (const y of [it.lo[1], it.hi[1]]) for (const z of [it.lo[2], it.hi[2]]) all.push([x, y, z]); }
  if (scene.plate) for (const [x, y] of scene.plate.outline) all.push([x, y, 0], [x, y, -scene.plate.thick]);
  return scene.reach = [...all, ...(scene.room ?? [])];
}
// A view that shows the whole scene in w by h points. zoom and the middle (a point in the scene) are the visitor's.
export function fit(scene, w, h, { yaw, pitch, zoom = 1, to = null, mix = 1, pad = [16, 16, 16, 16] }) {
  const a = axes(yaw, pitch); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of reach(scene)) { const x = dot(p, a.r), y = -dot(p, a.u); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const [t, r, b, l] = pad, W = w - l - r, H = h - t - b, scale = Math.min(W / (x1 - x0), H / (y1 - y0)) * zoom, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let mx = cx, my = cy;
  if (to) { mx = cx + (dot(to, a.r) - cx) * mix; my = cy + (-dot(to, a.u) - cy) * mix; }
  return { ...a, scale, x: l + W / 2 - mx * scale, y: t + H / 2 - my * scale };
}
