// Builds .ics files for the key dates in src/data/site.yml.
// A key date gets an "Add to calendar" link only when it has an exact `date`
// (YYYY-MM-DD). Dates like "Late Jan" stay text-only.
import { site } from './data';

export interface KeyDate {
  when: string;
  title: string;
  detail?: string;
  date?: string;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export const keyDates = (site.key_dates ?? []) as KeyDate[];

export const hasDate = (d: KeyDate) => typeof d.date === 'string' && ISO.test(d.date);

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const eventSlug = (d: KeyDate) => `${d.date}-${slugify(d.title)}`;

export const calendarUrl = (d: KeyDate) => `/calendar/${eventSlug(d)}.ics`;

// RFC 5545 text escaping and 75-octet line folding.
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let len = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; len = 0; }
    cur += ch; len += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const compact = (iso: string) => iso.replace(/-/g, '');
function nextDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return t.toISOString().slice(0, 10);
}

function vevent(d: KeyDate, stamp: string) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${eventSlug(d)}@ecyb.org`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(d.date!)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(d.date!))}`,
    `SUMMARY:${esc(`ECYB: ${d.title}`)}`,
  ];
  if (d.detail) lines.push(`DESCRIPTION:${esc(d.detail)}`);
  lines.push('URL:https://ecyb.org/register#dates', 'END:VEVENT');
  return lines;
}

export function ics(events: KeyDate[], name = `${site.short_name} ${site.season_label}`) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//El Cerrito Youth Baseball//ecyb.org//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
    ...events.filter(hasDate).flatMap((d) => vevent(d, stamp)),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export const icsResponse = (body: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
