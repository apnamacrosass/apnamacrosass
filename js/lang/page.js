// english.html and japanese.html: the player with its playlist, the text of the lesson below it, and on the English page the typing practice.
import { $, el } from '../kit.js';
import { start, count, title } from './data.js';
import { state, set, forget } from './state.js';
import { startFilms } from '../film/data.js';
import { makePlayer } from '../film/player.js';
import { makeList } from '../film/list.js';
import { makeProgress } from './progress.js';
import { makeLesson } from './lesson.js';
import { makeSearch } from './search.js';
import { beforeListen, quiet } from './voice.js';

const TITLE = document.title, host = $('#film');
try { await Promise.all([start(), startFilms()]); } catch (e) { host.replaceChildren(el('p', null, 'The videos could not be loaded. Check your connection, then load the page again.')); throw e; }

// the lesson of the address, otherwise the one from the last visit
const wanted = () => { const n = +(location.hash.match(/^#lesson-(\d+)$/)?.[1] ?? 0); return n >= 1 && n <= count() ? n : 0; }, begin = wanted() || Math.min(state.last || 1, count());
const player = makePlayer(host), list = makeList($('#films'), player, begin), view = makeLesson(player); makeProgress(); makeSearch();
beforeListen(() => player.pause()); player.beforePlay(quiet);
const auto = $('#auto'); auto.checked = state.auto !== false; auto.addEventListener('change', () => set({ auto: auto.checked }));
$('#forget').addEventListener('click', e => { if (e.target.dataset.sure) { forget(); delete e.target.dataset.sure; e.target.textContent = 'Your progress is deleted'; } else { e.target.dataset.sure = 1; e.target.textContent = 'Press again to delete it'; } });

// The typing practice is built when somebody comes near it. It follows the player as long as nobody is typing.
let stage = null; const desk = $('#stage');
if (desk) new IntersectionObserver(async (seen, me) => { if (!seen.some(x => x.isIntersecting)) return; me.disconnect(); const { makeStage } = await import('./stage.js'); stage = makeStage(); desk.replaceChildren(stage.node); stage.open(player.number || 1, () => [el('a.btn.pri', { href: '#film' }, 'Back to the video')]); }, { rootMargin: '500px' }).observe(desk);

let shown = 0;
player.onChange(n => {
  if (!n || n === shown) return; shown = n; document.title = `${n}. ${title(n)[0]} | ${TITLE}`;
  if (/^#lesson-/.test(location.hash) && location.hash !== `#lesson-${n}`) history.replaceState(null, '', `#lesson-${n}`);
  view.open(n); if (stage && !stage.busy) stage.open(n);
});
function route(first) {
  const n = wanted(), unit = +(location.hash.match(/^#unit-(\d+)$/)?.[1] ?? 0);
  if (n) { player.open(n); if (!first) host.scrollIntoView({ block: 'start' }); return; }
  if (first) player.open(begin); if (unit) list.show(unit);
}
addEventListener('hashchange', () => route()); route(true);
