// The few small symbols on the buttons.
import { svg } from '../kit.js';
const PATHS = {
  sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  play: 'M8 5.5v13l10.5-6.5z', pause: 'M8.5 5.5v13M15.5 5.5v13', back: 'M17.5 5.5v13L9 12zM6.5 5.5v13', skip: 'M6.5 5.5v13L15 12zM17.5 5.5v13',
  close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7', left: 'M14.5 6l-6 6 6 6', right: 'M9.5 6l6 6-6 6',
};
export const icon = name => svg('svg', { viewBox: '0 0 24 24', class: `lg-i lg-i-${name}`, 'aria-hidden': 'true' }, svg('path', { d: PATHS[name] }));
