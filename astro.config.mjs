// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// ASSUMPTION-1 (F-001): rodrigoadones.com is the primary domain; .dev redirects.
export default defineConfig({
  site: 'https://rodrigoadones.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },
  },
});
