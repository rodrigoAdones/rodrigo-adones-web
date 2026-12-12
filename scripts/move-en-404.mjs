// Moves dist/en/404/index.html to dist/en/404.html so the hosting's
// `404-page` handling finds the English not-found page. Fails loudly otherwise.
import { existsSync, readdirSync, renameSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const dir = join(dist, 'en', '404');
const from = join(dir, 'index.html');
const to = join(dist, 'en', '404.html');

function fail(message) {
  console.error(`move-en-404: ${message}`);
  process.exit(1);
}

if (!existsSync(from)) fail(`expected ${from} was not found after the build`);
const extra = readdirSync(dir).filter((name) => name !== 'index.html');
if (extra.length > 0) fail(`${dir} holds unexpected entries: ${extra.join(', ')}`);

renameSync(from, to);
rmdirSync(dir);
