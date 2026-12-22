// Live and real data for a place. Every call goes straight from the visitor's browser to a public service that needs no key.
import { away } from './roads.js';
// One quiet second try, because public services are sometimes busy for a moment.
const get = async u => { try { return await once(u); } catch (e) { if (+e.message === 429 || +e.message === 404) throw e; await new Promise(r => setTimeout(r, 1500)); return once(u); } };
const once = async (u, ms = 12000) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms), referrerPolicy: 'strict-origin-when-cross-origin' }); if (!r.ok) throw Error(r.status); return r.json(); };
const text = h => new DOMParser().parseFromString(h ?? '', 'text/html').body.textContent.trim().replace(/\s+/g, ' ');
const place = f => { const p = f.properties, [lng, lat] = f.geometry.coordinates; return { n: p.name ?? p.street ?? p.city ?? p.country, sub: [...new Set([p.city, p.state, p.country])].filter(x => x && x !== p.name).join(', '), cc: p.countrycode, city: p.type === 'city' ? p.name : p.city ?? p.county ?? p.name, area: p.district ?? p.locality ?? p.city ?? p.county, lng, lat, box: p.extent }; };
export const find = async (q, city) => (await get(`https://photon.komoot.io/api/?lang=en&limit=8&q=${encodeURIComponent(q)}${city ? '&layer=city' : ''}`)).features.map(place).filter(p => p.n);
export const where = async ([lng, lat]) => { const f = (await get(`https://photon.komoot.io/reverse?lang=en&lat=${lat.toFixed(5)}&lon=${lng.toFixed(5)}`)).features[0]; return f && place(f); };

const SKY = [[0, '☀️', 'Clear sky'], [2, '🌤️', 'Partly cloudy'], [3, '☁️', 'Cloudy'], [48, '🌫️', 'Fog'], [57, '🌦️', 'Drizzle'], [67, '🌧️', 'Rain'], [77, '🌨️', 'Snow'], [82, '🌧️', 'Rain showers'], [86, '🌨️', 'Snow showers'], [99, '⛈️', 'Thunderstorm']];
const AIR = [[50, 'Good'], [100, 'Moderate'], [150, 'Unhealthy for sensitive people'], [200, 'Unhealthy'], [300, 'Very unhealthy'], [1e9, 'Hazardous']];
export async function weather([lng, lat]) {
  const at = `latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&timezone=auto`;
  // Two separate services: if the weather one is busy, the air one still gives the local time zone.
  const [W, A] = await Promise.allSettled([get(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=sunrise,sunset&forecast_days=1`), get(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=us_aqi,pm2_5`)]), w = W.value, a = A.value; if (!w && !a) throw Error('no weather');
  const q = a?.current?.us_aqi ?? null, o = { off: (w ?? a).utc_offset_seconds, zone: (w ?? a).timezone, day: sunUp(lat, lng), aqi: q, air: q == null ? '' : AIR.find(x => q <= x[0])[1], ok: !!w }; if (!w) return o;
  const c = w.current, s = SKY.find(x => c.weather_code <= x[0]) ?? SKY[2]; return { ...o, t: c.temperature_2m, feel: c.apparent_temperature, hum: c.relative_humidity_2m, wind: c.wind_speed_10m, day: !!c.is_day, icon: !c.is_day && c.weather_code < 3 ? '🌙' : s[1], sky: s[2], rise: w.daily.sunrise[0].slice(11), set: w.daily.sunset[0].slice(11), at: c.time.slice(11) };
}
// Is the Sun above the horizon here now? Worked out from the date and the position.
export function sunUp(lat, lng, d = new Date()) { const R = Math.PI / 180, n = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * R, h = ((d.getUTCHours() + d.getUTCMinutes() / 60) * 15 + lng - 180) * R; return Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(h) > -0.0145; }
const wiki = (host, o) => `https://${host}/w/api.php?` + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...o });
export async function places(ll, radius = 4000) {
  const d = await get(wiki('en.wikipedia.org', { generator: 'geosearch', ggscoord: `${ll[1].toFixed(5)}|${ll[0].toFixed(5)}`, ggsradius: radius, ggslimit: 40, prop: 'coordinates|pageimages|extracts|description', colimit: 'max', piprop: 'thumbnail', pithumbsize: 640, pilimit: 'max', exintro: 1, explaintext: 1, exsentences: 2, exlimit: 'max' }));
  return (d.query?.pages ?? []).filter(p => p.coordinates?.[0]).map(p => ({ id: p.pageid, n: p.title, lng: p.coordinates[0].lon, lat: p.coordinates[0].lat, img: p.thumbnail?.source, about: p.extract ?? '', what: p.description ?? '', url: `https://en.wikipedia.org/?curid=${p.pageid}` }));
}
export async function photos(ll, radius = 400) {
  const d = await get(wiki('commons.wikimedia.org', { generator: 'geosearch', ggsnamespace: 6, ggscoord: `${ll[1].toFixed(5)}|${ll[0].toFixed(5)}`, ggsradius: radius, ggslimit: 40, prop: 'coordinates|imageinfo', colimit: 'max', iiprop: 'url|mime|extmetadata', iiurlwidth: 800, iiextmetadatafilter: 'Artist|LicenseShortName|DateTimeOriginal' }));
  return (d.query?.pages ?? []).filter(p => p.coordinates?.[0] && p.imageinfo?.[0]?.mime === 'image/jpeg').map(p => { const i = p.imageinfo[0], m = i.extmetadata ?? {}, at = [p.coordinates[0].lon, p.coordinates[0].lat]; return { id: p.pageid, at, d: away(ll, at), src: i.thumburl, url: i.descriptionurl, n: p.title.replace(/^File:|\.jpe?g$/gi, '').replace(/_/g, ' '), by: text(m.Artist?.value).slice(0, 60) || 'see source', lic: text(m.LicenseShortName?.value), year: (text(m.DateTimeOriginal?.value).match(/\b(18|19|20)\d\d\b/) ?? [''])[0] }; }).sort((a, b) => a.d - b.d);
}
