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

