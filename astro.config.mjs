// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { codeTheme, codeTransformer } from './src/lib/code.ts';

// ASSUMPTION-1 (F-001): rodrigoadones.com is the primary domain; .dev redirects.
export default defineConfig({
  site: 'https://rodrigoadones.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  // ADR 0002: monochrome, class-based highlighting, no inline colours.
  markdown: {
    shikiConfig: { theme: codeTheme, transformers: [codeTransformer()] },
  },
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },
  },
});
