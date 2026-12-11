// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { satteri } from '@astrojs/markdown-satteri';
import { NO_LANGUAGE, codeTheme, codeTransformer, unlabelledFencePlugin } from './src/lib/code.ts';

// ASSUMPTION-1 (F-001): rodrigoadones.com is the primary domain; .dev redirects.
export default defineConfig({
  site: 'https://rodrigoadones.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [react()],
  // ADR 0002: monochrome, class-based highlighting, no inline colours.
  markdown: {
    // Astro's default processor, with one Markdown plugin (the options go to the processor, not to `markdown`).
    processor: satteri({ mdastPlugins: [unlabelledFencePlugin] }),
    shikiConfig: {
      theme: codeTheme,
      transformers: [codeTransformer()],
      langAlias: { [NO_LANGUAGE]: 'plaintext' },
    },
  },
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },
  },
});
