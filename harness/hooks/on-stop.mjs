// Stop hook: the agent cannot declare itself done while `verify:quick` fails.
import { spawnSync } from 'node:child_process';

let d = '';
process.stdin
  .on('data', (c) => (d += c))
  .on('end', () => {
    const input = JSON.parse(d || '{}');
    if (input.stop_hook_active) process.exit(0); // avoid loops: the error was already returned once
    const run = spawnSync('pnpm', ['-s', 'verify:quick'], { encoding: 'utf8' });
    if (run.status === 0) process.exit(0);
    const out = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
    console.error(`[harness] verify:quick is failing; fix it before finishing:\n${out}`);
    process.exit(2);
  });
