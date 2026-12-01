// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Update when the domain is cut over.
  site: 'https://ecyb.pages.dev',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
