// The weather of a place (Open-Meteo) and the search for places (Photon, made from OpenStreetMap). Sent is only what is needed: the
// words of a search, or a position rounded to about one kilometre. Nothing is asked before the visitor chooses a place.
import { w } from '../words.js';

const SKY = 'https://api.open-meteo.com/v1/forecast', PLACES = 'https://photon.komoot.io';
export const NOSKY = w('The weather service cannot be reached right now. Please set the weather yourself.'), FULL = w('The weather service has answered too many questions today. Please set the weather yourself.'), NOPLACE = w('The search for places cannot be reached right now. Please try again later.');
const trouble = why => Object.assign(new Error(why), { why });
async function ask(url, why) {
  let answer; try { answer = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout?.(12000) }); } catch { throw trouble(why); }
  if (answer.status === 429) throw trouble(why === NOSKY ? FULL : why); if (!answer.ok) throw trouble(why); try { return await answer.json(); } catch { throw trouble(why); }
}
const n = (v, low, high) => typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : undefined;
const near = v => Math.round(v * 100) / 100;

// The next 24 hours: [{ at: '2026-12-30T14:00', t, feel, wind, rain, chance, code, uv, day }]; the first one is now
export async function weather({ lat, lon }) {
  const hourly = 'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index,is_day';
  return read(await ask(`${SKY}?latitude=${near(lat)}&longitude=${near(lon)}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day&hourly=${hourly}&forecast_days=2&timezone=auto&wind_speed_unit=ms`, NOSKY));
}
export function read(d) {
  const h = d?.hourly, now = d?.current; if (!Array.isArray(h?.time) || typeof now?.time !== 'string') throw trouble(NOSKY);
  const one = (at, v) => ({ at, t: n(v.temperature_2m, -80, 60), feel: n(v.apparent_temperature, -90, 70), wind: n(v.wind_speed_10m, 0, 90) ?? 0, rain: n(v.precipitation, 0, 300) ?? 0, chance: n(v.precipitation_probability, 0, 100) ?? 0, code: n(v.weather_code, 0, 99) ?? 3, uv: n(v.uv_index, 0, 20) ?? 0, day: v.is_day !== 0 });
  const all = h.time.map((at, i) => one(String(at), Object.fromEntries(Object.entries(h).filter(([, list]) => Array.isArray(list)).map(([k, list]) => [k, list[i]])))).filter(x => x.t !== undefined && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x.at)), from = Math.max(0, all.findLastIndex(x => x.at <= now.time)), next = all.slice(from, from + 25); if (!next.length) throw trouble(NOSKY);
  const first = one(now.time, now); if (first.t !== undefined) next[0] = { ...next[0], ...first, chance: next[0].chance, uv: next[0].uv }; return next;
}

const place = f => { const p = f?.properties ?? {}, [lon, lat] = f?.geometry?.coordinates ?? [], name = p.name ?? p.city ?? p.district ?? p.county ?? p.state; return typeof name === 'string' && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { name: [name, p.state !== name && p.state, p.country].filter(Boolean).join(', ').slice(0, 80), lat: near(lat), lon: near(lon) } : null; };
export async function search(text) { const d = await ask(`${PLACES}/api/?lang=en&limit=8&layer=city&q=${encodeURIComponent(text.slice(0, 80))}`, NOPLACE), seen = new Set(); return (d?.features ?? []).map(place).filter(p => p && !seen.has(p.name) && seen.add(p.name)); }
// Called only after a press: asks the browser, then looks up the name of the town
export async function here() {
  const at = await new Promise((yes, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => yes({ lat: near(p.coords.latitude), lon: near(p.coords.longitude) }), () => no(trouble(w('The browser did not give a position. Please search for your town instead.'))), { timeout: 15000, maximumAge: 6e5 }) : no(trouble(w('This browser knows no position. Please search for your town instead.'))));
  try { const d = await ask(`${PLACES}/reverse?lang=en&lat=${at.lat}&lon=${at.lon}`, NOPLACE), p = d?.features?.[0]?.properties, name = p && [p.city ?? p.district ?? p.name, p.country].filter(Boolean).join(', '); return { ...at, name: name ? name.slice(0, 80) : null }; } catch { return { ...at, name: null }; }
}
