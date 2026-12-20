// Expected colours, read from the design system (never from src/).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type Theme = 'paper' | 'ink';

export interface Palette {
  paper: string;
  paperRaised: string;
  ink: string;
  inkMuted: string;
  rule: string;
  signal: string;
  onSignal: string;
  navy: string;
  onNavy: string;
  // The caution yellow has no ink-theme override, so it falls back to the :root value: the same in both themes.
  caution: string;
}

export function toRgb(hex: string): string {
  const h = hex.trim().replace('#', '');
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return `rgb(${n(0)}, ${n(2)}, ${n(4)})`;
}

function parseBlocks(css: string): Map<string, Record<string, string>> {
  const blocks = new Map<string, Record<string, string>>();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().replace(/\s+/g, ' ');
    const vars: Record<string, string> = {};
    for (const v of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[v[1]] = v[2].trim();
    if (!blocks.has(selector)) blocks.set(selector, vars);
  }
  return blocks;
}

const css = readFileSync(resolve(process.cwd(), 'design-system/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const blocks = parseBlocks(css);

function paletteFrom(vars: Record<string, string> | undefined, fallback: Record<string, string> = {}): Palette {
  if (!vars) throw new Error('design-system/tokens.css has no block for this theme');
  vars = { ...fallback, ...vars };
  return {
    paper: toRgb(vars['--paper']),
    paperRaised: toRgb(vars['--paper-raised']),
    ink: toRgb(vars['--ink']),
    inkMuted: toRgb(vars['--ink-muted']),
    rule: toRgb(vars['--rule']),
    signal: toRgb(vars['--signal']),
    onSignal: toRgb(vars['--on-signal']),
    navy: toRgb(vars['--navy']),
    onNavy: toRgb(vars['--on-navy']),
    caution: toRgb(vars['--caution']),
  };
}

const PAPER_VARS = blocks.get(':root, [data-theme="paper"]');
const PALETTES: Record<Theme, Palette> = {
  paper: paletteFrom(PAPER_VARS),
  ink: paletteFrom(blocks.get('[data-theme="ink"]'), { '--caution': PAPER_VARS?.['--caution'] ?? '' }),
};

// A custom property of the :root block that holds a length in px (spacing, chamfer, stripe pitch).
export function pixelToken(name: string): number {
  for (const vars of blocks.values()) {
    if (vars[name] !== undefined) return parseFloat(vars[name]);
  }
  throw new Error(`design-system/tokens.css has no ${name}`);
}

export function palette(theme: Theme): Palette {
  return PALETTES[theme];
}
