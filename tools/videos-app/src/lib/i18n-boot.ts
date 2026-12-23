import { LANGS } from '@/i18n/ui';

/** Runs before the page paints: language, direction and the background colour chosen on the main website, without a flash. */
export const BOOT = `(function(){var d=document.documentElement,l,t;try{l=localStorage.getItem('apnama-videos-lang');t=localStorage.getItem('apnama-theme')}catch(e){}var ok=${JSON.stringify(LANGS)};if(ok.indexOf(l)<0){l=(navigator.languages||[navigator.language]).map(function(x){return String(x).slice(0,2)}).filter(function(x){return ok.indexOf(x)>=0})[0]||'en'}d.lang=l;d.dir=l==='ar'?'rtl':'ltr';d.dataset.theme=t==='white'||t==='blue'||t==='gray'?'light':'dark'})()`;
