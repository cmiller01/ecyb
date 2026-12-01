import type { APIRoute } from 'astro';
import { keyDates, ics, icsResponse } from '../lib/calendar';

// Every key date that has an exact date, as one calendar file.
export const GET: APIRoute = () => icsResponse(ics(keyDates));
