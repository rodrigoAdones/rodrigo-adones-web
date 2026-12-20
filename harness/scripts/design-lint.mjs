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
const BANNED_FONTS = ['Inter', 'Roboto', 'Poppins', 'Space Grotesk', 'Montserrat', 'Orbitron'];
// The only literal family names allowed, and only as the `font-family` descriptor of an @font-face rule.
const SELF_HOSTED_FAMILIES = ['Chakra Petch', 'IBM Plex Sans', 'IBM Plex Mono'];

const STYLE_RULES = [
  [/#[0-9a-fA-F]{3,8}\b/, 'literal colour: use a colour token, e.g. var(--ink)'],
  [/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/, 'literal colour function: use a colour token'],
  [/\b(?:linear|radial|conic)-gradient\(/, 'gradients are not part of the design system'],
  [
    /\b(?:box|text)-shadow\s*:(?!\s*none\b)/,
    'shadows are not part of the design system: separate with a hairline rule',
  ],
  [
    /border-radius\s*:(?!\s*(?:0\b|var\(--radius-(?:0|full)\)))/,
    'radius must be 0, var(--radius-0) or var(--radius-full): corners are square or chamfered',
  ],
  [new RegExp(`\\b(?:${BANNED_FONTS.join('|')})\\b`), 'banned font family'],
];

// Replaces comments with spaces (keeping newlines), so line numbers stay correct and nothing inside a
// comment can open or close a block. Comment-like text inside a string is left alone; `\` escapes are honoured.
function stripComments(css) {
  let out = '';
  let quote = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < css.length) out += css[++i];
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
    } else if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      const comment = css.slice(i, end < 0 ? css.length : end + 2);
      out += comment.replace(/[^\n]/g, ' ');
      i += comment.length - 1;
    } else out += ch;
  }
  return out;
}

// Walks the CSS and yields every declaration with its line and whether its parent block is @font-face.
function* declarations(css) {
  const stack = [];
  let start = 0;
  let line = 1;
  let startLine = 1;
  let quote = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '\n') line++;
    if (quote) {
      if (ch === '\\' && i + 1 < css.length) {
        if (css[++i] === '\n') line++; // skip the escaped character, whatever it is
      } else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{' || ch === '}' || ch === ';') {
      const text = css.slice(start, i);
      const trimmed = text.trim();
      if (ch === '{') {
        stack.push(/^@font-face$/i.test(trimmed));
      } else if (trimmed && stack.length >= 0) {
        const leading = text.slice(0, text.length - text.trimStart().length);
        yield {
          text: trimmed,
          line: startLine + (leading.match(/\n/g)?.length ?? 0),
          inFontFace: stack.at(-1) === true,
        };
      }
      if (ch === '}') stack.pop();
      start = i + 1;
      startLine = line;
    }
  }
  const tail = css.slice(start).trim();
  if (tail) yield { text: tail, line: startLine, inFontFace: stack.at(-1) === true };
}

function checkFontFamilies(file, css, offsetLine) {
  for (const decl of declarations(stripComments(css))) {
    const m = decl.text.match(/^font-family\s*:\s*([\s\S]*)$/i);
    if (!m) continue;
    const value = m[1].replace(/\s*!important\s*$/i, '').trim();
    if (/^(?:var\(--font-(?:display|sans|mono)\)|inherit)$/.test(value)) continue;
    const literal = value.match(/^(['"])(.+)\1$/);
    if (decl.inFontFace && literal && SELF_HOSTED_FAMILIES.includes(literal[2])) continue;
    report(
      file,
      offsetLine + decl.line,
      decl.inFontFace
        ? `@font-face family must be exactly one of: ${SELF_HOSTED_FAMILIES.map((f) => `"${f}"`).join(', ')}`
        : 'font-family must be var(--font-display), var(--font-sans) or var(--font-mono)',
    );
  }
}

function checkStyle(file, text, offsetLine = 0) {
  text.split('\n').forEach((line, i) => {
    for (const [re, msg] of STYLE_RULES) if (re.test(line)) report(file, offsetLine + i + 1, msg);
  });
  checkFontFamilies(file, text, offsetLine);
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
