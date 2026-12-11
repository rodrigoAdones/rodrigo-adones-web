import { describe, expect, it } from 'vitest';
import { initThemeToggle, type ButtonLike, type MediaLike, type RootLike } from '../../src/lib/theme-toggle';

function setup({
  attr = null,
  dark = false,
  throws = false,
}: {
  attr?: string | null;
  dark?: boolean;
  throws?: boolean;
}) {
  const rootAttributes = new Map<string, string>();
  if (attr !== null) rootAttributes.set('data-theme', attr);
  const rootWrites: [string, string][] = [];
  const root: RootLike = {
    getAttribute: (name) => rootAttributes.get(name) ?? null,
    setAttribute: (name, value) => {
      rootWrites.push([name, value]);
      rootAttributes.set(name, value);
    },
  };

  const buttonAttributes = new Map<string, string>();
  const clicks: (() => void)[] = [];
  const button: ButtonLike = {
    setAttribute: (name, value) => void buttonAttributes.set(name, value),
    addEventListener: (type, listener) => {
      expect(type).toBe('click');
      clicks.push(listener);
    },
  };

  const changes: (() => void)[] = [];
  const media = {
    matches: dark,
    addEventListener: (type: string, listener: () => void) => {
      expect(type).toBe('change');
      changes.push(listener);
    },
  };

  const stored = new Map<string, string>();
  const getStorage = () => {
    if (throws) throw new Error('denied');
    return {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    };
  };

  initThemeToggle({ root, button, media: media as MediaLike, getStorage });
  return {
    pressed: () => buttonAttributes.get('aria-pressed'),
    theme: () => rootAttributes.get('data-theme') ?? null,
    stored,
    rootWrites,
    click: () => clicks.forEach((c) => c()),
    systemChanges: (nowDark: boolean) => {
      (media as { matches: boolean }).matches = nowDark;
      changes.forEach((c) => c());
    },
    listeners: { clicks: clicks.length, changes: changes.length },
  };
}

describe('initThemeToggle', () => {
  it('reports pressed from the system theme on load', () => {
    expect(setup({ dark: false }).pressed()).toBe('false');
    expect(setup({ dark: true }).pressed()).toBe('true');
  });

  it('reports pressed from a stored choice, whatever the system says', () => {
    expect(setup({ attr: 'ink', dark: false }).pressed()).toBe('true');
    expect(setup({ attr: 'paper', dark: true }).pressed()).toBe('false');
  });

  it('ignores an invalid data-theme and follows the system', () => {
    expect(setup({ attr: 'sepia', dark: true }).pressed()).toBe('true');
    expect(setup({ attr: 'sepia', dark: false }).pressed()).toBe('false');
  });

  it('never sets data-theme on init', () => {
    expect(setup({ dark: true }).rootWrites).toEqual([]);
    expect(setup({ attr: 'ink' }).rootWrites).toEqual([]);
  });

  it('registers one click and one change listener', () => {
    expect(setup({}).listeners).toEqual({ clicks: 1, changes: 1 });
  });

  it('switches paper to ink on click, stores it and reports pressed', () => {
    const s = setup({ dark: false });
    s.click();
    expect(s.theme()).toBe('ink');
    expect(s.stored.get('theme')).toBe('ink');
    expect(s.pressed()).toBe('true');
  });

  it('switches ink to paper on click, stores it and reports not pressed', () => {
    const s = setup({ dark: true });
    s.click();
    expect(s.theme()).toBe('paper');
    expect(s.stored.get('theme')).toBe('paper');
    expect(s.pressed()).toBe('false');
  });

  it('switches back and forth from an explicit choice', () => {
    const s = setup({ attr: 'ink', dark: false });
    s.click();
    expect(s.theme()).toBe('paper');
    s.click();
    expect(s.theme()).toBe('ink');
    expect(s.pressed()).toBe('true');
  });

  it('still switches, without throwing, when storage is unavailable', () => {
    const s = setup({ dark: false, throws: true });
    expect(() => s.click()).not.toThrow();
    expect(s.theme()).toBe('ink');
    expect(s.pressed()).toBe('true');
    expect(s.stored.size).toBe(0);
  });

  it('follows system changes while no theme is set', () => {
    const s = setup({ dark: false });
    s.systemChanges(true);
    expect(s.pressed()).toBe('true');
    s.systemChanges(false);
    expect(s.pressed()).toBe('false');
    expect(s.rootWrites).toEqual([]);
  });

  it('leaves the pressed state alone on system changes while a theme is set', () => {
    const s = setup({ attr: 'ink', dark: false });
    s.systemChanges(true);
    s.systemChanges(false);
    expect(s.pressed()).toBe('true');
    const p = setup({ attr: 'paper', dark: true });
    p.systemChanges(false);
    p.systemChanges(true);
    expect(p.pressed()).toBe('false');
  });
});
