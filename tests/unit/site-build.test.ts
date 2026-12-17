import { describe, expect, it } from 'vitest';
import {
  FIXTURE_POSTS_DIR,
  REAL_POSTS_DIR,
  SITE_BUILDS,
  buildDirs,
  parseSiteBuild,
  postId,
} from '../../src/lib/site-build';

describe('parseSiteBuild', () => {
  it('defaults to production when unset or blank', () => {
    expect(parseSiteBuild(undefined)).toBe('production');
    expect(parseSiteBuild('')).toBe('production');
  });

  it('accepts every known variant', () => {
    for (const name of SITE_BUILDS) expect(parseSiteBuild(name)).toBe(name);
  });

  it('rejects an unknown value and names it with the valid ones', () => {
    expect(() => parseSiteBuild('staging')).toThrow(
      'SITE_BUILD="staging" is not valid. Use one of: production, under-test, empty.',
    );
    expect(() => parseSiteBuild('Production')).toThrow(/not valid/);
    expect(() => parseSiteBuild(' ')).toThrow(/not valid/);
  });
});

describe('buildDirs', () => {
  it('leaves production on Astro defaults', () => {
    expect(buildDirs('production')).toEqual({});
  });

  it('writes the other variants under node_modules with their own cache', () => {
    expect(buildDirs('under-test')).toEqual({
      outDir: 'node_modules/.site-under-test/dist',
      cacheDir: 'node_modules/.site-under-test/cache',
    });
    expect(buildDirs('empty')).toEqual({
      outDir: 'node_modules/.site-empty/dist',
      cacheDir: 'node_modules/.site-empty/cache',
    });
  });
});

const real = (lang: string, name: string) => `${REAL_POSTS_DIR}/${lang}/${name}.md`;
const fixture = (lang: string, name: string) => `${FIXTURE_POSTS_DIR}/${lang}/${name}.md`;

describe('postId', () => {
  it('returns <lang>/<name> for conforming real and fixture sources', () => {
    expect(postId({ entry: real('es', 'mi-post-2'), data: { lang: 'es', translationKey: 'k' } })).toBe('es/mi-post-2');
    expect(
      postId({
        entry: fixture('en', 'fixture-a'),
        data: { lang: 'en', translationKey: 'fixture-a' },
      }),
    ).toBe('en/fixture-a');
  });

  it('rejects a source outside both roots', () => {
    expect(() => postId({ entry: 'src/other/es/a.md', data: { lang: 'es' } })).toThrow(
      /src\/other\/es\/a\.md: a post must live in/,
    );
    expect(() => postId({ entry: `${REAL_POSTS_DIR}x/es/a.md`, data: { lang: 'es' } })).toThrow(/must live in/);
  });

  it('rejects nested paths and a missing language directory', () => {
    expect(() => postId({ entry: `${REAL_POSTS_DIR}/es/sub/a.md`, data: { lang: 'es' } })).toThrow(/no nesting/);
    expect(() => postId({ entry: `${REAL_POSTS_DIR}/a.md`, data: { lang: 'es' } })).toThrow(/no nesting/);
    expect(() => postId({ entry: `${REAL_POSTS_DIR}/es/a.markdown`, data: { lang: 'es' } })).toThrow(/no nesting/);
  });

  it('rejects a language directory that is not es or en', () => {
    expect(() => postId({ entry: real('fr', 'a'), data: { lang: 'fr' } })).toThrow(
      /language directory must be one of es, en/,
    );
  });

  it('rejects a lang that differs from the directory', () => {
    expect(() => postId({ entry: real('es', 'a'), data: { lang: 'en' } })).toThrow(
      /front matter lang must equal the directory "es"/,
    );
    expect(() => postId({ entry: real('es', 'a'), data: {} })).toThrow(/front matter lang/);
  });

  it('rejects index and non kebab-case names', () => {
    for (const name of ['index', 'Hola', 'a_b', 'a--b', '-a', 'a-', 'a b', 'á']) {
      expect(() => postId({ entry: real('es', name), data: { lang: 'es' } })).toThrow(
        /lowercase kebab-case and not "index"/,
      );
    }
  });

  it('rejects a front matter slug, even an empty one', () => {
    expect(() => postId({ entry: real('es', 'a'), data: { lang: 'es', slug: 'otro' } })).toThrow(/must not set slug/);
    expect(() => postId({ entry: real('es', 'a'), data: { lang: 'es', slug: '' } })).toThrow(/must not set slug/);
  });

  it('reserves the fixture prefix for fixtures, in slug and translationKey', () => {
    expect(() => postId({ entry: real('es', 'fixture-x'), data: { lang: 'es', translationKey: 'x' } })).toThrow(
      /prefix "fixture-" is reserved/,
    );
    expect(() => postId({ entry: real('es', 'x'), data: { lang: 'es', translationKey: 'fixture-x' } })).toThrow(
      /prefix "fixture-" is reserved/,
    );
  });

  it('requires the fixture prefix on a fixture slug and translationKey', () => {
    expect(() => postId({ entry: fixture('es', 'x'), data: { lang: 'es', translationKey: 'fixture-x' } })).toThrow(
      /a fixture slug and translationKey must start with "fixture-"/,
    );
    expect(() => postId({ entry: fixture('es', 'fixture-x'), data: { lang: 'es', translationKey: 'x' } })).toThrow(
      /must start with "fixture-"/,
    );
    expect(() => postId({ entry: fixture('es', 'fixture-x'), data: { lang: 'es' } })).toThrow(
      /must start with "fixture-"/,
    );
  });

  it('accepts a real source with no translationKey string (the schema reports it)', () => {
    expect(postId({ entry: real('en', 'a'), data: { lang: 'en', translationKey: 3 } })).toBe('en/a');
  });
});
