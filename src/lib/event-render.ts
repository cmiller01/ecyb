// The event shape served by /api/events, and the HTML for showing events.
// Used at build time (Astro) and in the browser after a live refresh, so both
// draw exactly the same markup. No dependencies: this ships to the browser.

export interface LeagueEvent {
  id: string; // anchor on /calendar, e.g. "hitting-clinic-2026-12-12"
  when: string; // "Jan 17", "Jan 23–24"
  title: string;
  detail?: string; // time, place and first line of the description, on one line
  month: string; // "December 2026"
  mon: string; // "Dec"
  day: string; // "12" or "23–24" or "31–Feb 2", or "Early" for an approximate date
  approx?: boolean; // date set by a "When:" line in the description
  weekday: string; // "Sat" or "Sat–Sun"
  time?: string; // "10am–12pm"
  location?: string;
  mapUrl?: string;
  description?: string; // plain text; blank lines separate paragraphs
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Escape text, turning web addresses and email addresses into links.
const URLISH = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]|[\w.+-]+@[\w-]+\.[\w.-]*\w)/g;
export function linkify(text: string) {
  return text
    .split(URLISH)
    .map((part, i) => {
      if (i % 2 === 0) return esc(part);
      const href = part.includes('@') && !part.startsWith('http') ? `mailto:${part}` : part;
      const label = part.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
      return `<a href="${esc(href)}" rel="noopener">${esc(label)}</a>`;
    })
    .join('');
}

const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.split('\n').map(linkify).join('<br>')}</p>`)
    .join('');

/** Short list: "Coming up" on the home page and register page. */
export function renderCompact(events: LeagueEvent[]) {
  return events
    .map(
      (e) =>
        `<li><span class="dates__when">${esc(e.when)}</span><span class="dates__what">` +
        `<a class="dates__title" href="/calendar#${esc(e.id)}">${esc(e.title)}</a>` +
        (e.detail ? `<span>${esc(e.detail)}</span>` : '') +
        `</span></li>`,
    )
    .join('');
}

/** Full list for /calendar, grouped by month. */
export function renderFull(events: LeagueEvent[]) {
  let html = '';
  let month = '';
  for (const e of events) {
    if (e.month !== month) {
      if (month) html += '</ol></section>';
      month = e.month;
      html += `<section class="cal-month"><h2>${esc(month)}</h2><ol class="cal-list">`;
    }
    html +=
      `<li class="cal-ev" id="${esc(e.id)}">` +
      `<div class="cal-ev__date"><span class="cal-ev__mon">${esc(e.mon)}</span><span class="cal-ev__day${e.approx ? ' cal-ev__day--approx' : ''}">${esc(e.day)}</span><span class="cal-ev__wk">${esc(e.weekday)}</span></div>` +
      `<div class="cal-ev__body"><h3>${esc(e.title)}</h3>` +
      (e.approx ? `<p class="cal-ev__approx">${esc(e.when)} · exact date to be announced</p>` : '') +
      (e.time || e.location
        ? `<p class="cal-ev__meta">` +
          (e.time ? `<span>${esc(e.time)}</span>` : '') +
          (e.location
            ? `<span>${esc(e.location)}${e.mapUrl ? ` · <a href="${esc(e.mapUrl)}" rel="noopener">Directions</a>` : ''}</span>`
            : '') +
          `</p>`
        : '') +
      (e.description ? `<div class="cal-ev__desc">${paragraphs(e.description)}</div>` : '') +
      `</div></li>`;
  }
  if (month) html += '</ol></section>';
  return html;
}
