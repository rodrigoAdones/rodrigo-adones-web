import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  THEMES,
  THEME_STORAGE_KEY,
  isPressed,
  nextTheme,
  parseStoredTheme,
  readStoredTheme,
  resolveTheme,
  storeTheme,
  type Theme,
} from '../../src/lib/theme';

const themeArb = fc.constantFrom<Theme>(...THEMES);

describe('parseStoredTheme', () => {
  it('accepts only the exact values paper and ink', () => {
    expect(parseStoredTheme('paper')).toBe('paper');
    expect(parseStoredTheme('ink')).toBe('ink');
  });

  it('ignores anything else', () => {
    for (const raw of ['Ink', ' ink', 'ink ', 'dark', 'light', '', null, undefined, 1, 0, true, {}, ['ink']]) {
      expect(parseStoredTheme(raw), String(raw)).toBeNull();
    }
  });

  it('never returns a value other than a theme or null', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const parsed = parseStoredTheme(raw);
        expect(parsed === null || (THEMES as readonly unknown[]).includes(parsed)).toBe(true);
        if (parsed !== null) expect(raw).toBe(parsed);
      }),
    );
  });
});

describe('resolveTheme', () => {
  it('follows the system when nothing is stored', () => {
    expect(resolveTheme(null, true)).toBe('ink');
    expect(resolveTheme(null, false)).toBe('paper');
  });

  it('uses the stored theme when there is one', () => {
    expect(resolveTheme('ink', false)).toBe('ink');
    expect(resolveTheme('paper', true)).toBe('paper');
    expect(resolveTheme('ink', true)).toBe('ink');
    expect(resolveTheme('paper', false)).toBe('paper');
  });

  it('lets a stored theme always win over the system', () => {
    fc.assert(fc.property(themeArb, fc.boolean(), (stored, dark) => resolveTheme(stored, dark) === stored));
  });
});

describe('nextTheme and isPressed', () => {
  it('switches to the other theme', () => {
    expect(nextTheme('paper')).toBe('ink');
    expect(nextTheme('ink')).toBe('paper');
  });

  it('is an involution that never returns its input', () => {
    fc.assert(
      fc.property(themeArb, (theme) => {
        expect(nextTheme(theme)).not.toBe(theme);
        expect(nextTheme(nextTheme(theme))).toBe(theme);
      }),
    );
  });

  it('is pressed only for ink', () => {
    expect(isPressed('ink')).toBe(true);
    expect(isPressed('paper')).toBe(false);
  });
});

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    storage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    },
  };
}

describe('readStoredTheme', () => {
  it('reads the value under the theme key', () => {
    expect(THEME_STORAGE_KEY).toBe('theme');
    expect(readStoredTheme(() => memoryStorage({ theme: 'ink' }).storage)).toBe('ink');
    expect(readStoredTheme(() => memoryStorage({ theme: 'paper' }).storage)).toBe('paper');
  });

  it('ignores other keys and invalid values', () => {
    expect(readStoredTheme(() => memoryStorage({ other: 'ink' }).storage)).toBeNull();
    expect(readStoredTheme(() => memoryStorage({ theme: 'sepia' }).storage)).toBeNull();
    expect(readStoredTheme(() => memoryStorage().storage)).toBeNull();
  });

  it('returns null, without throwing, when the storage getter throws', () => {
    expect(
      readStoredTheme(() => {
        throw new Error('denied');
      }),
    ).toBeNull();
  });

  it('returns null, without throwing, when reading throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => undefined,
    };
    expect(readStoredTheme(() => storage)).toBeNull();
  });
});

describe('storeTheme', () => {
  it('writes exactly the key theme with the theme as value', () => {
    const { data, storage } = memoryStorage();
    expect(storeTheme(() => storage, 'ink')).toBe(true);
    expect([...data.entries()]).toEqual([['theme', 'ink']]);
    expect(storeTheme(() => storage, 'paper')).toBe(true);
    expect([...data.entries()]).toEqual([['theme', 'paper']]);
  });

  it('returns false, without throwing, when the storage getter throws', () => {
    expect(
      storeTheme(() => {
        throw new Error('denied');
      }, 'ink'),
    ).toBe(false);
  });

  it('returns false, without throwing, when writing throws', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(storeTheme(() => storage, 'ink')).toBe(false);
  });
});
