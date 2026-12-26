// Small signs for buttons. Filled ones and, after the bar, ones that are drawn with a line.
import { svg } from '../kit.js';
const FILLED = { play: 'M7 4v16l13-8z', pause: 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z', next: 'M5 4v16l10-8zM17 4h3v16h-3z', back: 'M19 4v16L9 12zM4 4h3v16H4z' };
const LINES = { ear: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', tick: 'M5 12.5l4.5 4.5L19 7', cross: 'M6 6l12 12M18 6L6 18', print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', warn: 'M12 4L2.5 20h19zM12 10v5M12 17.5v.1' };
export const icon = name => svg('svg', { viewBox: '0 0 24 24', class: name in FILLED ? 'ic' : 'ic ln', 'aria-hidden': 'true' }, svg('path', { d: FILLED[name] ?? LINES[name] }));
