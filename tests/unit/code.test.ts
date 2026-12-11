import { describe, expect, it } from 'vitest';
import { createHighlighter } from 'shiki';
import {
  NO_LANGUAGE,
  codeLabel,
  codeTheme,
  codeTransformer,
  tokenClass,
  unlabelledFencePlugin,
} from '../../src/lib/code';

describe('tokenClass', () => {
  it('maps bold to keyword and italic to comment', () => {
    expect(tokenClass(2)).toBe('code-keyword');
    expect(tokenClass(1)).toBe('code-comment');
  });

  it('gives bold priority when both flags are set', () => {
    expect(tokenClass(3)).toBe('code-keyword');
  });

  it('gives no class to plain, unset or other styles', () => {
    expect(tokenClass(0)).toBeNull();
    expect(tokenClass(-1)).toBeNull();
    expect(tokenClass(undefined)).toBeNull();
    expect(tokenClass(4)).toBeNull();
    expect(tokenClass(8)).toBeNull();
  });
});

describe('codeLabel', () => {
  it('names the language as written in the fence', () => {
    expect(codeLabel('ts')).toBe('ts');
    expect(codeLabel('yaml')).toBe('yaml');
    expect(codeLabel('Bash')).toBe('Bash');
    expect(codeLabel(' ts ')).toBe('ts');
  });

  it('labels explicit plain-text fences with the name as written', () => {
    for (const lang of ['text', 'txt', 'plaintext', 'PlainText']) expect(codeLabel(lang), lang).toBe(lang);
  });

  it('has no label for a fence with no language', () => {
    for (const lang of [NO_LANGUAGE, '', '  ', undefined]) expect(codeLabel(lang), String(lang)).toBeNull();
  });
});

describe('unlabelledFencePlugin', () => {
  const run = (lang: string | null | undefined) => {
    const calls: unknown[][] = [];
    unlabelledFencePlugin.code({ lang }, { setField: (...args) => void calls.push(args) });
    return calls;
  };

  it('gives a fence with no language the no-language alias', () => {
    for (const lang of [undefined, null, '', '  ']) {
      expect(run(lang), String(lang)).toEqual([[{ lang }, 'lang', NO_LANGUAGE]]);
    }
  });

  it('leaves a fence with a language alone', () => {
    for (const lang of ['ts', 'plaintext', 'text']) expect(run(lang), lang).toEqual([]);
  });
});

type El = Parameters<NonNullable<ReturnType<typeof codeTransformer>['pre']>>[0];

const element = (tagName: string, properties: Record<string, unknown> = {}, children: unknown[] = []) =>
  ({ type: 'element', tagName, properties, children }) as unknown as El;

describe('codeTransformer hooks', () => {
  const transformer = codeTransformer();
  const context = (lang: string) => ({ options: { lang } }) as never;

  it('strips the inline style from the pre and adds the code class, keeping the rest', () => {
    const pre = element('pre', {
      class: 'astro-code monochrome',
      style: 'background-color:#fff; overflow-x: auto;',
      tabindex: '0',
      dataLanguage: 'ts',
    });
    transformer.pre!.call(context('ts'), pre);
    expect(pre.properties).toEqual({ class: 'astro-code monochrome code', tabindex: '0', dataLanguage: 'ts' });
  });

  it('adds the code class to a pre that has none, from a string or a list', () => {
    const bare = element('pre');
    transformer.pre!.call(context('ts'), bare);
    expect(bare.properties.class).toBe('code');
    const list = element('pre', { class: ['a', 'b'] });
    transformer.pre!.call(context('ts'), list);
    expect(list.properties.class).toBe('a b code');
  });

  it('strips the style of every token and classes keywords and comments only', () => {
    const run = (fontStyle: number | undefined) => {
      const span = element('span', { style: 'color:#abc' });
      transformer.span!.call(context('ts'), span, 1, 0, element('span'), { content: 'x', offset: 0, fontStyle });
      return span.properties;
    };
    expect(run(2)).toEqual({ class: 'code-keyword' });
    expect(run(1)).toEqual({ class: 'code-comment' });
    expect(run(0)).toEqual({});
    expect(run(undefined)).toEqual({});
  });

  it('wraps the pre in a figure with a label naming the language', () => {
    const pre = element('pre');
    const root = { type: 'root', children: [pre] };
    transformer.root!.call(context('ts'), root as never);
    expect(root.children).toEqual([
      {
        type: 'element',
        tagName: 'figure',
        properties: { class: 'code-block', dataTestid: 'code-block' },
        children: [
          {
            type: 'element',
            tagName: 'figcaption',
            properties: { class: 'label code-label', dataTestid: 'code-label' },
            children: [{ type: 'text', value: 'ts' }],
          },
          pre,
        ],
      },
    ]);
  });

  it('labels a plaintext block like any other', () => {
    const pre = element('pre');
    const root = { type: 'root', children: [pre] };
    transformer.root!.call(context('plaintext'), root as never);
    const [figure] = root.children as unknown as { tagName: string; children: { children?: unknown[] }[] }[];
    expect(figure.tagName).toBe('figure');
    expect(figure.children).toHaveLength(2);
    expect(figure.children[0].children).toEqual([{ type: 'text', value: 'plaintext' }]);
  });

  it('wraps a block with no language without a label', () => {
    const pre = element('pre');
    const root = { type: 'root', children: [pre] };
    transformer.root!.call(context(NO_LANGUAGE), root as never);
    const [figure] = root.children as unknown as { tagName: string; children: unknown[] }[];
    expect(figure.tagName).toBe('figure');
    expect(figure.children).toEqual([pre]);
  });

  it('reports the no-language alias as plaintext in data-language', () => {
    const pre = element('pre', { dataLanguage: NO_LANGUAGE });
    transformer.pre!.call(context(NO_LANGUAGE), pre);
    expect(pre.properties.dataLanguage).toBe('plaintext');
    const ts = element('pre', { dataLanguage: 'ts' });
    transformer.pre!.call(context('ts'), ts);
    expect(ts.properties.dataLanguage).toBe('ts');
  });

  it('leaves a root without a pre alone', () => {
    const empty = { type: 'root', children: [] as unknown[] };
    transformer.root!.call(context('ts'), empty as never);
    expect(empty.children).toEqual([]);
    const text = { type: 'root', children: [{ type: 'text', value: 'x' }] };
    transformer.root!.call(context('ts'), text as never);
    expect(text.children).toEqual([{ type: 'text', value: 'x' }]);
  });
});

describe('the real Shiki highlighter with the project theme and transformer', () => {
  const snippet = ['// Lead time in days', 'const leadTime = 4;', "const unit = 'days';"].join('\n');

  async function render(lang: string, code: string) {
    const highlighter = await createHighlighter({
      themes: [codeTheme],
      langs: [lang === NO_LANGUAGE ? 'plaintext' : lang],
      langAlias: { [NO_LANGUAGE]: 'plaintext' },
    });
    return highlighter.codeToHtml(code, { lang, theme: 'monochrome', transformers: [codeTransformer()] });
  }

  it('writes no inline style anywhere', async () => {
    const html = await render('ts', snippet);
    expect(html).not.toContain('style=');
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('marks const as keyword, the comment as comment, and nothing else', async () => {
    const html = await render('ts', snippet);
    expect(html).toContain('<figure class="code-block" data-testid="code-block">');
    expect(html).toContain('<figcaption class="label code-label" data-testid="code-label">ts</figcaption>');
    expect(html.match(/<span class="code-keyword">const<\/span>/g)).toHaveLength(2);
    expect(html.match(/code-keyword/g)).toHaveLength(2);
    expect(html).toContain('<span class="code-comment">// Lead time in days</span>');
    expect(html.match(/code-comment/g)).toHaveLength(1);
    expect(html).not.toMatch(/<span class="code-\w+">=/);
    expect(html).not.toMatch(/class="code-\w+">[^<]*'days'/);
  });

  it('wraps explicit plain text with a label and a fence with no language without one', async () => {
    const text = await render('plaintext', 'lead time: from 9 to 4 days');
    expect(text).toContain('>plaintext</figcaption>');
    const bare = await render(NO_LANGUAGE, 'pnpm build');
    expect(bare).toContain('<figure class="code-block" data-testid="code-block"><pre');
    expect(bare).not.toContain('figcaption');
    expect(bare).not.toContain('style=');
  });
});
