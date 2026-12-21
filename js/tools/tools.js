// Tools page entry: start each tool on its own, so one failing tool never stops the others.
import { initDev } from './dev.js';
import { initPlay } from './play.js';
import { initCanvas } from './canvas.js';
import { initSip } from './sip.js';
import { initVideo } from './video.js';
import { initNews } from './news.js';
import { initDrive } from './drive.js';
import { initSheet } from './sheet.js';
import { initDoc } from './doc.js';
import { initMail } from './mail.js';

for (const [name, fn] of [['sheet', initSheet], ['doc', initDoc], ['mail', initMail], ['dev', initDev], ['play', initPlay], ['canvas', initCanvas], ['sip', initSip], ['video', initVideo], ['news', initNews], ['drive', initDrive]]) {
  try { fn(); } catch (e) { console.error(`Tool "${name}" failed to start:`, e); }
}
