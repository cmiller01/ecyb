// Browser side: fetch the live event list once per page view.
import type { LeagueEvent } from './event-render';

let pending: Promise<LeagueEvent[] | null> | undefined;

export const liveEvents = () =>
  (pending ??= fetch('/api/events', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => (body && Array.isArray(body.events) ? (body.events as LeagueEvent[]) : null))
    .catch(() => null));
