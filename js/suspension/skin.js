// One material for the whole machine, so that a moving piece costs one draw call. Every vertex carries the number of
// its stuff (steel, bronze, rubber …); colour, metal, roughness and surface texture come from the table below.
const STUFF = [ // name, colour, metal, rough, streaks, grain, grooves per unit, groove depth
  ['steel', '#cbc7c8', 1, 0.31, 0.24, 0.03], ['alu', '#d6d3cf', 1, 0.29, 0.42, 0.03], ['chrome', '#eceef2', 1, 0.08, 0.05, 0], ['bronze', '#bd8248', 1, 0.28, 0.4, 0.05],
  ['cast', '#a06f41', 0.9, 0.52, 0.1, 0.8], ['spring', '#0c1fe0', 0, 0.24, 0.05, 0.03], ['blue', '#2a66d0', 0.7, 0.29, 0.3, 0.03], ['black', '#29292d', 0.7, 0.4, 0.3, 0.05],
  ['tread', '#2c2c2f', 0, 0.76, 0, 0.45], ['side', '#37373a', 0, 0.6, 0.05, 0.2], ['red', '#b11224', 0, 0.36, 0.04, 0.05], ['bolt', '#b3b1b2', 1, 0.24, 0.15, 0.02],
  ['sheet', '#bdb9b7', 0.6, 0.42, 0.2, 0.06], ['castalu', '#b9b7b8', 1, 0.44, 0.1, 0.28], ['cap', '#d01019', 0.6, 0.28, 0.2, 0.02], ['dark', '#47474c', 0.9, 0.42, 0.3, 0.15],
  ['strap', '#26262a', 0, 0.85, 0.2, 0.3, 26, 0.006], ['thread', '#35353a', 0.9, 0.36, 0.1, 0.02, 34, 0.009], ['disc', '#a5a4a7', 1, 0.3, 1, 0.02, 60, 0.0012], ['liner', '#1d1d20', 0, 0.9, 0, 0.3],
];
export const K = Object.fromEntries(STUFF.map(([name], i) => [name, i]));

const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// Smooth noise that repeats after w × h cells
function noise(size, w, h, next) { const g = Float32Array.from({ length: w * h }, next), f = t => t * t * (3 - 2 * t); return (x, y) => { const a = x / size * w, b = y / size * h, i = Math.floor(a), j = Math.floor(b), u = f(a - i), v = f(b - j), q = (p, r) => g[(r % h) * w + p % w]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }
// look: brushed streaks along u, cast grain, single scratches, soft clouds. tilt: how much grain and streaks lean along u and v.
export function grainTextures(T, S = 256) {
  const next = rng(77), d = new Uint8Array(S * S * 4), t = new Uint8Array(S * S * 4), a = noise(S, 5, S, next), b = noise(S, 14, S / 2, next), c = noise(S, 60, 60, next), e = noise(S, 110, 110, next), f = noise(S, 30, 30, next), g = noise(S, 5, 5, next), h = noise(S, 11, 11, next), byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  const streak = new Float32Array(S * S), grit = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; streak[i] = 0.62 * a(x, y) + 0.38 * b(x, y); grit[i] = 0.5 + 1.35 * (0.4 * c(x, y) + 0.18 * e(x, y) + 0.42 * f(x, y) - 0.5); d[i * 4] = byte(streak[i]); d[i * 4 + 1] = byte(grit[i]); d[i * 4 + 3] = byte(0.65 * g(x, y) + 0.35 * h(x, y)); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, at = (m, p, q) => m[((y + q + S) % S) * S + (x + p + S) % S], k = S / 256 * 1.6; t[i] = byte(0.5 + k * (at(grit, 1, 0) - at(grit, -1, 0))); t[i + 1] = byte(0.5 + k * (at(grit, 0, 1) - at(grit, 0, -1))); t[i + 2] = byte(0.5 + k * 0.5 * (at(streak, 0, 1) - at(streak, 0, -1))); t[i + 3] = 255; }
  for (let n = 0; n < 90; n++) { let x = next() * S, y = next() * S; const w = next() * 6.283, l = 10 + next() * 60, k = 60 + next() * 170; for (let s = 0; s < l; s++) { const i = ((Math.floor(y + S) % S) * S + Math.floor(x + S) % S) * 4 + 2; d[i] = Math.max(d[i], k * Math.sin(Math.PI * s / l)); x += Math.cos(w); y += Math.sin(w); } }
  return [d, t].map(data => { const m = new T.DataTexture(data, S, S, T.RGBAFormat); m.wrapS = m.wrapT = T.RepeatWrapping; m.magFilter = T.LinearFilter; m.minFilter = T.LinearMipmapLinearFilter; m.generateMipmaps = true; m.anisotropy = 4; m.needsUpdate = true; return m; });
}

export function skins(T, fine) {
  const lin = hex => new T.Color(hex).convertSRGBToLinear(), A = STUFF.map(([, c, m]) => { const q = lin(c); return new T.Vector4(q.r, q.g, q.b, m); }), B = STUFF.map(([, , , r, s, g]) => new T.Vector4(r, s, g, 0)), C = STUFF.map(s => new T.Vector2(s[6] ?? 0, s[7] ?? 0));
  const [grain, tilt] = grainTextures(T, fine ? 256 : 128), shared = { stuffA: { value: A }, stuffB: { value: B }, stuffC: { value: C }, grain: { value: grain }, tilt: { value: tilt }, baked: { value: 1 } }, all = [];
  // glow: colour that marks a chosen part; cut: a plane that opens the solids; their inside is drawn as a flat, hatched section
  const make = ({ glow = null, cut = null } = {}) => {
    const m = new T.MeshStandardMaterial({ side: cut ? T.DoubleSide : T.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, clippingPlanes: cut ? [cut] : null, clipShadows: true }), n = STUFF.length;
    const own = { glow: { value: new T.Vector4(0, 0, 0, 0) } }; if (glow) { const q = lin(glow); own.glow.value.set(q.r, q.g, q.b, 0.45); }
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, shared, own);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aux; uniform vec4 stuffA[${n}]; uniform vec4 stuffB[${n}]; uniform vec2 stuffC[${n}]; uniform float baked;\nvarying vec4 vA; varying vec4 vB; varying vec2 vC; varying vec2 vG;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nint kind = int(aux.x + 0.5); vA = stuffA[kind]; vB = stuffB[kind]; vB.w = aux.y / 255.0 * mix(1.0, aux.z / 255.0, baked); vC = stuffC[kind]; vG = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grain; uniform sampler2D tilt; uniform vec4 glow; varying vec4 vA; varying vec4 vB; varying vec2 vC; varying vec2 vG;')
        .replace('#include <color_fragment>', `vec4 near = texture2D(grain, vG * 1.7), far = texture2D(grain, vG * 0.37 + 0.31);
          float streak = (near.r - 0.5) * vB.y, grit = (near.g - 0.5) * vB.z, cloud = far.a - 0.5;
          diffuseColor.rgb = vA.rgb * (1.0 + streak * 0.12 + grit * 0.7 + cloud * 0.07);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vB.x + streak * 0.2 + grit * 0.25 + cloud * 0.08 + near.b * 0.1 * vA.a, 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vA.a;')
        .replace('#include <normal_fragment_maps>', `
          vec3 slope = texture2D(tilt, vG * 1.7).rgb - 0.5; float wave = vG.y * vC.x; vec2 lean = slope.rg * vB.z * 1.5 + vec2(0.0, slope.b * vB.y * 0.5 + vC.y * vC.x * 3.1416 * cos(wave * 6.2832) * (1.0 - smoothstep(0.2, 0.5, fwidth(wave))));
          vec3 qx = dFdx(-vViewPosition), qy = dFdy(-vViewPosition); vec2 gx = dFdx(vG), gy = dFdy(vG); float wide = gx.x * gy.y - gy.x * gx.y;
          if (abs(wide) > 1e-14) normal = normalize(normal - normalize((qx * gy.y - qy * gx.y) * sign(wide)) * lean.x - normalize((qy * gx.x - qx * gy.x) * sign(wide)) * lean.y);`)
        .replace('#include <aomap_fragment>', `float shade = vB.w, facing = saturate(dot(geometry.normal, geometry.viewDir));
          reflectedLight.indirectDiffuse *= shade; reflectedLight.indirectSpecular *= mix(shade, computeSpecularOcclusion(facing, shade, material.specularRoughness), 0.35); reflectedLight.directSpecular *= mix(0.25, 1.0, shade); reflectedLight.directDiffuse *= mix(0.55, 1.0, shade);`)
        .replace('#include <tonemapping_fragment>', `${cut ? 'if (!gl_FrontFacing) { float line = step(0.72, fract((gl_FragCoord.x - gl_FragCoord.y) / 11.0)); gl_FragColor.rgb = mix(vA.rgb * 0.62 + 0.03, vA.rgb * 0.16, line * 0.85); }' : ''}\ngl_FragColor.rgb = mix(gl_FragColor.rgb, glow.rgb, glow.a * (0.35 + 0.65 * pow(1.0 - facing, 1.6)));\n#include <tonemapping_fragment>`);
    };
    m.customProgramCacheKey = () => `suspension${cut ? '-cut' : ''}`; m.glow = own.glow; all.push(m); return m;
  };
  return { make, shared, dispose() { grain.dispose(); tilt.dispose(); all.forEach(m => m.dispose()); } };
}
