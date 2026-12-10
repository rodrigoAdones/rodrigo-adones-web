// PostToolUse hook: formats the edited file so style errors don't wait for CI.
import { spawnSync } from 'node:child_process';

let d = '';
process.stdin
  .on('data', (c) => (d += c))
  .on('end', () => {
    const input = JSON.parse(d || '{}');
    const file = input.tool_input?.file_path;
    if (file && /\.(ts|tsx|js|mjs|astro|json|md|css)$/.test(file)) {
      spawnSync('pnpm', ['exec', 'prettier', '--write', '--ignore-unknown', file], { stdio: 'ignore' });
    }
    process.exit(0);
  });
