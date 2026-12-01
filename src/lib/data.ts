// Loads the YAML files in src/data that editors change through Pages CMS.
// Files are read at build time; a typo in a file fails the build with the file name.
import { load as parseYaml, CORE_SCHEMA } from 'js-yaml';

const files = import.meta.glob('../data/*.yml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function load<T = any>(name: string): T {
  const key = `../data/${name}.yml`;
  const raw = files[key];
  if (raw === undefined) throw new Error(`Missing data file src/data/${name}.yml`);
  try {
    // CORE_SCHEMA keeps dates as plain strings so we control their timezone.
    return parseYaml(raw, { schema: CORE_SCHEMA }) as T;
  } catch (e: any) {
    throw new Error(`Could not read src/data/${name}.yml: ${e.message}`);
  }
}

export const site = load('site');
export const fieldStatus = load('field-status');
export const fields = load('fields');
export const divisions = load('divisions').divisions as any[];
export const board = load('board');
export const sponsors = load('sponsors');
export const documents = load('documents');
export const faq = load('faq');
export const volunteer = load('volunteer');

export const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const isExternal = (url = '') => /^https?:\/\//.test(url);

/** Parse a date/time string. Strings without a timezone are treated as Pacific time. */
export function parsePacific(value: string | Date): Date {
  if (value instanceof Date) return value;
  const s = String(value).trim().replace(' ', 'T');
  if (/[zZ]$|[+-]\d\d:?\d\d$/.test(s)) return new Date(s);
  const [d, t = '00:00'] = s.split('T');
  const [y, mo, da] = d.split('-').map(Number);
  const [h, mi, se = 0] = t.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, da, h, mi, se);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(guess));
  const get = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  const asLA = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return new Date(guess - (asLA - guess));
}
