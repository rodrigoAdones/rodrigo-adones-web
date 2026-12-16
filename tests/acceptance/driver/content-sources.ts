// Driver: reads the Markdown sources of the blog (real posts and test fixtures) as data.
// It reads content and front matter, the same way dsl/hosting.ts reads wrangler.jsonc through driver/wrangler.ts.
// red-first exposes a base worktree as RED_FIRST_BASE_DIR: real posts come from there, but fixtures belong to the
// specs, so they always come from the checkout the specs run from.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { parseDocument } from 'yaml';

export type SourceLang = 'es' | 'en';
export type SourceOrigin = 'real' | 'fixture';

export interface SourcePost {
  origin: SourceOrigin;
  lang: SourceLang;
  slug: string;
  title: string;
  pubDate: Date;
  tags: string[];
  draft: boolean;
  translationKey: string;
  // Where the source lives, for failure messages.
  file: string;
}

const REAL_ROOT = resolve(process.env.RED_FIRST_BASE_DIR ?? process.cwd(), 'src/content/blog');
const FIXTURE_ROOT = resolve(process.cwd(), 'tests/acceptance/fixtures/blog');
const LANGS: SourceLang[] = ['es', 'en'];
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function markdownFilesUnder(root: string): string[] {
  if (!existsSync(root)) return [];
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (entry.endsWith('.md')) found.push(full);
    }
  };
  walk(root);
  return found;
}

function frontMatterOf(file: string): Record<string, unknown> {
  const text = readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!match) throw new Error(`${file}: no front matter`);
  // The options Astro uses to parse front matter.
  const doc = parseDocument(match[1], { customTags: ['timestamp'], merge: true, schema: 'core' });
  if (doc.errors.length > 0) throw new Error(`${file}: invalid front matter: ${doc.errors[0].message}`);
  const data = doc.toJS();
  if (!data || typeof data !== 'object') throw new Error(`${file}: front matter is not a mapping`);
  return data as Record<string, unknown>;
}

function readRoot(root: string, origin: SourceOrigin): SourcePost[] {
  return markdownFilesUnder(root).map((file) => {
    const where = relative(process.cwd(), file) || file;
    const parts = relative(root, file).split(sep);
    // A source is <root>/<lang>/<name>.md, with no nesting, a lowercase kebab-case name and no `slug` key.
    if (parts.length !== 2) throw new Error(`${where}: posts must be <lang>/<name>.md, with no nesting`);
    const [lang, fileName] = parts;
    const name = fileName.slice(0, -'.md'.length);
    if (!LANGS.includes(lang as SourceLang)) throw new Error(`${where}: the directory must be es or en`);
    if (!NAME.test(name) || name === 'index') throw new Error(`${where}: the file name must be lowercase kebab-case`);
    const data = frontMatterOf(file);
    if ('slug' in data) throw new Error(`${where}: front matter must not set a slug`);
    if (data.lang !== lang) throw new Error(`${where}: front matter lang must equal the directory`);
    if (typeof data.title !== 'string' || data.title === '') throw new Error(`${where}: no title`);
    if (typeof data.translationKey !== 'string' || data.translationKey === '')
      throw new Error(`${where}: no translationKey`);
    const pubDate = new Date(data.pubDate as string | number | Date);
    if (Number.isNaN(pubDate.getTime())) throw new Error(`${where}: invalid pubDate`);
    return {
      origin,
      lang: lang as SourceLang,
      slug: name,
      title: data.title,
      pubDate,
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      draft: data.draft === true,
      translationKey: data.translationKey,
      file: where,
    };
  });
}

// Every source: the real posts first, then the fixtures. Read on every call, so a test sees the files as they are.
export function readSources(): SourcePost[] {
  return [...readRoot(REAL_ROOT, 'real'), ...readRoot(FIXTURE_ROOT, 'fixture')];
}
