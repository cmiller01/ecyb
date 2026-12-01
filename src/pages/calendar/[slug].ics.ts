import type { APIRoute, GetStaticPaths } from 'astro';
import { keyDates, hasDate, eventSlug, ics, icsResponse, type KeyDate } from '../../lib/calendar';

export const getStaticPaths = (() =>
  keyDates.filter(hasDate).map((d) => ({ params: { slug: eventSlug(d) }, props: { event: d } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => {
  const event = props.event as KeyDate;
  return icsResponse(ics([event], `ECYB: ${event.title}`));
};
