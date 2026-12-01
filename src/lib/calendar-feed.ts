// Reads a public Google Calendar and turns it into upcoming league events.
// Shared by the Astro build (src/lib/events.ts) and the Worker that serves
// live events at /api/events (worker/index.ts), so keep it free of Node-only
// and Astro-only imports.
import ICAL from 'ical.js';
import type { LeagueEvent } from './event-render';

export type { LeagueEvent };

const TZ = 'America/Los_Angeles';
const WINDOW_DAYS = 400;

export const icsUrl = (id: string) =>
  `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`;

export const calendarLinks = (id: string) => ({
  google: `https://calendar.google.com/calendar/u/0?cid=${btoa(id)}`,
  ical: icsUrl(id).replace(/^https:/, 'webcal:'),
  web: `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(id)}&ctz=${encodeURIComponent(TZ)}`,
});

// --- formatting -------------------------------------------------------------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
type Ymd = { y: number; m: number; d: number }; // m is 1-12

const ymdInTz = (date: Date): Ymd => {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
  const get = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { y: get('year'), m: get('month'), d: get('day') };
};

const sameDay = (a: Ymd, b: Ymd) => a.y === b.y && a.m === b.m && a.d === b.d;

function dayRange(a: Ymd, b: Ymd) {
  if (sameDay(a, b)) return `${MONTHS[a.m - 1]} ${a.d}`;
  if (a.y === b.y && a.m === b.m) return `${MONTHS[a.m - 1]} ${a.d}–${b.d}`;
  return `${MONTHS[a.m - 1]} ${a.d}–${MONTHS[b.m - 1]} ${b.d}`;
}

const clock = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
    .format(date)
    .replace(':00', '')
    .replace(' AM', 'am')
    .replace(' PM', 'pm');

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const weekday = (a: Ymd) => WEEKDAYS[new Date(Date.UTC(a.y, a.m - 1, a.d)).getUTCDay()];
const iso = (a: Ymd) => `${a.y}-${String(a.m).padStart(2, '0')}-${String(a.d).padStart(2, '0')}`;
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

// Google descriptions can hold HTML. Turn it into plain text, keeping line
// breaks, list bullets and link addresses.
function plainText(s = '') {
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, label: string) => {
      const text = label.replace(/<[^>]+>/g, '').trim();
      const bare = (u: string) => u.replace(/^(https?:\/\/|mailto:)/, '').replace(/\/$/, '');
      if (!text || bare(text) === bare(href)) return href.replace(/^mailto:/, '');
      return `${text} (${href.replace(/^mailto:/, '')})`;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(p|div|ul|ol|h\d)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .split('\n')
    .map((l) => l.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 2000);
}

// "Early June" → "Early", "Late Jan" → "Late", "Spring" → "Spring".
const MONTH_WORD = /\b(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)\b\.?/gi;
const approxDay = (label: string) => label.replace(MONTH_WORD, '').replace(/\s+/g, ' ').trim() || label;

const firstLine = (text: string) => text.split('\n').find(Boolean)?.replace(/^• /, '') ?? '';

const firstPart = (loc = '') => loc.split(',')[0].trim();

// --- parsing ----------------------------------------------------------------

interface Occurrence { start: Date; end: Date; allDay: boolean; startYmd: Ymd; lastYmd: Ymd; title: string; description: string; location: string }

function occurrences(ics: string, now: Date): Occurrence[] {
  const comp = new ICAL.Component(ICAL.parse(ics));
  for (const tz of comp.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(tz);

  const until = new Date(now.getTime() + WINDOW_DAYS * 86400e3);
  const out: Occurrence[] = [];
  const vevents = comp.getAllSubcomponents('vevent');
  const exceptions = vevents.filter((v) => v.hasProperty('recurrence-id'));

  for (const v of vevents) {
    if (v.hasProperty('recurrence-id')) continue; // handled via its master event
    const ev = new ICAL.Event(v);
    for (const ex of exceptions) if (ex.getFirstPropertyValue('uid') === ev.uid) ev.relateException(ex);
    if ((v.getFirstPropertyValue('status') as string | null)?.toUpperCase() === 'CANCELLED') continue;

    const push = (startT: ICAL.Time, endT: ICAL.Time, item: ICAL.Event) => {
      const allDay = startT.isDate;
      const start = startT.toJSDate();
      const end = endT.toJSDate();
      let startYmd: Ymd, lastYmd: Ymd;
      if (allDay) {
        startYmd = { y: startT.year, m: startT.month, d: startT.day };
        const last = endT.clone();
        last.adjust(-1, 0, 0, 0); // DTEND is exclusive for all-day events
        lastYmd = { y: last.year, m: last.month, d: last.day };
        if (last.compare(startT) < 0) lastYmd = startYmd;
      } else {
        startYmd = ymdInTz(start);
        lastYmd = ymdInTz(new Date(end.getTime() - 1));
      }
      out.push({ start, end, allDay, startYmd, lastYmd, title: item.summary ?? '', description: item.description ?? '', location: item.location ?? '' });
    };

    if (ev.isRecurring()) {
      const it = ev.iterator();
      let next: ICAL.Time | null;
      let guard = 0;
      while ((next = it.next()) && guard++ < 500) {
        const o = ev.getOccurrenceDetails(next);
        if (o.startDate.toJSDate() > until) break;
        if ((o.item.component.getFirstPropertyValue('status') as string | null)?.toUpperCase() === 'CANCELLED') continue;
        push(o.startDate, o.endDate, o.item);
      }
    } else {
      push(ev.startDate, ev.endDate ?? ev.startDate, ev);
    }
  }
  return out;
}

function toLeagueEvent(o: Occurrence): LeagueEvent {
  const multiDay = !sameDay(o.startYmd, o.lastYmd);
  const time = o.allDay ? undefined : multiDay ? `Starts ${clock(o.start)}` : `${clock(o.start)}–${clock(o.end)}`;
  const location = o.location.trim().replace(/,\s*USA$/, '') || undefined;
  // A first description line like "When: Early June" replaces the shown date,
  // for events whose exact day isn't set yet. The event's calendar day still
  // decides where it sorts.
  let text = plainText(o.description);
  const approx = /^when\s*:\s*(.+)$/im.exec(text.split('\n').find(Boolean) ?? '')?.[1].trim().slice(0, 40);
  if (approx) text = text.replace(/^\s*when\s*:.*(\n|$)/i, '').trim();
  const description = text || undefined;

  const bits = [time, location && firstPart(location), description && firstLine(description)].filter(Boolean);
  const a = o.startYmd, b = o.lastYmd;
  return {
    id: `${slug(o.title) || 'event'}-${iso(a)}`,
    when: approx ?? dayRange(a, b),
    title: o.title.trim() || 'League event',
    detail: bits.join(' · ') || undefined,
    month: `${MONTH_NAMES[a.m - 1]} ${a.y}`,
    mon: MONTHS[a.m - 1],
    approx: approx ? true : undefined,
    day: approx ? approxDay(approx) : !multiDay ? `${a.d}` : a.m === b.m ? `${a.d}–${b.d}` : `${a.d}–${MONTHS[b.m - 1]} ${b.d}`,
    weekday: approx ? 'TBA' : multiDay ? `${weekday(a)}–${weekday(b)}` : weekday(a),
    time: approx ? undefined : time,
    location,
    mapUrl: location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}` : undefined,
    description,
  };
}

export function upcoming(ics: string, now = new Date(), max = 40): LeagueEvent[] {
  return occurrences(ics, now)
    .filter((o) => o.end > now)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, max)
    .map(toLeagueEvent)
    .map((e, i, all) => (all.findIndex((x) => x.id === e.id) < i ? { ...e, id: `${e.id}-${i}` } : e));
}

export async function fetchEvents(id: string, init?: RequestInit, max?: number): Promise<LeagueEvent[]> {
  const res = await fetch(icsUrl(id), { signal: AbortSignal.timeout(10000), ...init });
  if (!res.ok) throw new Error(`Google Calendar answered HTTP ${res.status}`);
  return upcoming(await res.text(), new Date(), max);
}
