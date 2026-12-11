// PreToolUse hook: blocks edits the current role or tier does not allow.
// Wired into Claude Code in .claude/settings.json (with onFailure: block). Exit code 2 = block and explain.
// A person can bypass it with HARNESS_HUMAN=1 (for example, when editing the harness by hand).
// Dependency-free: it must work in a fresh checkout before `pnpm install`, and it fails closed.
//
// Known limit: shell commands are parsed, not sandboxed. Writes hidden inside scripts (`node -e`,
// `python -c`, generated files) are not seen. CODEOWNERS review and CI remain the final check.
import { existsSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  PHASE_SCOPED,
  PHASE_WRITABLE,
  PROTECTED,
  ROOT,
  T2_TRIGGERS,
  activeFeatureLite,
  matchesAny,
} from '../scripts/paths.mjs';

const block = (msg) => {
  console.error(`[harness] ${msg}`);
  process.exit(2);
};

// ---------- Resolving the real destination ----------

const realOrSelf = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};

// Resolves a target against the command's working directory and through symlinks
// (of the target or its nearest existing parent). Returns a path relative to the project, or null if outside.
export function projectPath(raw, cwd = ROOT) {
  if (!raw) return null;
  let target = raw.replace(/^~(?=\/|$)/, homedir());
  target = isAbsolute(target) ? target : resolve(cwd, target);
  let existing = target;
  const rest = [];
  while (!existsSync(existing) && dirname(existing) !== existing) {
    rest.unshift(basename(existing));
    existing = dirname(existing);
  }
  const real = join(realOrSelf(existing), ...rest);
  const rel = relative(realOrSelf(ROOT), real);
  if (rel.startsWith('..') || isAbsolute(rel)) return null;
  return rel === '' ? '.' : rel;
}

const isDir = (p) => {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
};

// ---------- Path rules ----------

export function pathVerdict(path, { tier = 'T0', phase } = {}) {
  if (path === null || path === undefined) return null;
  if (path === '.') {
    return 'the command writes to the whole repository, including protected files. Name the files instead.';
  }
  if (matchesAny(path, PROTECTED)) {
    return `${path} is part of the harness and only a person may change it. If you think it should change, record it in the feature doc log.`;
  }
  if (matchesAny(path, T2_TRIGGERS) && tier !== 'T2') {
    return `${path} is a T2 trigger and the current work is ${tier}. Stop and escalate: record the reason in the feature doc and leave the task blocked.`;
  }
  if (path.startsWith('tests/acceptance/') && phase !== 'tests') {
    return `Acceptance tests are only written in the "tests" phase (current phase: ${phase ?? 'no active feature'}). The implementer does not change them.`;
  }
  const writable = phase && PHASE_WRITABLE[phase];
  if (writable && matchesAny(path, PHASE_SCOPED) && !matchesAny(path, writable)) {
    return `${path} is not writable in the "${phase}" phase (writable now: ${writable.join(', ')}).`;
  }
  return null;
}

// ---------- Shell write detection ----------
// Finds the files a shell command would write, each with the working directory it is relative to.

const ALL_ARGS_WRITTEN = new Set(['rm', 'rmdir', 'touch', 'mkdir', 'chmod', 'truncate', 'tee']);
const COPY_LIKE = new Set(['cp', 'install', 'ln']); // sources are read; only the destination is written
const IGNORED_TARGETS = /^(\/dev\/(null|stdout|stderr|tty)|&\d)$/;
// Marker for commands that write anywhere in the repository (git apply, pnpm format…), whatever the cwd.
export const REPO = ':repo';

function stripHeredocs(cmd) {
  return cmd.replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\s|$)/g, '');
}

function tokenize(segment) {
  const tokens = [];
  const re = /'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g;
  let m;
  while ((m = re.exec(segment))) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

// Destinations of cp/install/ln/mv: `-t DIR`, or the last operand. Into a directory, each source keeps its name.
// Splits cp/install/ln/mv operands into sources and the paths actually written (`-t DIR` parsed once).
function copyOperands(rest, cwd) {
  const t = rest.indexOf('-t');
  const dir = t >= 0 ? rest[t + 1] : undefined;
  const operands = rest.filter((tok, i) => !tok.startsWith('-') && !(t >= 0 && i === t + 1));
  if (dir)
    return {
      sources: operands,
      written: operands.map((src) => join(dir, basename(src))),
    };
  if (operands.length < 2) return { sources: [], written: operands };
  const dest = operands.at(-1);
  const sources = operands.slice(0, -1);
  const written = isDir(resolve(cwd, dest)) ? sources.map((src) => join(dest, basename(src))) : [dest];
  return { sources, written };
}

export function shellWriteTargets(command, startCwd = ROOT) {
  const cmd = stripHeredocs(String(command));
  const targets = [];
  let cwd = startCwd;
  const add = (p) => p && !IGNORED_TARGETS.test(p) && targets.push({ path: p, cwd });

  for (const segment of cmd.split(/\|\||&&|[;|\n]/)) {
    // Redirections: `> file`, `>> file`, `2> file`, `&> file`. Not `2>&1` or `>/dev/null`.
    // Quoted strings are blanked first (a `>` inside a commit message is not a redirection),
    // except a quoted redirection target such as `> "file"`.
    const unquoted = segment.replace(/(>>?\s*)?(['"])(?:\\.|(?!\2)[^\\])*\2/g, (m, redir) => (redir ? m : ' '));
    for (const m of unquoted.matchAll(/(?:^|[^<>&\d])(?:\d|&)?>>?\s*(?!&)(['"]?)([^\s;&|'"()]+)\1/g)) add(m[2]);

    let tokens = tokenize(segment.trim()).filter((t) => !/^\d*>/.test(t));
    while (tokens.length && /^(\w+=\S*|sudo|command|env|exec|time|nohup)$/.test(tokens[0])) tokens = tokens.slice(1);
    if (!tokens.length) continue;
    const [bin, ...rest] = tokens;
    const args = rest.filter((t) => !t.startsWith('-'));
    const name = bin.split('/').pop();

    if (name === 'cd') {
      if (args[0] && args[0] !== '-') cwd = resolve(cwd, args[0].replace(/^~(?=\/|$)/, homedir()));
    } else if (ALL_ARGS_WRITTEN.has(name)) args.forEach(add);
    else if (name === 'mv') {
      const { sources, written } = copyOperands(rest, cwd);
      sources.forEach(add); // moved away: also a write to each source
      written.forEach(add);
    } else if (COPY_LIKE.has(name)) copyOperands(rest, cwd).written.forEach(add);
    else if (name === 'patch') add(args.find((a) => !a.includes('.patch') && !a.includes('.diff')) ?? REPO);
    else if ((name === 'sed' || name === 'perl') && rest.some((t) => /^-[a-zA-Z]*i/.test(t))) {
      args.slice(1).forEach(add);
    } else if (name === 'git') {
      const sub = args[0];
      if (sub === 'mv' || sub === 'rm') args.slice(1).forEach(add);
      else if (sub === 'apply' || sub === 'am') add(REPO);
      else if (sub === 'checkout' || sub === 'restore') {
        const dashdash = rest.indexOf('--');
        if (dashdash >= 0) rest.slice(dashdash + 1).forEach(add);
        else if (sub === 'restore') args.slice(1).forEach(add);
      }
    } else if (name === 'prettier' || (['pnpm', 'npx', 'npm'].includes(name) && args.includes('prettier'))) {
      if (rest.some((t) => t === '--write' || t === '-w')) {
        const files = args.filter((t) => !['prettier', 'exec', 'run'].includes(t));
        (files.length ? files : ['.']).forEach(add);
      }
    } else if (name === 'eslint' || (['pnpm', 'npx', 'npm'].includes(name) && args.includes('eslint'))) {
      if (rest.includes('--fix')) {
        const files = args.filter((t) => !['eslint', 'exec', 'run'].includes(t));
        (files.length ? files : ['.']).forEach(add);
      }
    } else if (['pnpm', 'npm'].includes(name)) {
      // Repository-wide writers exposed as package scripts.
      const script = args[0] === 'run' ? args[1] : args[0];
      if (script === 'format' || (script === 'lint' && rest.includes('--fix'))) add(REPO);
    }
  }
  return targets;
}

// ---------- Main ----------

// Run only when executed as the hook, not when imported by tests.
const isMain = (() => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] ?? '');
  } catch {
    return false;
  }
})();
if (isMain) {
  let tool = '';
  let ti = {};
  try {
    const raw = await new Promise((r) => {
      let d = '';
      process.stdin.on('data', (c) => (d += c)).on('end', () => r(d || '{}'));
    });
    if (process.env.HARNESS_HUMAN === '1') process.exit(0);
    const input = JSON.parse(raw);
    tool = input.tool_name;
    ti = input.tool_input ?? {};
    const cwd = input.cwd || ROOT;

    const feature = activeFeatureLite();
    const ctx = {
      tier: feature?.data?.tier ?? 'T0',
      phase: feature?.data?.phase,
    };

    const targets = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)
      ? [{ path: ti.file_path ?? ti.notebook_path ?? '', cwd }]
      : tool === 'Bash'
        ? shellWriteTargets(ti.command ?? '', cwd)
        : [];
    for (const t of targets) {
      const reason = pathVerdict(t.path === REPO ? '.' : projectPath(t.path, t.cwd), ctx);
      if (reason) block(reason);
    }
    process.exit(0);
  } catch (err) {
    // Fail closed, except for installing dependencies (the fix for most crashes).
    if (tool === 'Bash' && /^\s*(pnpm|npm)\s+(install|i|ci)\b/.test(String(ti.command ?? ''))) process.exit(0);
    block(`the path guard failed (${err?.message ?? err}); refusing the action. Run \`pnpm install\` and retry.`);
  }
}
