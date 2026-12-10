import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { findTranslation, publishedPosts, slugFromId, type PostLike } from '../../src/lib/posts';
import type { Locale } from '../../src/lib/i18n';

const post = (id: string, lang: Locale, date: string, opts: Partial<PostLike['data']> = {}): PostLike => ({
  id,
  data: { lang, pubDate: new Date(date), draft: false, translationKey: id.split('/')[1] ?? id, ...opts },
});

describe('slugFromId', () => {
  it('removes the language prefix', () => {
    expect(slugFromId('es/hola-mundo')).toBe('hola-mundo');
  });
  it('keeps subfolders after the language', () => {
    expect(slugFromId('en/series/part-1')).toBe('series/part-1');
  });
  it('returns the id unchanged when it has no prefix', () => {
    expect(slugFromId('suelto')).toBe('suelto');
  });
});

describe('publishedPosts', () => {
  const posts = [
    post('es/viejo', 'es', '2026-01-01'),
    post('es/nuevo', 'es', '2026-06-01'),
    post('es/borrador', 'es', '2026-12-01', { draft: true }),
    post('en/old', 'en', '2026-03-01'),
  ];

  it('filters by language, excludes drafts and sorts newest first', () => {
    expect(publishedPosts(posts, 'es').map((p) => p.id)).toEqual(['es/nuevo', 'es/viejo']);
  });

  it('does not mutate the original array', () => {
    const copy = [...posts];
    publishedPosts(posts, 'es');
    expect(posts).toEqual(copy);
  });
});

describe('findTranslation', () => {
  const es = post('es/hola-mundo', 'es', '2026-12-08', { translationKey: 'hola' });
  const en = post('en/hello-world', 'en', '2026-12-08', { translationKey: 'hola' });
  const enDraft = post('en/draft', 'en', '2026-12-08', { translationKey: 'otro', draft: true });
  const esOther = post('es/otro', 'es', '2026-12-08', { translationKey: 'otro' });

  it('finds the version in the other language by translationKey', () => {
    expect(findTranslation([es, en], es, 'en')).toBe(en);
  });
  it('ignores draft translations', () => {
    expect(findTranslation([esOther, enDraft], esOther, 'en')).toBeUndefined();
  });
  it("returns nothing when asked for the post's own language", () => {
    expect(findTranslation([es, en], es, 'es')).toBeUndefined();
  });
  it('does not mix up posts with a different translationKey', () => {
    const enOther = post('en/other', 'en', '2026-12-08', { translationKey: 'otro' });
    expect(findTranslation([es, enOther], es, 'en')).toBeUndefined();
    expect(findTranslation([es, enOther, en], es, 'en')).toBe(en);
  });
});

// Properties: invariants that must hold for any set of posts.
const arbPost = fc.record({
  id: fc.string({ minLength: 1, maxLength: 12 }),
  data: fc.record({
    lang: fc.constantFrom<Locale>('es', 'en'),
    pubDate: fc.date({ min: new Date('2000-01-01'), max: new Date('2100-01-01'), noInvalidDate: true }),
    draft: fc.boolean(),
    translationKey: fc.constantFrom('a', 'b', 'c'),
  }),
});

describe('publishedPosts (properties)', () => {
  it('returns only published posts of the requested language, sorted by descending date', () => {
    fc.assert(
      fc.property(fc.array(arbPost), fc.constantFrom<Locale>('es', 'en'), (posts, locale) => {
        const result = publishedPosts(posts, locale);
        expect(result.every((p) => p.data.lang === locale && !p.data.draft)).toBe(true);
        for (let i = 1; i < result.length; i++) {
          expect(result[i - 1]!.data.pubDate.getTime()).toBeGreaterThanOrEqual(result[i]!.data.pubDate.getTime());
        }
        const expected = posts.filter((p) => p.data.lang === locale && !p.data.draft).length;
        expect(result).toHaveLength(expected);
      }),
    );
  });
});
