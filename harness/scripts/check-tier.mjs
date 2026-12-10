// CI gate: a PR's diff must be consistent with its declared tier.
// Usage: node harness/scripts/check-tier.mjs <base-ref>
// Tier = that of the feature doc named by the branch (fNNN/...) or touched in the PR; no feature doc = T0.
import { execFileSync } from 'node:child_process';
import { PROTECTED, T2_TRIGGERS, loadFeatures, matchesAny } from './lib.mjs';

const base = process.argv[2] ?? 'origin/main';
const branch =
  process.env.GITHUB_HEAD_REF ?? execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD']).toString().trim();
const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`])
  .toString()
  .split('\n')
  .filter(Boolean);

const features = loadFeatures();
const fromBranch = branch.match(/^f(\d{3})\//i)?.[1];
const feature =
  features.find((f) => fromBranch && f.data?.id === `F-${fromBranch}`) ?? features.find((f) => changed.includes(f.rel));
const tier = feature?.data?.tier ?? 'T0';

const triggered = changed.filter((p) => matchesAny(p, T2_TRIGGERS));
const protectedTouched = changed.filter((p) => matchesAny(p, PROTECTED));

console.log(`Branch: ${branch} · Feature: ${feature?.data?.id ?? 'none'} · Tier: ${tier}`);
if (protectedTouched.length) {
  console.log(
    `Notice: the PR touches protected files (requires your approval via CODEOWNERS):\n- ${protectedTouched.join('\n- ')}`,
  );
}
if (triggered.length && tier !== 'T2') {
  console.error(
    `The PR touches T2 triggers but its tier is ${tier}:\n- ${triggered.join('\n- ')}\n` +
      'Escalate the feature to T2 (with an approved plan) or remove those changes.',
  );
  process.exit(1);
}
console.log('Tier is consistent with the diff');
