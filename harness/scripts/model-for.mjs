// Prints "<provider> <model>" for a role, according to harness/models.yaml.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ROOT } from './lib.mjs';

const role = process.argv[2];
const cfg = parse(readFileSync(join(ROOT, 'harness/models.yaml'), 'utf8'));
const tier = cfg.tiers[cfg.roles[role]?.tier];
if (!tier) {
  console.error(`Unknown role or tier: ${role}`);
  process.exit(1);
}
console.log(`${tier.provider} ${tier.model ?? ''}`.trim());
