// Driver: renders the build that holds no published post (the output of `pnpm build`, in node_modules/.site-empty/dist)
// in a browser without a server. A reserved origin is routed to the files of that directory, so the same pages,
// styles, fonts and scripts a visitor would get are measured. No network.
// red-first builds a base worktree and exposes it as RED_FIRST_BASE_DIR; read its build, not the cwd's.
import type { BrowserContext } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

export const EMPTY_SITE_ORIGIN = 'http://empty-site.test';

const ROOT = resolve(process.env.RED_FIRST_BASE_DIR ?? process.cwd(), 'node_modules/.site-empty/dist');

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

export function emptyBuildExists(): boolean {
  return existsSync(ROOT) && statSync(ROOT).isDirectory();
}

function fileFor(pathname: string): string | null {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  const full = resolve(ROOT, relative.endsWith('/') || relative === '' ? `${relative}index.html` : relative);
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null;
  return existsSync(full) && statSync(full).isFile() ? full : null;
}

// Answers every request to the reserved origin from the files; a missing file gets 404.html with status 404.
export async function serveEmptyBuild(context: BrowserContext): Promise<void> {
  await context.route(`${EMPTY_SITE_ORIGIN}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = fileFor(pathname);
    if (file) {
      await route.fulfill({
        status: 200,
        contentType: CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
        body: readFileSync(file),
      });
      return;
    }
    const notFound = fileFor('/404.html');
    await route.fulfill({
      status: 404,
      contentType: CONTENT_TYPES['.html'],
      body: notFound ? readFileSync(notFound) : 'Not found',
    });
  });
}

// A file of the empty build as text; null when the build or the file is absent.
export function readEmptyBuildFile(path: string): string | null {
  const full = resolve(ROOT, path);
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null;
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : null;
}
