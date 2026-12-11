// Path rules shared by the hooks and the scripts.
// Dependency-free on purpose: the pre-edit guard must work in a fresh checkout before `pnpm install`.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

// Paths only a person may change (also enforced by CODEOWNERS; keep both lists aligned).
export const PROTECTED = [
  'harness/',
  '.github/',
  '.claude/',
  'AGENTS.md',
  'CLAUDE.md',
  'CODEOWNERS',
  'design-system/',
  'stryker.config.json',
  'eslint.config.js',
  'playwright.config.ts',
  'vitest.config.ts',
  'tsconfig.json',
];

// Project-specific triggers that escalate work to T2.
export const T2_TRIGGERS = ['contracts/', 'src/content.config.ts', 'astro.config.mjs', 'wrangler.jsonc'];

// What each feature phase may write, besides the feature doc itself. Paths not listed under any phase
// (README, package.json, docs/…) stay writable; protected paths and T2 triggers are checked separately.
// Known limit: the guard only knows the phase of the feature whose status is `in-progress`.
export const PHASE_WRITABLE = {
  spec: ['features/', 'docs/adr/', 'contracts/'],
  tests: ['features/', 'tests/acceptance/', 'behavior-index.md'],
  implementing: ['features/', 'src/', 'public/', 'tests/unit/', 'behavior-index.md'],
  review: ['features/', 'reports/'],
};
// Paths that only some phase may write; outside that phase they are read-only.
export const PHASE_SCOPED = ['src/', 'public/', 'tests/', 'contracts/', 'docs/adr/'];

// A directory prefix ("harness/") also matches the directory itself ("harness").
export function matchesAny(path, prefixes) {
  return prefixes.some((p) => (p.endsWith('/') ? path.startsWith(p) || path === p.slice(0, -1) : path === p));
}

// Reads one flat YAML scalar: quoted ('…' or "…") or plain, with any trailing ` # comment` removed.
export function yamlScalar(raw) {
  const value = raw.trim();
  const quoted = value.match(/^(['"])(.*?)\1(?:\s+#.*)?$/);
  if (quoted) return quoted[2];
  return value.replace(/\s+#.*$/, '').trim();
}

// Minimal front-matter reader for the guard: only flat `key: value` lines are needed.
export function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-z_]+):(.*)$/i);
    if (kv) data[kv[1]] = yamlScalar(kv[2]);
  }
  return data;
}

export function activeFeatureLite(root = ROOT) {
  const dir = join(root, 'features');
  if (!existsSync(dir)) return null;
  for (const file of readdirSync(dir).filter((f) => /^F-\d{3}.*\.md$/.test(f))) {
    const data = frontmatter(readFileSync(join(dir, file), 'utf8'));
    if (data?.status === 'in-progress') return { file, data };
  }
  return null;
}
