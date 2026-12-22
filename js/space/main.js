import { initExplorer } from './explorer.js';
import { initEarth } from './earth.js';
import { LESSONS } from './physics.js';
import { initCourse } from '../course-ui.js';
import { el } from './stage.js';
const $ = id => document.getElementById(id), bad = (id, e) => { console.error(e); $(id).textContent = 'The 3D view could not start. Your browser may have 3D graphics (WebGL) turned off.'; };
try { initExplorer(); } catch (e) { bad('pStage', e); }
initCourse({ lessons: LESSONS, key: 'apnama-space-course', foot: () => [el('a', { className: 'btn', href: '#planets', textContent: 'Back to the planets' })] });
const c = /c=\w\w/.test(location.hash), go = () => { try { initEarth(); } catch (e) { bad('eStage', e); } }; if (c) { go(); $('earth').scrollIntoView(); } else { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: '600px' }); o.observe($('earth')); }
addEventListener('hashchange', () => { if (/^#c=/.test(location.hash)) $('earth').scrollIntoView(); });
