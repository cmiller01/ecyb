// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Used for canonical and social-preview URLs.
  site: 'https://ecyb.org',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Keep quotes straight so news posts match the rest of the site.
  markdown: { smartypants: false },
});
