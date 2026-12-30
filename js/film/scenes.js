// Cuts a film into scenes. Every scene knows when it begins and ends; the player shows the one that belongs to the time.
export function scenesOf(l, f) {
  const out = [], put = (kind, at, label, more) => out.push({ kind, at: Math.max(0, at), label, ...more });
  put('title', 0, 'Title');
  if (f.w) put('welcome', f.w[0] - 0.25, 'How it works');
  put('rule', (f.w ? f.w[1] : f.t[3]) + 0.25, 'The rule');
  if (f.k) put('letters', f.r[1] + 0.3, 'The letters');
  put('go', f.g[0] - 0.25, 'Listen and speak');
  f.s.forEach((s, i) => put('sentence', i ? f.s[i - 1][6] + 0.08 : s[0] - 0.3, `Sentence ${i + 1}`, { i }));
  if (f.m) put('mistake', f.m[0] - 0.15, 'The typical mistake');
  f.q?.forEach((q, k) => put('quiz', q[0] - 0.1, `Question ${k + 1}`, { k }));
  put('end', f.z[0] - 0.15, 'Well done');
  out.forEach((s, i) => { s.to = out[i + 1]?.at ?? f.d; });
  return out;
}
export const sceneAt = (scenes, t) => { let i = scenes.length - 1; while (i > 0 && t < scenes[i].at) i--; return i; };
