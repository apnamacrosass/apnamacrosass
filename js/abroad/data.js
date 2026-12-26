// What the abroad page knows without a file: names, codes, jobs, planning values. The country files are loaded once.
export const CHECKED = '25 December 2026';
export const PLACES = { japan: ['JPN', 'Japan'], germany: ['DEU', 'Germany'], uk: ['GBR', 'United Kingdom'], canada: ['CAN', 'Canada'], australia: ['AUS', 'Australia'], ireland: ['IRL', 'Ireland'],
  usa: ['USA', 'United States'], italy: ['ITA', 'Italy'], uae: ['ARE', 'United Arab Emirates'], saudi: ['SAU', 'Saudi Arabia'], singapore: ['SGP', 'Singapore'], newzealand: ['NZL', 'New Zealand'] };

// id, name in the lists, name of the work, id of the learning playlist, months of training to plan, words that show the job in a text about demand
export const JOBS = [
  ['nurse', 'Nurse', 'nursing', 'care', 36, /nurs(e|es|ing)\b/i], ['care', 'Care helper for old or ill people', 'care work', 'care', 6, /\bcare\b|carer/i],
  ['electrician', 'Electrician', 'electrical work', 'electrician', 12, /electrici/i], ['plumber', 'Plumber', 'plumbing', 'plumber', 12, /plumb/i], ['welder', 'Welder or factory metal work', 'welding', 'welder', 12, /weld|factor/i],
  ['construction', 'Building worker', 'building work', 'construction', 6, /build|construct/i], ['driver', 'Truck or bus driver', 'driving', 'driver', 6, /truck|driver/i], ['cook', 'Cook', 'cooking', 'cook', 6, /\bcooks?\b|chef|restaurant|food service/i],
  ['hotel', 'Hotel worker', 'hotel work', 'hotel', 6, /hotel|touris/i], ['software', 'Software developer', 'software', 'software', 24, /software|programmer|\bIT\b|ICT/], ['data', 'Data and AI', 'data work', 'data', 24, /\bdata\b|\bAI\b/],
  ['security', 'Cyber security', 'cyber security', 'security', 24, /cyber|\bIT (people|jobs)/], ['cloud', 'Cloud and servers', 'cloud work', 'cloud', 24, /cloud|\bIT (people|jobs)/], ['robotics', 'Robots, machines, mechatronics', 'machines and robots', 'robotics', 24, /robot|mechatron|engineer|technician/i],
  ['chips', 'Chip and electronics production', 'chip production', 'chips', 24, /chip|semicond|electronic/i], ['solar', 'Solar technician', 'solar work', 'solar', 6, /solar|clean energy/i], ['wind', 'Wind turbine technician', 'wind power work', 'wind', 12, /\bwind\b|clean energy/i],
  ['ev', 'Car and EV mechanic', 'car repair', 'ev', 12, /\bEV\b|mechanic|car repair/i], ['farming', 'Farm worker', 'farm work', 'farming', 3, /farm|agricult/i], ['warehouse', 'Warehouse worker', 'warehouse work', 'warehouse', 3, /warehouse|logistic/i],
  ['accounts', 'Accounts and office', 'accounting', 'accounts', 24, /account|office worker|clerk|financ/i],
].map(([id, name, work, playlist, train, words]) => ({ id, name, work, playlist, train, words }));
export const job = id => JOBS.find(j => j.id === id) ?? JOBS[0];

export const TONGUES = { en: 'English', de: 'German', ja: 'Japanese', it: 'Italian', fr: 'French', ar: 'Arabic' };
export const LESSONS = { en: ['english.html', 'English lessons'], ja: ['japanese.html', 'Japanese lessons'], de: ['https://www.goethe.de/en/spr/ueb.html', 'Free German practice (Goethe-Institut)'] };
export const LEVELS = ['None yet', 'A1', 'A2', 'B1', 'B2', 'C1'];
// The language you talk at work. No rule, only advice for ways in which the rule names no level.
const AT_WORK = { japan: ['ja', 'A2'], germany: ['de', 'B1'], italy: ['it', 'A2'], uae: ['en', 'A2'], saudi: ['en', 'A2'], singapore: ['en', 'A2'] };
export const atWork = id => AT_WORK[id] ?? ['en', 'B1'];
// Planning values in months: one language level at about an hour a day, then the way from the first letter to the first day of work.
export const MONTHS = { step: [0, 3, 3, 5, 7, 8], test: 2, offer: 3, visa: 3 };
export const langMonths = (from, to) => MONTHS.step.slice(from + 1, to + 1).reduce((a, b) => a + b, 0);

// The skill row of a country for one job, or undefined if no source there names the job.
// Nurses and care helpers share a playlist, so there the words of the row decide.
export const skillOf = (country, id) => country.skills.find(s => s.jobs?.includes(id)) ?? country.skills.find(s => !s.jobs && s.playlist === job(id).playlist && (s.playlist !== 'care' || job(id).words.test(`${s.name} ${s.why}`)));
export const estimate = row => row.kind === 'number' && (row.est ?? /expect|could|would|need|project|forecast|grow|estimat|about|short|missing/i.test(row.text));

// One missing file must not stop the page, so every country loads on its own.
export async function load() {
  const got = await Promise.all(Object.keys(PLACES).map(async id => { try { const r = await fetch(`data/abroad/${id}.json`); return r.ok ? await r.json() : null; } catch { return null; } }));
  return got.filter(Boolean);
}
