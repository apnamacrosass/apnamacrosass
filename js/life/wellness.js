// Sleep and calm: the breathing circle on top, below it nights, breaks, exercises to read along, a quiet look at the days, and where help is.
import { $ } from '../kit.js';
import { start } from './frame.js';
import * as store from './store.js';
import { key } from './plan.js';
import { mood } from './quick.js';
import { breathing } from './wellness/breath.js';
import { paintSleep, sleep } from './wellness/sleep.js';
import { breaks, paintBreaks } from './wellness/breaks.js';
import { guide } from './wellness/guide.js';
import { freshDay, mind, paintMind } from './wellness/mind.js';
import { help } from './wellness/help.js';

await start(); let today = key(), wait;
const all = () => { help(); paintSleep(); paintBreaks(); paintMind(); }, later = () => { clearTimeout(wait); wait = setTimeout(all, 30); }; // several changes at once are painted once
breathing(() => mood()); sleep(); breaks(); mind(); all(); guide(); store.on(['day', 'task', 'block', 'me'], later);
setInterval(() => { if (!document.hidden && key() !== today) { today = key(); freshDay(); all(); } }, 30000);
