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
}

function toRgb(hex: string): string {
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

function paletteFrom(vars: Record<string, string> | undefined): Palette {
  if (!vars) throw new Error('design-system/tokens.css has no block for this theme');
  return {
    paper: toRgb(vars['--paper']),
    paperRaised: toRgb(vars['--paper-raised']),
    ink: toRgb(vars['--ink']),
    inkMuted: toRgb(vars['--ink-muted']),
    rule: toRgb(vars['--rule']),
    signal: toRgb(vars['--signal']),
  };
}

const PALETTES: Record<Theme, Palette> = {
  paper: paletteFrom(blocks.get(':root, [data-theme="paper"]')),
  ink: paletteFrom(blocks.get('[data-theme="ink"]')),
};

export function palette(theme: Theme): Palette {
  return PALETTES[theme];
}
