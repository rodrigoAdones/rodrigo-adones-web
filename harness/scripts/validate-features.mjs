// Checks that every feature doc is well formed (CI gate and part of `verify`).
import { AC_RE, PHASES, SECTIONS, STATUSES, TIERS, loadFeatures, section } from './lib.mjs';

const errors = [];
for (const f of loadFeatures()) {
  const err = (msg) => errors.push(`${f.rel}: ${msg}`);
  if (!f.data) {
    err('missing frontmatter');
    continue;
  }
  const { id, tier, status, phase } = f.data;
  if (!id || !f.file.startsWith(id)) err(`id "${id}" does not match the file name`);
  if (!TIERS.includes(tier)) err(`invalid tier "${tier}" (use ${TIERS.join(' | ')})`);
  if (!STATUSES.includes(status)) err(`invalid status "${status}"`);
  if (!PHASES.includes(phase)) err(`invalid phase "${phase}"`);

  const num = id?.slice(2);
  const acs = section(f.body, SECTIONS.criteria);
  const acIds = [...acs.matchAll(/^(AC-\d{3}-\d+)\s*\((REQ-[\d-]+)\)/gm)];
  if (acIds.length === 0) err('no acceptance criteria in the form "AC-NNN-n (REQ-NNN-n)"');
  for (const [, ac] of acIds) if (!ac.startsWith(`AC-${num}-`)) err(`${ac} does not belong to ${id}`);
  const loose = (acs.match(AC_RE) ?? []).filter((a) => !acIds.some(([, x]) => x === a));
  if (loose.length) err(`criteria without a linked REQ: ${loose.join(', ')}`);

  if (!/^> /m.test(section(f.body, SECTIONS.intent))) err('the intent must quote the original request with ">"');

  if (status !== 'draft' && /- \[ \]/.test(section(f.body, SECTIONS.openQuestions))) {
    err('there are unresolved open questions and the status is not draft');
  }
  if (tier === 'T2' && status !== 'draft' && section(f.body, SECTIONS.plan).trim().length < 20) {
    err('an approved T2 feature needs a "## Plan" section');
  }
}

if (errors.length) {
  console.error('Invalid feature docs:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('Feature docs OK');
