// Theme logic (ADR 0003). Pure functions, so they can be tested without a browser.
export const THEMES = ['paper', 'ink'] as const;
export type Theme = (typeof THEMES)[number];

// The key and the two values are a compatibility promise to devices that already stored a choice.
export const THEME_STORAGE_KEY = 'theme';

// A stored value is a choice only when it is exactly `paper` or `ink`; anything else means "no choice".
export function parseStoredTheme(raw: unknown): Theme | null {
  return raw === 'paper' || raw === 'ink' ? raw : null;
}

// A stored choice wins over the system preference.
export function resolveTheme(stored: Theme | null, systemDark: boolean): Theme {
  if (stored !== null) return stored;
  return systemDark ? 'ink' : 'paper';
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'ink' ? 'paper' : 'ink';
}

// The toggle is pressed while the dark theme (`ink`) is shown.
export function isPressed(theme: Theme): boolean {
  return theme === 'ink';
}

// Takes a getter, so a `localStorage` property that throws on access can be handled too.
export type StorageGetter = () => Pick<Storage, 'getItem' | 'setItem'>;

export function readStoredTheme(getStorage: StorageGetter): Theme | null {
  try {
    return parseStoredTheme(getStorage().getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

// Returns whether the choice was stored. A refused write is not an error: the switch still works on the page.
export function storeTheme(getStorage: StorageGetter, theme: Theme): boolean {
  try {
    getStorage().setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}
