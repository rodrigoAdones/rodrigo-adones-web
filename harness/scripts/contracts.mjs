// Checks that the built site honors the public routes contract.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';

const contract = JSON.parse(readFileSync(join(ROOT, 'contracts/routes.json'), 'utf8'));
const dist = join(ROOT, 'dist');
if (!existsSync(dist)) {
  console.error('dist/ does not exist: run `pnpm build` before `pnpm contracts`');
  process.exit(1);
}

const errors = [];
const file = (route) => join(dist, route, 'index.html');
for (const route of contract.routes) if (!existsSync(file(route))) errors.push(`missing public route ${route}`);

// Every built post must live under its language's pattern.
for (const [lang, pattern] of Object.entries(contract.posts)) {
  const base = pattern.replace('{slug}/', '');
  const dir = join(dist, base);
  if (!existsSync(dir)) {
    errors.push(`missing posts directory ${base} (${lang})`);
    continue;
  }
  for (const slug of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    if (!existsSync(file(pattern.replace('{slug}', slug.name)))) errors.push(`post without index.html: ${slug.name}`);
  }
}
// Every feed is a file at its contracted path (F-011, ADR 0006).
for (const [lang, path] of Object.entries(contract.feeds ?? {})) {
  if (!existsSync(join(dist, path))) errors.push(`missing feed ${path} (${lang})`);
}
if (!existsSync(join(dist, '404.html'))) errors.push('missing 404.html');

if (errors.length) {
  console.error('Contracts:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('Contracts OK');
