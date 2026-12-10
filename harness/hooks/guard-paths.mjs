// PreToolUse hook: blocks edits the current role or tier does not allow.
// Wired into Claude Code in .claude/settings.json. Exit code 2 = block and explain to the agent.
// A person can bypass it with HARNESS_HUMAN=1 (for example, when editing the harness by hand).
import { relative, isAbsolute } from 'node:path';
import { PROTECTED, ROOT, T2_TRIGGERS, activeFeature, matchesAny } from '../scripts/lib.mjs';

const input = JSON.parse(
  await new Promise((r) => {
    let d = '';
    process.stdin.on('data', (c) => (d += c)).on('end', () => r(d || '{}'));
  }),
);
if (process.env.HARNESS_HUMAN === '1') process.exit(0);

const block = (msg) => {
  console.error(`[harness] ${msg}`);
  process.exit(2);
};

const feature = activeFeature();
const tier = feature?.data?.tier ?? 'T0';
const phase = feature?.data?.phase;

function checkPath(raw) {
  const path = isAbsolute(raw) ? relative(ROOT, raw) : raw;
  if (path.startsWith('..')) return;
  if (matchesAny(path, PROTECTED)) {
    block(
      `${path} is part of the harness and only a person may change it. If you think it should change, record it in the feature doc log.`,
    );
  }
  if (matchesAny(path, T2_TRIGGERS) && tier !== 'T2') {
    block(
      `${path} is a T2 trigger and the current work is ${tier}. Stop and escalate: record the reason in the feature doc and leave the task blocked.`,
    );
  }
  if (path.startsWith('tests/acceptance/') && phase !== 'tests') {
    block(
      `Acceptance tests are only written in the "tests" phase (current phase: ${phase ?? 'no active feature'}). The implementer does not change them.`,
    );
  }
}

const tool = input.tool_name;
const ti = input.tool_input ?? {};
if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
  checkPath(ti.file_path ?? ti.notebook_path ?? '');
} else if (tool === 'Bash') {
  // Heuristic against writes through the shell; CI remains the final check.
  const cmd = String(ti.command ?? '');
  const writes = /(>|\btee\b|\bsed\s+-i|\bmv\b|\bcp\b|\brm\b|\btouch\b)/.test(cmd);
  if (writes) {
    for (const p of [...PROTECTED, ...T2_TRIGGERS, 'tests/acceptance/']) {
      if (cmd.includes(p)) checkPath(p.endsWith('/') ? `${p}x` : p);
    }
  }
}
process.exit(0);
