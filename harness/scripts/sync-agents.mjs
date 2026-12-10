// Syncs the `model:` field of the Claude Code agents with harness/models.yaml.
// Afterwards run harness/scripts/install-adapters.sh to copy them into .claude/.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { ROOT } from './lib.mjs';

const cfg = parse(readFileSync(join(ROOT, 'harness/models.yaml'), 'utf8'));
const dir = join(ROOT, 'harness/adapters/claude-code/agents');
for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
  const role = file.replace(/\.md$/, '');
  const tier = cfg.tiers[cfg.roles[role]?.tier];
  if (!tier) continue;
  // Roles run by another provider only orchestrate the external script inside Claude Code.
  const model = tier.provider === 'claude-code' ? tier.model : 'haiku';
  const path = join(dir, file);
  const text = readFileSync(path, 'utf8').replace(/^model: .*$/m, `model: ${model}`);
  writeFileSync(path, text);
  console.log(`${role}: ${model}`);
}
