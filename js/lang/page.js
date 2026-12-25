// english.html and japanese.html: loads the list of lessons and shows either the overview or one lesson.
import { $, el } from '../kit.js';
import { start, count, title, lang } from './data.js';
import { state, forget } from './state.js';
import { makeStage } from './stage.js';
import { makePlayer } from './player.js';
import { makeOverview } from './overview.js';
import { makeLesson } from './lesson.js';
import { makeSearch } from './search.js';
import { viewSwitch } from './switch.js';

const TITLE = document.title, HOME = ['start', 'playlist', 'search'].map(id => $(`#${id}`)), hero = $('#stage'), lessonBox = $('#lesson');
try { await start(); } catch (e) { hero.replaceChildren(el('p.note', null, 'The lessons could not be loaded. Check your connection, then load the page again.')); throw e; }

const stage = makeStage(), player = makePlayer(), overview = makeOverview(player), view = makeLesson(stage, player);
makeSearch(); $('#views').append(viewSwitch());
const play = $('#playall'), from = () => { play.lastChild.textContent = (state.heard ?? 1) > 1 ? `Play the playlist from lesson ${state.heard}` : 'Play the playlist'; };
play.addEventListener('click', () => player.play()); player.onChange(from); from();
$('#forget').addEventListener('click', e => { if (e.target.dataset.sure) { forget(); delete e.target.dataset.sure; e.target.textContent = 'Your progress is deleted'; } else { e.target.dataset.sure = 1; e.target.textContent = 'Press again to delete it'; } });

let home = null;                                           // where the reader was in the list before opening a lesson
async function route() {
  const n = +(location.hash.match(/^#lesson-(\d+)$/)?.[1] ?? 0), inside = n >= 1 && n <= count(), was = view.number;
  if (inside && !was) home = scrollY;
  for (const part of HOME) part.hidden = inside; lessonBox.hidden = !inside;
  if (inside) { document.title = `${title(n)[0]}, lesson ${n} | ${lang === 'en' ? 'English' : 'Japanese'}`; await view.open(n); scrollTo({ top: 0, behavior: 'instant' }); return; }
  document.title = TITLE; view.close(); hero.replaceChildren(stage.node); stage.open(Math.min(state.last, count()));
  const unit = +(location.hash.match(/^#unit-(\d+)$/)?.[1] ?? 0);
  if (unit) overview.show(unit);
  else if (was && home !== null && location.hash === '#playlist') scrollTo({ top: Math.max(home, $('#playlist').offsetTop - 80), behavior: 'instant' });
  else if (was && /^#[a-z]+$/.test(location.hash)) $(location.hash)?.scrollIntoView();   // the page has grown again since the browser jumped
}
addEventListener('hashchange', route); route();
