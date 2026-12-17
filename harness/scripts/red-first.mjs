// "Red first" gate: acceptance tests for NEW criteria must fail against the base code.
// A test that passes without the implementation does not verify the feature.
// A failure only counts as "red" when the run itself was sound: the base site we started is up,
// the browser works (an existing criterion passes as a control), and every new criterion failed
// on an assertion, not on setup, a crash, a timeout or an unreachable site.
// Usage: node harness/scripts/red-first.mjs <base-ref>
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, acceptanceTests } from './lib.mjs';

const base = process.argv[2] ?? 'origin/main';
const PORT = 4322;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const READY_TIMEOUT_MS = 60_000;
// Failures that say nothing about the feature: the browser, the server or the runner broke.
const INFRASTRUCTURE =
  /ERR_CONNECTION_REFUSED|ECONNREFUSED|ERR_CONNECTION_RESET|ERR_EMPTY_RESPONSE|ERR_ADDRESS_UNREACHABLE|browserType\.launch|Executable doesn't exist|Failed to launch|Target page, context or browser has been closed|Browser closed|worker process exited/i;
// Positive evidence that a test failed on a check: a Playwright `expect` or a Node assertion.
const ASSERTION = /\bexpect\(|\bAssertionError\b|\bERR_ASSERTION\b/;
// Or a DSL step whose element is missing on the base. playwright.config.ts sets no action timeout, so a missing
// element can surface either as the step's own timeout or as the whole test's timeout; both count when the call
// log shows Playwright was still waiting for the element. "resolved to" means the element WAS found (then, say,
// an overlay blocked the click): that is not "the feature is missing".
const TIMED_OUT = /TimeoutError: locator\.\w+: Timeout \d+ms exceeded|Test timeout of \d+ms exceeded/;
const WAITING_FOR_ELEMENT = /waiting for (?:getBy\w+|locator)\(|TimeoutError: locator\.\w+:/;
const isRed = (text) =>
  !INFRASTRUCTURE.test(text) &&
  (ASSERTION.test(text) || (TIMED_OUT.test(text) && WAITING_FOR_ELEMENT.test(text) && !/resolved to/.test(text)));
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

const portIsFree = (port) =>
  new Promise((resolve) => {
    const probe = createServer()
      .once('error', () => resolve(false))
      .once('listening', () => probe.close(() => resolve(true)))
      .listen(port, '127.0.0.1');
  });

async function waitUntilReady(url, server) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`the base preview server exited with code ${server.exitCode}`);
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`the base site did not answer at ${url} within ${READY_TIMEOUT_MS / 1000}s`);
}

const idsOf = (title) => title.match(/AC-\d{3}-\d+/g) ?? [];
// Playwright colours its messages: `\u001b[2mexpect(` has no word boundary before `expect`, so strip the ANSI codes
// before matching, or an assertion whose code frame does not show `expect(` would read as undecidable.
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;
const errorText = (r) =>
  [r.error?.message, ...(r.errors ?? []).map((e) => e.message)].filter(Boolean).join('\n').replace(ANSI, '');

let baseIds = new Set();
try {
  const out = execFileSync('git', ['grep', '-h', '-o', '-E', 'AC-[0-9]{3}-[0-9]+', base, '--', 'tests/acceptance']);
  baseIds = new Set(out.toString().split('\n').filter(Boolean));
} catch {
  // No matches in the base: every criterion is new.
}
const currentIds = [...new Set(acceptanceTests().map((t) => t.id))];
const newIds = currentIds.filter((id) => !baseIds.has(id));
if (newIds.length === 0) {
  console.log('No new criteria: nothing to check');
  process.exit(0);
}
// Controls: existing criteria, run on the base too. At least one must pass, proving the browser and server work.
// (One changed criterion failing on the base is fine; all of them failing means the run itself is broken.)
const controlIds = currentIds.filter((id) => baseIds.has(id));
console.log(
  `New criteria: ${newIds.join(', ')}${controlIds.length ? ` (controls: ${controlIds.join(', ')})` : ' (no control available)'}`,
);

const work = mkdtempSync(join(tmpdir(), 'red-first-'));
let server;
try {
  if (!(await portIsFree(PORT))) throw new Error(`port ${PORT} is already in use; stop whatever is listening on it`);

  sh('git', ['worktree', 'add', '--detach', work, base]);
  // The base gets its own dependencies (from the shared pnpm store), never a link to ours:
  // a pnpm install inside the base must not rewrite the current checkout's node_modules.
  sh('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'], {
    cwd: work,
  });
  // From F-007 on, the acceptance suite runs against the build under test: the real posts plus the test-only
  // fixtures of tests/acceptance/fixtures/. A new criterion may need a fixture the base does not have yet, so
  // the base is built with THIS checkout's fixtures: otherwise the criterion would be "red" only because its
  // fixture is missing. Bases from before F-007 have no build variants and keep the plain build.
  const baseScripts = JSON.parse(readFileSync(join(work, 'package.json'), 'utf8')).scripts ?? {};
  const underTest = Boolean(baseScripts['build:under-test']);
  if (underTest) {
    const fixtures = 'tests/acceptance/fixtures';
    rmSync(join(work, fixtures), { recursive: true, force: true });
    if (existsSync(join(ROOT, fixtures))) cpSync(join(ROOT, fixtures), join(work, fixtures), { recursive: true });
    sh('pnpm', ['run', 'build'], { cwd: work });
  } else {
    sh('pnpm', ['exec', 'astro', 'build'], { cwd: work });
  }

  // Astro runs directly under node (not through `pnpm exec`, which can start it in another process group),
  // so stopping this process group really stops the server.
  server = spawn(
    process.execPath,
    [join(work, 'node_modules/astro/bin/astro.mjs'), 'preview', '--host', '127.0.0.1', '--port', String(PORT)],
    {
      cwd: work,
      // SITE_BUILD=under-test makes `astro preview` serve the build under test, as `pnpm acceptance` does.
      env: underTest ? { ...process.env, SITE_BUILD: 'under-test' } : process.env,
      stdio: 'ignore',
      detached: true,
    },
  );
  await waitUntilReady(`${BASE_URL}/`, server);

  const report = join(work, 'red-first.json');
  const grep = [...newIds, ...controlIds].join('|');
  try {
    execFileSync('pnpm', ['exec', 'playwright', 'test', '--grep', grep, '--reporter=json'], {
      cwd: ROOT,
      // RED_FIRST_BASE_DIR lets a test that reads repository files (not the served site), such as wrangler.jsonc,
      // read the base's copy: the specs run from the current checkout, where the change is already applied.
      env: { ...process.env, BASE_URL, RED_FIRST_BASE_DIR: work, PLAYWRIGHT_JSON_OUTPUT_NAME: report },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  } catch {
    // Failure is expected: the details are checked below.
  }
  if (!existsSync(report)) throw new Error('Playwright did not produce a report');
  const results = JSON.parse(readFileSync(report, 'utf8'));
  if (results.errors?.length) {
    throw new Error(`Playwright reported run errors:\n${results.errors.map((e) => e.message).join('\n')}`);
  }
  const specs = results.suites.flatMap(function collect(s) {
    return [...(s.specs ?? []), ...(s.suites ?? []).flatMap(collect)];
  });
  if (specs.length === 0) throw new Error('no acceptance test ran');

  if (controlIds.length) {
    const controls = specs.filter((s) => idsOf(s.title).some((id) => controlIds.includes(id)));
    // A real pass: not skipped, not an expected failure.
    const reallyPassed = (s) =>
      (s.tests ?? []).length > 0 &&
      s.tests.every((t) => t.status === 'expected' && (t.results ?? []).some((r) => r.status === 'passed'));
    if (!controls.some(reallyPassed)) {
      throw new Error('no existing criterion passed on the base, so the browser or the server is broken');
    }
  }

  const passing = [];
  for (const id of newIds) {
    const forId = specs.filter((s) => idsOf(s.title).includes(id));
    if (!forId.length) throw new Error(`no test ran for ${id}`);
    for (const spec of forId) {
      if (spec.ok) {
        passing.push(spec.title);
        continue;
      }
      const attempts = (spec.tests ?? []).flatMap((t) => t.results ?? []);
      // Red only with positive evidence: a failed attempt whose error is an assertion, and nothing that
      // points at the browser, server or runner. Anything else (fixture crash, timeout, skip) is undecidable.
      const sound = attempts.some((r) => r.status === 'failed' && isRed(errorText(r)));
      if (!sound) {
        const why = attempts.map((r) => `${r.status}: ${errorText(r).split('\n')[0] || 'no error'}`).join('; ');
        throw new Error(`${spec.title} did not fail on an assertion (${why})`);
      }
    }
  }
  if (passing.length) {
    console.error(`These tests for new criteria PASS without the implementation:\n- ${passing.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log('Red first OK: every new criterion fails on an assertion against the base');
  }
} catch (err) {
  console.error(`Red first could not decide: ${err.message}`);
  process.exitCode = 1;
} finally {
  if (server?.pid) {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // already stopped
    }
  }
  // `astro preview` re-launches itself as a detached child, outside our process group. Every process
  // started from the base checkout has its unique temporary path on the command line: stop those too.
  try {
    execFileSync('pkill', ['-TERM', '-f', work]);
  } catch {
    // nothing left to stop
  }
  for (let i = 0; i < 20 && !(await portIsFree(PORT)); i++) await new Promise((r) => setTimeout(r, 250));
  try {
    execFileSync('git', ['worktree', 'remove', '--force', work]);
  } catch {
    rmSync(work, { recursive: true, force: true });
  }
}
process.exit(process.exitCode ?? 0);
