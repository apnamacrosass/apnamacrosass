// The timetable as a calendar file (.ics, RFC 5545): weekly rules, days that are left out, and alarms. Times are "floating", so 07:00
// stays 07:00 on every phone. toCalendar(blocks, today) returns the text.
import { begins, clock, length, mins, plus, weekday } from './plan.js';
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], stamp = (k, m) => `${k.replace(/-/g, '')}T${clock(m).replace(':', '')}00`;
const safe = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
const fold = line => { const out = []; let part = '', size = 0; for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > 74) { out.push(part); part = ' '; size = 1; } part += c; size += n; } return [...out, part].join('\r\n'); };
export function toCalendar(blocks, today, made = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ApNamaCroSasS//Life planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const b of blocks) {
    let k = b.date ?? b.start ?? today; for (let i = 0; !b.date && i < 60 && !begins({ ...b, skip: undefined }, k); i++) k = plus(k, 1);
    const a = mins(b.from), end = a + length(b);
    lines.push('BEGIN:VEVENT', `UID:${b.id.replace(':', '-')}@apnamacrosass`, `DTSTAMP:${made.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${stamp(k, a)}`, `DTEND:${stamp(plus(k, Math.floor(end / 1440)), end)}`);
    if (!b.date) { const days = b.days?.length ? b.days : [0, 1, 2, 3, 4, 5, 6]; lines.push(`RRULE:FREQ=WEEKLY${b.every > 1 ? `;INTERVAL=${b.every}` : ''}${b.end ? `;UNTIL=${b.end.replace(/-/g, '')}T235959` : ''};BYDAY=${[...days].sort().map(d => DAYS[d]).join(',')}`); if (b.skip?.length) lines.push(`EXDATE:${b.skip.map(d => stamp(d, a)).join(',')}`); }
    lines.push(`SUMMARY:${safe(b.name)}`); if (b.place) lines.push(`LOCATION:${safe(b.place)}`); if (b.note) lines.push(`DESCRIPTION:${safe(b.note)}`);
    if (b.ring !== undefined) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(b.name)}`, `TRIGGER:-PT${b.ring}M`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  return `${[...lines, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
export { weekday };
