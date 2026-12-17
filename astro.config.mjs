// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { satteri } from '@astrojs/markdown-satteri';
import { codeShikiConfig, unlabelledFencePlugin } from './src/lib/code.ts';
import { buildDirs, parseSiteBuild } from './src/lib/site-build.ts';

// ADR 0005: SITE_BUILD picks the output and cache directories; production keeps Astro's defaults (dist/).
const dirs = buildDirs(parseSiteBuild(process.env.SITE_BUILD));

// ASSUMPTION-1 (F-001): rodrigoadones.com is the primary domain; .dev redirects.
export default defineConfig({
  site: 'https://rodrigoadones.com',
  output: 'static',
  trailingSlash: 'always',
  ...dirs,
  integrations: [react()],
  // ADR 0002: monochrome, class-based highlighting, no inline colours.
  markdown: {
    // Astro's default processor, with one Markdown plugin (the options go to the processor, not to `markdown`).
    processor: satteri({ mdastPlugins: [unlabelledFencePlugin] }),
    shikiConfig: codeShikiConfig,
  },
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: false },
  },
});
