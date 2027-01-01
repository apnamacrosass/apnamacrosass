// The page about hygiene, skin and hair. The parts stand in js/life/grooming/: guides (the stage with drawing and clock), routine (skin,
// hair, ingredients, signs), cuts (haircuts), places (barbers nearby), products. All texts with their sources: data/life/grooming.json.
import { $ } from '../kit.js';
import { start } from './frame.js';
import { t } from './words.js';
import { care, redraw } from './grooming/routine.js';
import { data } from './grooming/window.js';
import { gallery, haircuts } from './grooming/cuts.js';
import { places } from './grooming/places.js';
import { products } from './grooming/products.js';
import { stage } from './grooming/guides.js';

const loading = fetch('data/life/grooming.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); loading.catch(() => {});
await start();
try { Object.assign(data, await loading); } catch { $('#stepT').textContent = t('The texts could not be loaded. Please open the page again when you have a connection.'); $('#gMain').textContent = t('Try again'); $('#gMain').onclick = () => location.reload(); }
if (data.guides) { stage(() => { redraw(); gallery(); }); care(); haircuts(); places(); products(); }
