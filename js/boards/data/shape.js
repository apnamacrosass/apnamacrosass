// Outline of a board with round corners, as points. notches: middles of small round cuts at the lower edge.
export const rounded = (w, h, r, notches = []) => {
  const arc = (x, y, from) => Array.from({ length: 6 }, (_, i) => { const a = (from + i * 18) * Math.PI / 180; return [+(x + r * Math.cos(a)).toFixed(3), +(y + r * Math.sin(a)).toFixed(3)]; });
  const cut = [...notches].sort((a, b) => b - a).flatMap(x => [[1.7, 0], [1.45, -0.4], [1, -0.8], [-1, -0.8], [-1.45, -0.4], [-1.7, 0]].map(([a, b]) => [x + a, h + b]));
  return [...arc(r, r, 180), ...arc(w - r, r, 270), ...arc(w - r, h - r, 0), ...cut, ...arc(r, h - r, 90)];
};
