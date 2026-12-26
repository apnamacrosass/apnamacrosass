// The strip of road under the machine and the obstacle that comes along it. The truck stands still, the road moves.
import { height } from './road.js';
import { UNIT } from './link.js';
const WIDE = 2.75, CONTACT = 0.92; // half width of the road; the wheels touch it here
export function roadway(T, scene) {
  const group = new T.Group(); group.visible = false; scene.add(group);
  // one metre of road for each picture of the texture: a thin line at every metre
  const S = 64, d = new Uint8Array(S * 4 * 4), map = new T.DataTexture(d, S, 4, T.RGBAFormat); map.wrapS = map.wrapT = T.RepeatWrapping; map.magFilter = T.LinearFilter; map.minFilter = T.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8;
  const long = 26, flat = new T.PlaneGeometry(long, WIDE * 2, 8, 1), fade = []; for (let i = 0; i < flat.attributes.position.count; i++) fade.push(1, 1, 1, Math.max(0, 1 - Math.abs(flat.attributes.position.getX(i)) / (long / 2)) ** 0.6); flat.setAttribute('color', new T.Float32BufferAttribute(fade, 4)); { const uv = flat.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long * UNIT); }
  const tar = new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }), strip = new T.Mesh(flat, tar); strip.rotation.x = -Math.PI / 2; strip.position.y = 0.001; strip.renderOrder = -2.5; group.add(strip);
  const stone = new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), pen = new T.LineBasicMaterial({ transparent: true, opacity: 0.55 }); let block = null, edge = null;
  function shape(road) {
    block?.geometry.dispose(); edge?.geometry.dispose(); if (block) group.remove(block, edge); const n = road.high > 0 && road.length > 0.5 ? Math.ceil(road.length / 0.04) : 1, P = [], E = [], q = (a, b, c, e) => P.push(...a, ...b, ...c, ...a, ...c, ...e), at = (i, y, z) => [-i / n * road.length / UNIT, y, z], h = i => height(road, i / n * road.length) / UNIT;
    for (let i = 0; i < n; i++) { const a = h(i), b = h(i + 1); q(at(i, a, -WIDE), at(i + 1, b, -WIDE), at(i + 1, b, WIDE), at(i, a, WIDE)); for (const s of [1, -1]) { const w = s * WIDE, c = [at(i, 0, w), at(i, a, w), at(i + 1, b, w), at(i + 1, 0, w)]; s > 0 ? q(...c) : q(...c.reverse()); E.push(...at(i, a, w), ...at(i + 1, b, w)); } }
    for (const [i, s] of [[0, 1], [n, -1]]) { const y = h(i); if (y < 0.004) continue; const c = [at(i, 0, WIDE), at(i, 0, -WIDE), at(i, y, -WIDE), at(i, y, WIDE)]; s > 0 ? q(...c) : q(...c.reverse()); E.push(...at(i, y, -WIDE), ...at(i, y, WIDE)); for (const z of [WIDE, -WIDE]) E.push(...at(i, 0, z), ...at(i, y, z)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); block = new T.Mesh(g, stone); block.castShadow = block.receiveShadow = true; const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(E, 3)); edge = new T.LineSegments(l, pen); group.add(block, edge);
  }
  return { group, shape,
    colours(dark) { const base = dark ? [30, 33, 40, 230] : [186, 187, 194, 235], mark = dark ? [92, 100, 118, 255] : [142, 144, 154, 255]; for (let i = 0; i < S * 4; i++) d.set(i % S < 2 ? mark : base, i * 4); map.needsUpdate = true; stone.color.set(dark ? '#8b8f9a' : '#c9b79a').convertSRGBToLinear(); pen.color.set(dark ? '#0a0b0e' : '#2a261f'); },
    // way: metres driven; begin: metres until the wheel's middle stands above the start of the obstacle
    move(way, begin) { map.offset.x = -way; for (const o of [block, edge]) if (o) { o.position.x = CONTACT - (begin - way) / UNIT; o.visible = Math.abs(o.position.x) < 14; } },
    free() { flat.dispose(); map.dispose(); tar.dispose(); stone.dispose(); pen.dispose(); block?.geometry.dispose(); edge?.geometry.dispose(); } };
}
