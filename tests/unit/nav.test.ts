import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { navLinkState, type NavSection } from '../../src/lib/nav';

const SECTIONS: NavSection[] = ['home', 'blog', 'about'];

describe('navLinkState', () => {
  it('marks the exact page as active and current', () => {
    expect(navLinkState('blog', 'blog', true)).toEqual({ active: true, ariaCurrent: 'page' });
    expect(navLinkState('home', 'home', true)).toEqual({ active: true, ariaCurrent: 'page' });
    expect(navLinkState('about', 'about', true)).toEqual({ active: true, ariaCurrent: 'page' });
  });

  it('keeps a section active without aria-current for pages inside it', () => {
    expect(navLinkState('blog', 'blog', false)).toEqual({ active: true, ariaCurrent: undefined });
  });

  it('marks other links as neither active nor current', () => {
    expect(navLinkState('home', 'blog', true)).toEqual({ active: false, ariaCurrent: undefined });
    expect(navLinkState('about', 'blog', false)).toEqual({ active: false, ariaCurrent: undefined });
  });

  it('has nothing active without a section', () => {
    for (const item of SECTIONS) {
      expect(navLinkState(item, undefined, true)).toEqual({ active: false, ariaCurrent: undefined });
    }
  });

  it('property: current implies active, and at most one item is active', () => {
    fc.assert(
      fc.property(fc.constantFrom<NavSection | undefined>(...SECTIONS, undefined), fc.boolean(), (section, exact) => {
        const states = SECTIONS.map((item) => navLinkState(item, section, exact));
        expect(states.filter((s) => s.active).length).toBe(section === undefined ? 0 : 1);
        for (const s of states) if (s.ariaCurrent) expect(s.active && exact).toBe(true);
      }),
    );
  });
});
