// Upcoming events for pages, read from the league's Google Calendar when the
// site builds. Pages show this snapshot first, then refresh it from
// /api/events (worker/index.ts) in the browser, so calendar edits show up
// within minutes without a rebuild.
import { site } from './data';
import { fetchEvents, calendarLinks as links, type LeagueEvent } from './calendar-feed';

export type { LeagueEvent };

export const calendarId: string = (site.calendar?.google_id ?? '').trim();
export const calendarLinks = calendarId ? links(calendarId) : null;

async function load(): Promise<LeagueEvent[]> {
  if (!calendarId) return [];
  try {
    const events = await fetchEvents(calendarId);
    console.log(`[events] ${events.length} upcoming events from Google Calendar`);
    return events;
  } catch (e: any) {
    console.warn(`[events] Could not read the Google Calendar (${e.message}). Pages will load events in the browser instead.`);
    return [];
  }
}

let cached: Promise<LeagueEvent[]> | undefined;
export const getEvents = () => (cached ??= load());
