// Numbers and sentences of the live market, in one place: English for the page, English or Hindi for the voice.
import { AFTER } from './numbers.js';
export const pct = (v, d = 2) => Number.isFinite(v) ? `${v < 0 ? '−' : '+'}${Math.abs(v * 100).toFixed(Math.abs(v) >= 0.0995 ? Math.min(1, d) : d)}%` : '–';
export const size = v => Number.isFinite(v) ? `${Math.abs(v * 100).toFixed(Math.abs(v) >= 0.0995 ? 1 : 2)}%` : '–';
export const digits = p => p >= 1000 ? 2 : p >= 10 ? 2 : p >= 1 ? 3 : p > 0 ? Math.min(10, 3 - Math.floor(Math.log10(p))) : 2;
export const price = (p, d = digits(p)) => Number.isFinite(p) ? p.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
export const usd = v => !Number.isFinite(v) ? '–' : v >= 1e9 ? `$${(v / 1e9).toFixed(2)} billion` : v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)} million` : v >= 1e3 ? `$${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)} thousand` : `$${v.toFixed(0)}`;
export const usdShort = v => !Number.isFinite(v) ? '–' : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}k` : `$${v.toFixed(0)}`;
export const chanceText = p => Number.isFinite(p) ? `${Math.round(p * 100)}%` : '–';
export const time = (t, sec = true) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...(sec && { second: '2-digit' }) });
export const label = x => x.kind === 'share' ? `${x.name} token` : x.kind === 'gold' ? { PAXG: 'Gold (PAX)', XAUT: 'Gold (Tether)', EUR: 'Euro' }[x.id] : x.name;

const FALLING = { dip: 1, fall: 1, bigfall: 1 }, RISING = { hop: 1, jump: 1, bigjump: 1 };
export const tone = e => FALLING[e.kind] || e.kind === 'bottom' || e.kind === 'allfall' ? 'd' : RISING[e.kind] || e.kind === 'top' || e.kind === 'allrise' ? 'u' : e.kind === 'alarm' ? 'a' : 'n';
export function sentence(e) {
  const n = e.x ? label(e.x) : '';
  return { dip: () => `${n} falls: ${pct(e.value)} in 5 minutes`, fall: () => `${n} falls fast: ${pct(e.value)} in 5 minutes`, bigfall: () => `${n} drops hard: ${pct(e.value)} in 5 minutes`, hop: () => `${n} rises: ${pct(e.value)} in 5 minutes`, jump: () => `${n} rises fast: ${pct(e.value)} in 5 minutes`, bigjump: () => `${n} shoots up: ${pct(e.value)} in 5 minutes`,
    top: () => `${n}: highest price of 24 hours, ${price(e.value)}`, bottom: () => `${n}: lowest price of 24 hours, ${price(e.value)}`, busy: () => `${n}: ${e.value.toFixed(0)} times the usual money in 15 minutes`, risk: () => `${n}: the chance of a fall within the hour passed 50%`,
    allfall: () => `Nearly everything falls: ${e.value[0]} of ${e.value[1]} names in 5 minutes`, allrise: () => `Nearly everything rises: ${e.value[0]} of ${e.value[1]} names in 5 minutes`, alarm: () => e.value }[e.kind]();
}
// what a year of such moments was followed by; share tokens and gold behave differently, so only for coins
export function afterwards(e) {
  const a = AFTER[e.kind]; if (!a || e.kind === 'busy' || e.x?.kind !== 'coin') return ''; const [n, up, down] = a, [, u0] = AFTER.any;
  return `${n.toLocaleString('en-US')} such moments in a year: an hour later the price was higher ${Math.round(up)} times out of 100 and lower ${Math.round(down)}. After any moment: higher ${Math.round(u0)}.`;
}
// The voice puts recorded pieces together, like the announcements in a station: the name, what it does, how much.
// So it works for every name and every number, in both languages, also on a phone that has no voice of its own.
export const SAY = {
  en: { dip: 'is falling', fall: 'is falling fast', bigfall: 'has dropped hard', hop: 'is rising', jump: 'is rising fast', bigjump: 'has shot up', top: 'is at its highest price of the last 24 hours', bottom: 'is at its lowest price of the last 24 hours', busy: 'times the usual money in 15 minutes', risk: 'The chance of a fall within the hour is now above 50 percent.', allfall: 'Nearly the whole market is falling.', allrise: 'Nearly the whole market is rising.', in: 'In five minutes', point: 'point', end: 'percent', token: 'token' },
  hi: { dip: 'गिर रहा है', fall: 'तेज़ी से गिर रहा है', bigfall: 'बहुत तेज़ गिरा है', hop: 'बढ़ रहा है', jump: 'तेज़ी से बढ़ रहा है', bigjump: 'बहुत तेज़ ऊपर गया है', top: 'चौबीस घंटे के सबसे ऊँचे दाम पर है', bottom: 'चौबीस घंटे के सबसे निचले दाम पर है', busy: 'गुना पैसा, पंद्रह मिनट में', risk: 'एक घंटे के अंदर गिरने की संभावना अब पचास प्रतिशत से ऊपर है।', allfall: 'लगभग पूरा बाज़ार गिर रहा है।', allrise: 'लगभग पूरा बाज़ार बढ़ रहा है।', in: 'पाँच मिनट में', point: 'दशमलव', end: 'प्रतिशत', token: 'टोकन' },
};
export const aloud = x => x.kind === 'share' ? x.name : label(x);
export const spoken = (e, lang) => {
  const w = SAY[lang]; if (e.kind === 'alarm') return e.value.replace(/−/g, 'minus '); if (!e.x) return [w[e.kind]];
  const n = [aloud(e.x), ...(e.x.kind === 'share' ? [w.token] : [])]; if (e.kind === 'busy') return [...n, String(Math.min(99, Math.round(e.value))), w.busy]; if (e.kind === 'top' || e.kind === 'bottom' || e.kind === 'risk') return [...n, w[e.kind]];
  const [a, b] = Math.min(99.9, Math.abs(e.value * 100)).toFixed(1).split('.'); return [...n, w[e.kind], w.in, a, ...(b === '0' ? [] : [`${w.point} ${b}`]), w.end];
};
