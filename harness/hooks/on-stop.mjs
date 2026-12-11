// Stop hook: the agent cannot declare itself done while `verify:quick` fails.
// It re-checks on every stop, including the retry after a block. After MAX_BLOCKS consecutive
// failures in one stop sequence it lets the agent stop, but tells the person the work is BLOCKED.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const MAX_BLOCKS = 3;

let d = '';
process.stdin
  .on('data', (c) => (d += c))
  .on('end', () => {
    const input = JSON.parse(d || '{}');
    const session = String(input.session_id ?? 'unknown').replace(/[^\w-]/g, '');
    const counter = join(tmpdir(), `harness-stop-${session}`);

    const run = spawnSync('pnpm', ['-s', 'verify:quick'], { encoding: 'utf8' });
    if (run.status === 0) {
      rmSync(counter, { force: true });
      process.exit(0);
    }

    // The count only carries over while Claude is continuing because of this hook (stop_hook_active).
    // A fresh stop (a new turn or task) starts again at attempt 1.
    const blocks = input.stop_hook_active && existsSync(counter) ? Number(readFileSync(counter, 'utf8')) || 0 : 0;
    const out = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');

    if (blocks >= MAX_BLOCKS) {
      rmSync(counter, { force: true });
      // Let the agent stop, but make the outcome explicit to the person.
      console.log(
        JSON.stringify({
          systemMessage: `[harness] BLOCKED: verify:quick still fails after ${MAX_BLOCKS} attempts. The work is not done; do not merge it.\n${out}`,
        }),
      );
      process.exit(0);
    }

    writeFileSync(counter, String(blocks + 1));
    console.error(
      `[harness] verify:quick is failing (attempt ${blocks + 1} of ${MAX_BLOCKS}); fix it before finishing. ` +
        `If you cannot, record the task as blocked in the feature doc log with the reason.\n${out}`,
    );
    process.exit(2);
  });
