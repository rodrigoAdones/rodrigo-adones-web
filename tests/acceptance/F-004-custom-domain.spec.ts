import { expect, test } from '@playwright/test';
import { Hosting } from './dsl/hosting';
import { Site } from './dsl/site';

const APEX = 'rodrigoadones.com';
const HOSTNAME = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

test('AC-004-1: the Worker declares rodrigoadones.com as its one custom domain', () => {
  // Given wrangler.jsonc in the repo
  const hosting = new Hosting();
  // When its routes are read
  const routes = hosting.declaredRoutes();
  // Then there is exactly one entry with pattern rodrigoadones.com and custom_domain true
  const matching = routes.filter((r) => r.pattern === APEX && r.customDomain === true);
  expect(matching, 'entries for rodrigoadones.com as a custom domain').toHaveLength(1);
  const [entry] = matching;
  // And that pattern has no scheme, no path, no port and no wildcard
  const pattern = String(entry.pattern);
  expect(pattern, 'no scheme').not.toContain('://');
  expect(pattern, 'no path').not.toContain('/');
  expect(pattern, 'no port').not.toContain(':');
  expect(pattern, 'no wildcard').not.toContain('*');
  // And the entry has no zone_id or zone_name
  expect(entry.hasZoneId, 'zone_id is absent').toBe(false);
  expect(entry.hasZoneName, 'zone_name is absent').toBe(false);
});

test('AC-004-2: no hostname other than rodrigoadones.com is declared as a route', () => {
  // Given wrangler.jsonc in the repo
  const hosting = new Hosting();
  // When its top-level routes and route keys are read
  const routes = hosting.declaredRoutes();
  // Then routes holds exactly one entry, the one of AC-004-1, and there is no singular route key
  expect(routes, 'entries in routes').toHaveLength(1);
  expect(routes[0].pattern).toBe(APEX);
  expect(routes[0].customDomain).toBe(true);
  expect(hosting.declaresSingularRoute(), 'singular route key').toBe(false);
  // And no entry mentions www.rodrigoadones.com, rodrigoadones.dev or any other hostname
  const hostnames = routes.flatMap((r) => r.strings).filter((s) => HOSTNAME.test(s));
  expect(hostnames, 'hostnames mentioned by the entries').toEqual([APEX]);
});

test('AC-004-3: the alternate links of both home pages use the declared custom domain over https', async ({ page }) => {
  // Given the built site and wrangler.jsonc
  const declared = new Hosting().customDomains();
  expect(declared, 'custom domains declared in wrangler.jsonc').toHaveLength(1);
  const site = new Site(page);
  for (const lang of ['es', 'en'] as const) {
    // When the Spanish home page / and the English home page /en/ are opened
    await site.visitHome(lang);
    const links = await site.alternateLinks();
    expect(links.length, `${lang} home: alternate links`).toBeGreaterThan(0);
    for (const { href } of links) {
      const url = new URL(href);
      // Then the host of each alternate link equals the declared pattern, and its scheme is https
      expect(url.host, `${lang} home: host of ${href}`).toBe(declared[0]);
      expect(url.protocol, `${lang} home: scheme of ${href}`).toBe('https:');
    }
  }
});

test('AC-004-4: the existing Worker configuration is unchanged', () => {
  // Given wrangler.jsonc in the repo
  const hosting = new Hosting();
  // When it is read
  const worker = hosting.workerConfiguration();
  // Then name is rodrigoadones-web, assets.directory is ./dist, assets.not_found_handling is 404-page
  expect(worker.name).toBe('rodrigoadones-web');
  expect(worker.assetsDirectory).toBe('./dist');
  expect(worker.notFoundHandling).toBe('404-page');
  // And there is no main key
  expect(worker.hasMainScript, 'main key').toBe(false);
});
