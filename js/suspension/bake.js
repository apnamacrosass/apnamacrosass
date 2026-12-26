// Soft contact shading: the machine is filled into a coarse grid of cells once, then every vertex looks around in a few
// directions and becomes darker the more cells are in the way. The same rays give the shadow under the machine.
const spread = n => Array.from({ length: n }, (_, i) => { const y = 1 - (i + 0.5) * 2 / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
export function bake(T, meshes, box, fine) {
  const S = fine ? 0.055 : 0.075, lo = box.min.clone().subScalar(S * 3), dim = box.max.clone().sub(box.min).divideScalar(S).addScalar(7).floor(), nx = dim.x, ny = dim.y, nz = dim.z, grid = new Uint8Array(nx * ny * nz), v = new T.Vector3(), jobs = [];
  for (const o of meshes) {
    const p = o.geometry.attributes.position, w = new Float32Array(p.count * 3), idx = o.geometry.index.array; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; } jobs.push([o, w]);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = w[b] - w[a], uy = w[b + 1] - w[a + 1], uz = w[b + 2] - w[a + 2], wx = w[c] - w[a], wy = w[c + 1] - w[a + 1], wz = w[c + 2] - w[a + 2], n = Math.min(90, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz)) / (S * 0.8)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const s = i / n, r = j / n, x = Math.floor((w[a] + ux * s + wx * r - lo.x) / S), y = Math.floor((w[a + 1] + uy * s + wy * r - lo.y) / S), z = Math.floor((w[a + 2] + uz * s + wz * r - lo.z) / S); if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) grid[(z * ny + y) * nx + x] = 1; }
    }
  }
  const look = (x, y, z, ax, ay, az, dirs, reach) => { // share of the sky that is free above a surface with normal a
    let free = 0, sum = 0; const step0 = S * 1.1; for (const [dx, dy, dz] of dirs) {
      const w = dx * ax + dy * ay + dz * az; if (w < 0.12) continue; sum += w; let l = step0, st = S * 0.95, open = 1; while (l < reach) { const i = Math.floor((x + dx * l - lo.x) / S), j = Math.floor((y + dy * l - lo.y) / S), k = Math.floor((z + dz * l - lo.z) / S); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) break; if (grid[(k * ny + j) * nx + i]) { open = l / reach * 0.55; break; } l += st; st *= 1.12; }
      if (open === 1 && dy < -0.05 && y + dy * reach < 0) open = 0.75; free += w * open;
    } return sum ? free / sum : 1; };
  const dirs = spread(fine ? 40 : 26);
  for (const [o, w] of jobs) { const g = o.geometry, n = g.attributes.normal, aux = g.attributes.aux, count = g.attributes.position.count; if (g.userData.baked) continue; g.userData.baked = true;
    for (let i = 0; i < count; i++) { v.set(n.getX(i), n.getY(i), n.getZ(i)).transformDirection(o.matrixWorld); const q = look(w[i * 3] + v.x * S * 1.35, w[i * 3 + 1] + v.y * S * 1.35, w[i * 3 + 2] + v.z * S * 1.35, v.x, v.y, v.z, dirs, 1.15); aux.array[i * 4 + 2] = Math.round(255 * Math.max(0.12, Math.min(1, q * 1.08))); } aux.needsUpdate = true; }
  // shadow on the ground, seen from above; it runs out softly before the edge of its square
  const G = 96, W = 10, a = new Float32Array(G * G), up = spread(90).filter(d => d[1] > 0.05), d = new Uint8Array(G * G * 4); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) a[j * G + i] = 1 - look((i / (G - 1) - 0.5) * W, 0.02, (j / (G - 1) - 0.5) * W, 0, 1, 0, up, 2.6);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let s = 0, k = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const p = i + x, q = j + y; if (p >= 0 && q >= 0 && p < G && q < G) { const w = x || y ? 1 : 2; s += a[q * G + p] * w; k += w; } } const far = Math.min(1, Math.max(0, (Math.hypot(i / (G - 1) - 0.5, (j / (G - 1) - 0.5) * 1.05) * 2 - 0.5) / 0.48)), e = 1 - far * far * (3 - 2 * far); d[(j * G + i) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, s / k - 0.07) * 1.25) * e); }
  const tex = new T.DataTexture(d, G, G, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true; return { shadow: tex, size: W };
}
