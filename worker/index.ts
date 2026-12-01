// The site is static except for one route: /api/events returns the league's
// upcoming events, read live from its public Google Calendar. Everything else
// is served straight from the built site in dist/ without running this code.
import { fetchEvents } from '../src/lib/calendar-feed';

interface Env {
  ASSETS: { fetch(input: Request | string): Promise<Response> };
}
interface Ctx {
  waitUntil(p: Promise<unknown>): void;
}

const FRESH_SECONDS = 300; // how long a parsed calendar is reused

const json = (body: unknown, status = 200, maxAge = FRESH_SECONDS) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${maxAge}`,
    },
  });

async function events(request: Request, env: Env, ctx: Ctx) {
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const key = new Request(new URL('/api/events', request.url).toString());
  const hit = await cache?.match(key);
  if (hit) return hit;

  const config = await env.ASSETS.fetch(new URL('/calendar-config.json', request.url).toString());
  const id = config.ok ? ((await config.json()) as { google_id?: string }).google_id : '';
  if (!id) return json({ error: 'No calendar is set up.' }, 404, 60);

  try {
    const list = await fetchEvents(id, { cf: { cacheTtl: FRESH_SECONDS } } as RequestInit);
    const res = json({ events: list, updated: new Date().toISOString() });
    if (cache) ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e: any) {
    return json({ error: `Could not read the calendar: ${e.message}` }, 502, 30);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/events') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Method not allowed' }, 405, 0);
      return events(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
