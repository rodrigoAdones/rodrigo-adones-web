// Shared helpers for the harness scripts and hooks.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';

export const ROOT = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

export const STATUSES = ['draft', 'approved', 'in-progress', 'review', 'done'];
export const PHASES = ['spec', 'tests', 'implementing', 'review', 'closed'];
export const TIERS = ['T1', 'T2'];

// Paths only a person may change (also enforced by CODEOWNERS).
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
];

// Project-specific triggers that escalate work to T2.
export const T2_TRIGGERS = ['contracts/', 'src/content.config.ts', 'astro.config.mjs', 'wrangler.jsonc'];

// Feature doc section headings the scripts rely on.
export const SECTIONS = {
  intent: 'Intent',
  criteria: 'Acceptance criteria',
  openQuestions: 'Open questions',
  plan: 'Plan',
};

export const AC_RE = /AC-\d{3}-\d+/g;

export function matchesAny(path, prefixes) {
  return prefixes.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));
}

export function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: null, body: text };
  return { data: parseYaml(m[1]) ?? {}, body: m[2] };
}

export function section(body, title) {
  const re = new RegExp(`^## ${title}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm');
  return body.match(re)?.[1] ?? '';
}

export function loadFeatures(root = ROOT) {
  const dir = join(root, 'features');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^F-\d{3}.*\.md$/.test(f))
    .map((file) => {
      const path = join(dir, file);
      const { data, body } = parseFrontmatter(readFileSync(path, 'utf8'));
      return { file, path, rel: relative(root, path), data, body };
    });
}

export function activeFeature(root = ROOT) {
  return loadFeatures(root).find((f) => f.data?.status === 'in-progress');
}

export function walk(dir, filter) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p, filter) : filter(p) ? [p] : [];
  });
}

// Acceptance test titles: test('AC-001-1: description', ...)
export function acceptanceTests(root = ROOT) {
  const files = walk(join(root, 'tests/acceptance'), (p) => p.endsWith('.spec.ts'));
  const re = /test\(\s*['"`](AC-\d{3}-\d+):\s*([^'"`]+)['"`]/g;
  return files.flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    return [...text.matchAll(re)].map((m) => ({ id: m[1], title: m[2].trim(), file: relative(root, file) }));
  });
}
