import { isPressed, nextTheme, parseStoredTheme, resolveTheme, storeTheme, type StorageGetter } from './theme';

// The smallest slice of the DOM the toggle needs, so the logic can be tested with fakes (ASSUMPTION-16).
export interface RootLike {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
}

export interface ButtonLike {
  setAttribute(name: string, value: string): void;
  addEventListener(type: 'click', listener: () => void): void;
}

export interface MediaLike {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: () => void): void;
}

export interface ThemeToggleDeps {
  root: RootLike;
  button: ButtonLike;
  media: MediaLike;
  getStorage: StorageGetter;
}

// Wires the toggle. While no explicit data-theme is set, CSS follows the system and this only keeps
// `aria-pressed` in sync; it never sets data-theme on its own (ADR 0003).
export function initThemeToggle({ root, button, media, getStorage }: ThemeToggleDeps): void {
  const shown = () => resolveTheme(parseStoredTheme(root.getAttribute('data-theme')), media.matches);
  const sync = () => button.setAttribute('aria-pressed', String(isPressed(shown())));

  button.addEventListener('click', () => {
    const next = nextTheme(shown());
    root.setAttribute('data-theme', next);
    storeTheme(getStorage, next);
    sync();
  });
  media.addEventListener('change', sync);
  sync();
}
