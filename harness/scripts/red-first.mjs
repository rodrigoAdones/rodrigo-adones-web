// "Red first" gate: acceptance tests for NEW criteria must fail against the base code.
// A test that passes without the implementation does not verify the feature.
// Usage: node harness/scripts/red-first.mjs <base-ref>
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, symlinkSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, acceptanceTests } from './lib.mjs';

const base = process.argv[2] ?? 'origin/main';
const PORT = 4322;
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

let baseIds = new Set();
try {
  const out = execFileSync('git', ['grep', '-h', '-o', '-E', 'AC-[0-9]{3}-[0-9]+', base, '--', 'tests/acceptance']);
  baseIds = new Set(out.toString().split('\n').filter(Boolean));
} catch {
  // No matches in the base: every criterion is new.
}
const newIds = [...new Set(acceptanceTests().map((t) => t.id))].filter((id) => !baseIds.has(id));
if (newIds.length === 0) {
  console.log('No new criteria: nothing to check');
  process.exit(0);
}
console.log(`New criteria: ${newIds.join(', ')}`);

const work = mkdtempSync(join(tmpdir(), 'red-first-'));
let server;
try {
  sh('git', ['worktree', 'add', '--detach', work, base]);
  if (!existsSync(join(work, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(work, 'node_modules'));
  sh('pnpm', ['exec', 'astro', 'build', '--root', work], { cwd: work });

  server = spawn(
    'pnpm',
    ['exec', 'astro', 'preview', '--ignore-lock', '--root', work, '--host', '127.0.0.1', '--port', String(PORT)],
    {
      cwd: work,
      stdio: 'ignore',
      detached: true, // own process group, so the whole tree can be stopped
    },
  );
  await new Promise((r) => setTimeout(r, 4000));

  const report = join(work, 'red-first.json');
  try {
    execFileSync('pnpm', ['exec', 'playwright', 'test', '--grep', newIds.join('|'), '--reporter=json'], {
      cwd: ROOT,
      env: { ...process.env, BASE_URL: `http://127.0.0.1:${PORT}`, PLAYWRIGHT_JSON_OUTPUT_NAME: report },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  } catch {
    // Failure is expected: the details are checked below.
  }
  if (!existsSync(report)) throw new Error('Playwright did not produce a report');
  const results = JSON.parse(readFileSync(report, 'utf8'));
  const specs = results.suites.flatMap(function collect(s) {
    return [...(s.specs ?? []), ...(s.suites ?? []).flatMap(collect)];
  });
  const passing = specs.filter((s) => s.ok).map((s) => s.title);
  if (passing.length) {
    console.error(`These tests for new criteria PASS without the implementation:\n- ${passing.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log('Red first OK: every new criterion fails against the base');
  }
} finally {
  if (server?.pid) {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // already stopped
    }
  }
  try {
    execFileSync('git', ['worktree', 'remove', '--force', work]);
  } catch {
    rmSync(work, { recursive: true, force: true });
  }
}
process.exit(process.exitCode ?? 0);
