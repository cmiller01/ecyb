// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Used for canonical and social-preview URLs.
  site: 'https://ecyb.org',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
