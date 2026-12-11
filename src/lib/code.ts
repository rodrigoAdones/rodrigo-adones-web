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

// Astro replaces a language Shiki does not know with `plaintext` before the transformer runs, and Markdown
// gives a fence with no identifier the same language as one written `plaintext`. So the Markdown plugin below
// records the fence identifier as the author wrote it in the first line of the meta string, ahead of the
// author's own meta. The line break ends that header and cannot occur in a fence's info line, and the plugin
// overwrites the meta of every fence, so nothing an author writes can forge or alter the header (DECISION-15).
export function encodeFenceMeta(lang: string | null | undefined, meta: string | null | undefined): string {
  return `${lang?.trim() ?? ''}\n${meta ?? ''}`;
}

// The identifier recorded by the plugin: '' for a fence with no identifier, undefined when the meta string
// carries no header (the plugin did not run).
export function fenceIdentifier(rawMeta: string | undefined): string | undefined {
  if (rawMeta === undefined) return undefined;
  const end = rawMeta.indexOf('\n');
  return end === -1 ? undefined : rawMeta.slice(0, end);
}

// The label above a block names its language as written in the fence, including `text`, `txt`, `plaintext`
// and `no-language`. A fence with no identifier has nothing to name (DECISION-10, DECISION-11).
export function codeLabel(identifier?: string): string | null {
  const name = identifier?.trim() ?? '';
  return name === '' ? null : name;
}

// The slice of Sätteri's Markdown (mdast) plugin API this needs, typed here so the logic is testable.
interface FenceNode {
  lang?: string | null;
  meta?: string | null;
}
interface FenceContext {
  setField(node: FenceNode, key: 'lang' | 'meta', value: string): void;
}

// Languages Astro never sends to Shiki (its `defaultExcludeLanguages`, which `excludeLangs` cannot override):
// their fences would skip the transformer and render as a bare <pre>. The plugin highlights them as plain text
// instead, and the header keeps the identifier as written for the label. The end-to-end tests render each one.
export const HIGHLIGHT_BYPASS_LANGUAGES = ['math'];

export const unlabelledFencePlugin = {
  name: 'unlabelled-fence',
  code(node: FenceNode, ctx: FenceContext): void {
    ctx.setField(node, 'meta', encodeFenceMeta(node.lang, node.meta));
    // The highlighter needs some language for a fence that has none, and must not skip one that bypasses it.
    const lang = node.lang?.trim() ?? '';
    if (lang === '' || HIGHLIGHT_BYPASS_LANGUAGES.includes(lang.toLowerCase())) ctx.setField(node, 'lang', 'plaintext');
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
      const label = codeLabel(fenceIdentifier(meta?.__raw) ?? this.options.lang);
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

// What astro.config.mjs passes to `markdown.shikiConfig`, exported so tests run the same configuration.
export const codeShikiConfig = { theme: codeTheme, transformers: [codeTransformer()] };
