// Deterministic checks for the design system (design-system/README.md).
// Styles must use the tokens from design-system/tokens.css; content must not use emoji.
// Usage: node harness/scripts/design-lint.mjs [root]
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, walk } from './lib.mjs';

const root = process.argv[2] ?? ROOT;
const errors = [];
const report = (file, line, msg) => errors.push(`${relative(root, file)}:${line} ${msg}`);

// Fonts the design system bans by name.
const BANNED_FONTS = ['Inter', 'Roboto', 'Poppins', 'Space Grotesk', 'Montserrat'];

const FONT_FAMILY_RULE = [
  /font-family\s*:(?!\s*(?:var\(--font-(?:serif|mono)\)|inherit\b))/,
  'font-family must be var(--font-serif) or var(--font-mono)',
];
// Inside @font-face, the only literal family names allowed are the self-hosted ones.
const FONT_FACE_FAMILY = /^font-family\s*:\s*(['"])(?:Newsreader|IBM Plex Mono)\1\s*;?$/;

const STYLE_RULES = [
  [/#[0-9a-fA-F]{3,8}\b/, 'literal colour: use a colour token, e.g. var(--ink)'],
  [/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/, 'literal colour function: use a colour token'],
  [/\b(?:linear|radial|conic)-gradient\(/, 'gradients are not part of the design system'],
  [
    /\b(?:box|text)-shadow\s*:(?!\s*none\b)/,
    'shadows are not part of the design system: separate with a hairline rule',
  ],
  [
    /border-radius\s*:(?!\s*(?:0\b|var\(--radius-(?:0|sm|full)\)))/,
    'radius must be 0 or var(--radius-sm|--radius-full)',
  ],
  FONT_FAMILY_RULE,
  [new RegExp(`\\b(?:${BANNED_FONTS.join('|')})\\b`), 'banned font family'],
];

function checkStyle(file, text, offsetLine = 0) {
  let inFontFace = false;
  text.split('\n').forEach((line, i) => {
    if (/@font-face\s*\{/.test(line)) inFontFace = true;
    const allowedFace = inFontFace && FONT_FACE_FAMILY.test(line.trim());
    for (const rule of STYLE_RULES) {
      if (rule === FONT_FAMILY_RULE && allowedFace) continue;
      if (rule[0].test(line)) report(file, offsetLine + i + 1, rule[1]);
    }
    if (inFontFace && line.includes('}')) inFontFace = false;
  });
}

// Lines of the file that are styles: whole .css files, <style> blocks and style="" attributes in .astro,
// and style objects in .tsx (checked per line).
for (const file of walk(join(root, 'src'), (p) => /\.(css|astro|tsx|jsx)$/.test(p))) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.css')) {
    checkStyle(file, text);
    continue;
  }
  for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    checkStyle(file, m[1], text.slice(0, m.index).split('\n').length - 1);
  }
  text.split('\n').forEach((line, i) => {
    const attr = line.match(/style=["'{]([^"'}]*)/);
    if (attr) checkStyle(file, attr[1], i);
    if (
      /\.(tsx|jsx)$/.test(file) &&
      /(?:color|background|border|fill|stroke)\w*\s*:\s*['"]#[0-9a-fA-F]{3,8}['"]/.test(line)
    ) {
      report(file, i + 1, 'literal colour: use a colour token');
    }
  });
}

// No emoji in content or UI strings. Typographic arrows and ©®™ are allowed.
const isEmoji = (ch) => /\p{Extended_Pictographic}/u.test(ch) && !/[←-⇿©®™]/.test(ch);
const textFiles = [
  ...walk(join(root, 'src/content'), (p) => /\.mdx?$/.test(p)),
  ...walk(join(root, 'src'), (p) => /\.(astro|ts|tsx)$/.test(p)),
];
for (const file of textFiles) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if ([...line].some(isEmoji))
        report(file, i + 1, 'emoji are not allowed (design-system/README.md, Content fundamentals)');
    });
}

if (errors.length) {
  console.error('Design system violations (see design-system/README.md):\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('Design system OK');
