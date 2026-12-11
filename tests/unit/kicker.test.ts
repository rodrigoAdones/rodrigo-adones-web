import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { LABEL_SEPARATOR, joinLabel, postKicker } from '../../src/lib/kicker';

const pubDate = new Date('2026-12-08T00:00:00Z');

describe('postKicker', () => {
  it('gives the date and the first tag as the pillar', () => {
    expect(postKicker({ pubDate, tags: ['delivery'] }, 'es')).toEqual({
      date: '8 de diciembre de 2026',
      pillar: 'delivery',
    });
    expect(postKicker({ pubDate, tags: ['delivery'] }, 'en')).toEqual({
      date: 'December 8, 2026',
      pillar: 'delivery',
    });
  });

  it('uses only the first tag', () => {
    expect(postKicker({ pubDate, tags: ['delivery', 'dora'] }, 'en').pillar).toBe('delivery');
  });

  it('has no pillar without tags or with a blank first tag', () => {
    expect(postKicker({ pubDate, tags: [] }, 'es').pillar).toBeNull();
    expect(postKicker({ pubDate, tags: ['  '] }, 'es').pillar).toBeNull();
    expect(postKicker({ pubDate, tags: ['', 'dora'] }, 'es').pillar).toBeNull();
  });

  it('trims the pillar', () => {
    expect(postKicker({ pubDate, tags: [' delivery '] }, 'es').pillar).toBe('delivery');
  });
});

describe('joinLabel', () => {
  it('separates parts with a middle dot and one space on each side', () => {
    expect(LABEL_SEPARATOR).toBe(' · ');
    expect(joinLabel(['A', 'B', 'C'])).toBe('A · B · C');
  });

  it('drops blank parts and trims the others', () => {
    expect(joinLabel(['', ' A ', '   ', 'B'])).toBe('A · B');
    expect(joinLabel([])).toBe('');
    expect(joinLabel(['', ' '])).toBe('');
  });

  it('never starts or ends with the separator and never doubles it', () => {
    fc.assert(
      fc.property(fc.array(fc.stringMatching(/^[A-Za-z0-9 ]{0,8}$/), { maxLength: 6 }), (parts) => {
        const label = joinLabel(parts);
        expect(label.startsWith(LABEL_SEPARATOR)).toBe(false);
        expect(label.endsWith(LABEL_SEPARATOR)).toBe(false);
        expect(label).not.toContain(`${LABEL_SEPARATOR}${LABEL_SEPARATOR}`);
        expect(label).not.toContain('· ·');
        expect(label.split(LABEL_SEPARATOR).length).toBe(Math.max(1, parts.filter((p) => p.trim() !== '').length));
      }),
    );
  });
});
