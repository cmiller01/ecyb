import type { APIRoute } from 'astro';
import { calendarId } from '../lib/events';

// Tells the Worker (worker/index.ts) which calendar to read, so the ID stays
// editable in Pages CMS under Site settings → Calendar.
export const GET: APIRoute = () => Response.json({ google_id: calendarId });
