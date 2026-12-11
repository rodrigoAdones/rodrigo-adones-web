import type { ShikiTransformer, ThemeRegistrationRaw } from 'shiki';

// Monochrome, class-based code highlighting (ADR 0002). The theme has no colours: it only marks token
// kinds through font style, and the transformer turns that into classes that site CSS styles with tokens.

type HastRoot = Parameters<NonNullable<ShikiTransformer['root']>>[0];
type HastElement = Parameters<NonNullable<ShikiTransformer['pre']>>[0];

export const codeTheme: ThemeRegistrationRaw = {
  name: 'monochrome',
  type: 'light',
  settings: [
    // Keywords are bold; their operators and punctuation go back to normal.
    { scope: ['keyword', 'storage.type', 'storage.modifier'], settings: { fontStyle: 'bold' } },
    { scope: ['keyword.operator', 'punctuation'], settings: { fontStyle: '' } },
    // Comments are italic, including the punctuation that opens them.
    { scope: ['comment', 'comment punctuation'], settings: { fontStyle: 'italic' } },
  ],
};

// Shiki font style flags (the vscode-textmate FontStyle bit set). -1 means "not set".
const ITALIC = 1;
const BOLD = 2;

export type TokenClass = 'code-keyword' | 'code-comment';

export function tokenClass(fontStyle: number | undefined): TokenClass | null {
  if (fontStyle === undefined || fontStyle <= 0) return null;
  if ((fontStyle & BOLD) !== 0) return 'code-keyword';
  if ((fontStyle & ITALIC) !== 0) return 'code-comment';
  return null;
}

// Markdown gives a fence with no identifier and a fence written `plaintext` the same language, so a Markdown
// plugin (below) marks the first one through the fence's meta string. The marker contains a line break, which
// an author cannot write in a fence's info line, so no fence can collide with it (DECISION-15).
export const OMITTED_LANGUAGE_MARKER = 'omitted-language\n';

// The label above a block names its language as written in the fence, including `text`, `txt`, `plaintext`
// and `no-language`. A fence with no identifier has nothing to name (DECISION-10, DECISION-11).
export function codeLabel(lang?: string, meta?: string): string | null {
  const name = lang?.trim() ?? '';
  if (name === '' || meta === OMITTED_LANGUAGE_MARKER) return null;
  return name;
}

// The slice of Sätteri's Markdown (mdast) plugin API this needs, typed here so the logic is testable.
interface FenceNode {
  lang?: string | null;
}
interface FenceContext {
  setField(node: FenceNode, key: 'lang' | 'meta', value: string): void;
}

export const unlabelledFencePlugin = {
  name: 'unlabelled-fence',
  code(node: FenceNode, ctx: FenceContext): void {
    if (node.lang?.trim()) return;
    ctx.setField(node, 'lang', 'plaintext');
    ctx.setField(node, 'meta', OMITTED_LANGUAGE_MARKER);
  },
};

function addClass(node: HastElement, name: string): void {
  const current = node.properties.class;
  const list = Array.isArray(current) ? current.map(String) : typeof current === 'string' ? current.split(/\s+/) : [];
  node.properties.class = [...list.filter((c) => c !== ''), name].join(' ');
}

export function codeTransformer(): ShikiTransformer {
  return {
    name: 'monochrome-code',
    // Runs after Astro's own transformer, which adds `style="…overflow-x: auto"` to the <pre>.
    pre(node) {
      delete node.properties.style;
      addClass(node, 'code');
    },
    span(node, _line, _col, _lineElement, token) {
      delete node.properties.style;
      const name = tokenClass(token.fontStyle);
      if (name) addClass(node, name);
    },
    root(root: HastRoot) {
      const pre = root.children[0];
      if (!pre || pre.type !== 'element') return;
      const meta = this.options.meta as { __raw?: string } | undefined;
      const label = codeLabel(this.options.lang, meta?.__raw);
      const caption: HastElement[] =
        label === null
          ? []
          : [
              {
                type: 'element',
                tagName: 'figcaption',
                properties: { class: 'label code-label', dataTestid: 'code-label' },
                children: [{ type: 'text', value: label }],
              },
            ];
      root.children = [
        {
          type: 'element',
          tagName: 'figure',
          properties: { class: 'code-block', dataTestid: 'code-block' },
          children: [...caption, pre],
        },
      ];
    },
  };
}
