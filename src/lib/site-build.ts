// Site build variants (ADR 0005). `SITE_BUILD` picks what a build contains and where it is written, so a
// build with fixture posts can never land in `dist/`, the directory CI deploys.

export const SITE_BUILDS = ['production', 'under-test', 'empty'] as const;
export type SiteBuild = (typeof SITE_BUILDS)[number];

export const REAL_POSTS_DIR = 'src/content/blog';
export const FIXTURE_POSTS_DIR = 'tests/acceptance/fixtures/blog';
export const FIXTURE_PREFIX = 'fixture-';

// Unset or blank means production. Any other unknown value stops the build.
export function parseSiteBuild(value: string | undefined): SiteBuild {
  if (value === undefined || value === '') return 'production';
  const variant = SITE_BUILDS.find((name) => name === value);
  if (variant === undefined) {
    throw new Error(`SITE_BUILD="${value}" is not valid. Use one of: ${SITE_BUILDS.join(', ')}.`);
  }
  return variant;
}

// Output and Astro cache directories. Production keeps Astro's defaults (`dist/`).
export function buildDirs(variant: SiteBuild): { outDir?: string; cacheDir?: string } {
  if (variant === 'production') return {};
  const root = variant === 'under-test' ? 'node_modules/.site-under-test' : 'node_modules/.site-empty';
  return { outDir: `${root}/dist`, cacheDir: `${root}/cache` };
}

const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LANGS = ['es', 'en'];

export interface SourceEntry {
  // Path of the Markdown source relative to the project root, with forward slashes.
  entry: string;
  // Raw front matter of the source.
  data: Record<string, unknown>;
}

// The id of a post in the build under test: `<lang>/<name>`, which is Astro's default id for every
// conforming source. Throws, naming the file and the rule, when the source breaks a rule.
export function postId({ entry, data }: SourceEntry): string {
  const fixture = entry.startsWith(`${FIXTURE_POSTS_DIR}/`);
  const real = entry.startsWith(`${REAL_POSTS_DIR}/`);
  if (!fixture && !real) {
    throw new Error(`${entry}: a post must live in ${REAL_POSTS_DIR}/ or ${FIXTURE_POSTS_DIR}/.`);
  }
  const root = fixture ? FIXTURE_POSTS_DIR : REAL_POSTS_DIR;
  const parts = entry.slice(root.length + 1).split('/');
  if (parts.length !== 2 || !parts[1]!.endsWith('.md')) {
    throw new Error(`${entry}: the path must be ${root}/<lang>/<name>.md, with no nesting.`);
  }
  const [lang, file] = parts as [string, string];
  const name = file.slice(0, -'.md'.length);
  if (!LANGS.includes(lang)) {
    throw new Error(`${entry}: the language directory must be one of ${LANGS.join(', ')}.`);
  }
  if (data.lang !== lang) {
    throw new Error(`${entry}: front matter lang must equal the directory "${lang}".`);
  }
  if (name === 'index' || !NAME_PATTERN.test(name)) {
    throw new Error(
      `${entry}: the file name must be lowercase kebab-case and not "index" (letters, digits and single hyphens).`,
    );
  }
  if ('slug' in data) {
    throw new Error(`${entry}: front matter must not set slug; the file name is the slug.`);
  }
  const key = typeof data.translationKey === 'string' ? data.translationKey : '';
  if (real && (name.startsWith(FIXTURE_PREFIX) || key.startsWith(FIXTURE_PREFIX))) {
    throw new Error(
      `${entry}: the prefix "${FIXTURE_PREFIX}" is reserved for test fixtures (slug and translationKey).`,
    );
  }
  if (fixture && !(name.startsWith(FIXTURE_PREFIX) && key.startsWith(FIXTURE_PREFIX))) {
    throw new Error(`${entry}: a fixture slug and translationKey must start with "${FIXTURE_PREFIX}".`);
  }
  return `${lang}/${name}`;
}
