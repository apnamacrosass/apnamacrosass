import { initDrive } from './game.js';
try { initDrive(); } catch (e) { console.error(e); document.getElementById('dvLoad').textContent = 'The 3D game could not start. Your browser may have 3D graphics (WebGL) turned off.'; }
