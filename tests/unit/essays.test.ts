import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { essayNumber, isoDay, latestEssays, tagLine, workFragment, type EssayPostLike } from '../../src/lib/essays';
import { PROFILES } from '../../src/lib/profiles';
import type { Locale } from '../../src/lib/i18n';

const post = (id: string, lang: Locale, date: string, opts: Partial<EssayPostLike['data']> = {}): EssayPostLike => ({
  id,
  data: { lang, pubDate: new Date(date), draft: false, translationKey: id, title: `T ${id}`, tags: [], ...opts },
});

describe('essayNumber', () => {
  it('numbers the oldest post 001 and counts up to the newest', () => {
    expect(essayNumber(2, 3)).toBe('001');
    expect(essayNumber(0, 3)).toBe('003');
    expect(essayNumber(0, 12)).toBe('012');
  });
  it('is always at least three digits and equals total minus index', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 2000 }), fc.nat(), (total, raw) => {
        const index = raw % total;
        const out = essayNumber(index, total);
        expect(out.length).toBeGreaterThanOrEqual(3);
        expect(Number(out)).toBe(total - index);
      }),
    );
  });
});

describe('tagLine', () => {
  it('joins the first two tags in front-matter order', () => {
    expect(tagLine(['Delivery', 'IA', 'Otro'])).toBe('Delivery · IA');
  });
  it('keeps one tag as it is', () => {
    expect(tagLine(['Delivery'])).toBe('Delivery');
  });
  it('is empty when there are no tags', () => {
    expect(tagLine([])).toBe('');
  });
});

describe('latestEssays', () => {
  const posts = [
    post('es/a', 'es', '2026-01-01'),
    post('es/c', 'es', '2026-03-01', { tags: ['x', 'y', 'z'] }),
    post('es/b', 'es', '2026-02-01'),
    post('es/draft', 'es', '2026-12-01', { draft: true }),
    post('en/only', 'en', '2026-05-01'),
  ];
  it('shows the two newest published posts of the language, newest first, numbered over all published posts', () => {
    const out = latestEssays(posts, 'es');
    expect(out.map((e) => [e.number, e.title, e.path, e.tags])).toEqual([
      ['003', 'T es/c', '/blog/c/', 'x · y'],
      ['002', 'T es/b', '/blog/b/', ''],
    ]);
  });
  it('never shows a draft', () => {
    expect(latestEssays(posts, 'es').some((e) => e.title.includes('draft'))).toBe(false);
  });
  it('shows one when there is one, and none when there are none', () => {
    expect(latestEssays(posts, 'en').map((e) => [e.number, e.path])).toEqual([['001', '/en/blog/only/']]);
    expect(latestEssays([post('es/d', 'es', '2026-01-01', { draft: true })], 'es')).toEqual([]);
    expect(latestEssays([], 'en')).toEqual([]);
  });
  it('keeps the order of the list on equal dates', () => {
    const tied = [post('es/p', 'es', '2026-01-01'), post('es/q', 'es', '2026-01-01')];
    expect(latestEssays(tied, 'es').map((e) => [e.number, e.title])).toEqual([
      ['002', 'T es/p'],
      ['001', 'T es/q'],
    ]);
  });
  it('honours the limit', () => {
    expect(latestEssays(posts, 'es', 1)).toHaveLength(1);
    expect(latestEssays(posts, 'es', 0)).toHaveLength(0);
  });
});

describe('isoDay', () => {
  it('formats the UTC day as YYYY-MM-DD', () => {
    expect(isoDay(new Date('2026-12-16T23:59:59Z'))).toBe('2026-12-16');
  });
});

describe('workFragment and profiles', () => {
  it('has one fragment per language', () => {
    expect(workFragment('es')).toBe('trabaja-conmigo');
    expect(workFragment('en')).toBe('work-with-me');
  });
  it('has https profile URLs', () => {
    expect(PROFILES.linkedin).toMatch(/^https:\/\/www\.linkedin\.com\/in\//);
    expect(PROFILES.github).toMatch(/^https:\/\/github\.com\//);
  });
});
