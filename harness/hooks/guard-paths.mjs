// PreToolUse hook: blocks edits the current role or tier does not allow.
// Wired into Claude Code in .claude/settings.json (with onFailure: block). Exit code 2 = block and explain.
// A person can bypass it with HARNESS_HUMAN=1 (for example, when editing the harness by hand).
// Dependency-free: it must work in a fresh checkout before `pnpm install`, and it fails closed.
//
// Known limit: shell commands are parsed, not sandboxed. Writes hidden inside scripts (`node -e`,
// `python -c`, generated files) are not seen. CODEOWNERS review and CI remain the final check.
import { lstatSync, readlinkSync, realpathSync, statSync } from 'node:fs';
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

// Resolves a path the way the kernel does: one segment at a time from the working directory, following each
// symlink (dangling ones included) BEFORE applying a later `..`. Returns an absolute path.
function physicalPath(target, cwd) {
  const pending = target.split('/');
  let cur = isAbsolute(target) ? '/' : realOrSelf(cwd);
  for (let hops = 0; pending.length;) {
    const seg = pending.shift();
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      cur = dirname(cur);
      continue;
    }
    const next = join(cur, seg);
    let link = null;
    try {
      if (lstatSync(next).isSymbolicLink()) link = readlinkSync(next);
    } catch {
      // does not exist (yet): a plain new name
    }
    if (link !== null && hops++ < 40) {
      pending.unshift(...link.split('/'));
      if (isAbsolute(link)) cur = '/';
    } else cur = next;
  }
  return cur;
}

// Resolves a target against the command's working directory and through symlinks.
// Returns a path relative to the project, or null if outside.
export function projectPath(raw, cwd = ROOT) {
  if (!raw) return null;
  const real = physicalPath(raw.replace(/^~(?=\/|$)/, homedir()), cwd);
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

// Removes heredoc BODIES only. The line that opens the heredoc stays, so a redirection on it
// (`cat <<'EOF' > AGENTS.md`) is still checked.
function stripHeredocs(cmd) {
  return cmd.replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*)\n[\s\S]*?\n\s*\3(?=\s|$)/g, '$1');
}

// Splits a command at `;`, `&&`, `||`, `|` and newlines that are OUTSIDE quotes. Each segment records whether it
// runs in a pipeline or a `( … )` subshell, where a `cd` does not carry over to later commands.
function splitCommands(cmd) {
  const segments = [];
  let buf = '';
  let quote = null;
  let depth = 0;
  let pipedIn = false;
  const push = (op) => {
    const text = buf.trim();
    if (text) segments.push({ text, isolated: depth > 0 || pipedIn || op === '|' });
    pipedIn = op === '|';
    buf = '';
  };
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (quote) {
      buf += ch;
      if (ch === '\\' && quote === '"' && i + 1 < cmd.length) buf += cmd[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '\\' && i + 1 < cmd.length) {
      buf += ch + cmd[++i];
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '(' && !buf.trim()) depth++;
    else if (ch === ')' && depth > 0) {
      push(')');
      depth--;
    } else if ((ch === '&' || ch === '|') && cmd[i + 1] === ch) {
      push(ch + ch);
      i++;
    } else if (ch === '|') push('|');
    else if (ch === ';' || ch === '\n') push(ch);
    else buf += ch;
  }
  push('');
  return segments;
}

function tokenize(segment) {
  const tokens = [];
  const re = /'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g;
  let m;
  while ((m = re.exec(segment))) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

// Splits cp/install/ln/mv arguments into sources and the paths actually written. Understands the target
// directory in every form: `-t DIR`, `-tDIR`, clusters such as `-rt DIR`, `--target-directory DIR` and `=DIR`.
function copyOperands(rest, cwd) {
  let dir;
  const operands = [];
  for (let i = 0; i < rest.length; i++) {
    const tok = rest[i];
    if (tok === '--') {
      operands.push(...rest.slice(i + 1));
      break;
    }
    if (tok.startsWith('--target-directory')) {
      dir = tok.includes('=') ? tok.slice(tok.indexOf('=') + 1) : rest[++i];
    } else if (/^-[a-zA-Z]+$/.test(tok) || /^-[a-zA-Z]*t.+$/.test(tok)) {
      const t = tok.indexOf('t', 1);
      if (t > 0) dir = t === tok.length - 1 ? rest[++i] : tok.slice(t + 1);
    } else if (!tok.startsWith('-')) operands.push(tok);
  }
  if (dir) return { sources: operands, written: operands.map((src) => join(dir, basename(src))) };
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
  const add = (p) => {
    if (!p || IGNORED_TARGETS.test(p)) return;
    targets.push({ path: p, cwd });
    // Safety net: if a `cd` was tracked, also judge the path from where the command started.
    if (cwd !== startCwd) targets.push({ path: p, cwd: startCwd });
  };

  for (const { text: segment, isolated } of splitCommands(cmd)) {
    // Redirections: `> file`, `>> file`, `2> file`, `&> file`. Not `2>&1` or `>/dev/null`.
    // Quoted strings are blanked first (a `>` inside a commit message is not a redirection),
    // except a quoted redirection target such as `> "file"`.
    const unquoted = segment.replace(/(>>?\s*)?(['"])(?:\\.|(?!\2)[^\\])*\2/g, (m, redir) => (redir ? m : ' '));
    for (const m of unquoted.matchAll(/(?:^|[^<>&\d])(?:\d|&)?>>?\s*(?!&)(['"]?)([^\s;&|'"()]+)\1/g)) add(m[2]);

    let tokens = tokenize(segment).filter((t) => !/^\d*>/.test(t));
    while (tokens.length && /^(\w+=\S*|sudo|command|env|exec|time|nohup)$/.test(tokens[0])) tokens = tokens.slice(1);
    if (!tokens.length) continue;
    const [bin, ...rest] = tokens;
    const args = rest.filter((t) => !t.startsWith('-'));
    const name = bin.split('/').pop();

    if (name === 'cd') {
      // A cd in a pipeline or subshell does not change the directory of later commands.
      if (!isolated && args[0] && args[0] !== '-') cwd = resolve(cwd, args[0].replace(/^~(?=\/|$)/, homedir()));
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
