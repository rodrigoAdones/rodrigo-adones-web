// AC -> test traceability and generation of the behavior index.
//   node trace.mjs                 checks AC coverage and that the index is up to date
//   node trace.mjs --write-index   regenerates behavior-index.md
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SECTIONS, acceptanceTests, loadFeatures, section } from './lib.mjs';

const tests = acceptanceTests();
const tested = new Set(tests.map((t) => t.id));
const errors = [];

const declared = new Set();
for (const f of loadFeatures()) {
  const ids = [...section(f.body, SECTIONS.criteria).matchAll(/^(AC-\d{3}-\d+)/gm)].map((m) => m[1]);
  ids.forEach((id) => declared.add(id));
  if (['draft', 'approved'].includes(f.data?.status)) continue; // tests not required yet
  for (const id of ids) if (!tested.has(id)) errors.push(`${id} (${f.rel}) has no acceptance test`);
}
for (const t of tests) {
  if (!declared.has(t.id)) errors.push(`${t.id} in ${t.file} is not declared in any feature doc`);
}

const index = [
  '# Behavior index',
  '',
  'Generated from the acceptance tests with `pnpm behavior:index`. Do not edit by hand.',
  '',
  '| AC | Behavior | Test |',
  '| --- | --- | --- |',
  ...tests
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map((t) => `| ${t.id} | ${t.title} | \`${t.file}\` |`),
  '',
].join('\n');

const indexPath = join(ROOT, 'behavior-index.md');
if (process.argv.includes('--write-index')) {
  writeFileSync(indexPath, index);
  console.log(`behavior-index.md updated (${tests.length} criteria)`);
} else if (!existsSync(indexPath) || readFileSync(indexPath, 'utf8') !== index) {
  errors.push('behavior-index.md is out of date: run `pnpm behavior:index`');
}

if (errors.length) {
  console.error('Traceability:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`Traceability OK: ${tested.size} criteria with tests`);
