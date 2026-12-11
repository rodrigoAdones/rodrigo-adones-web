# 0002. Monochrome, class-based code highlighting

Date: 2026-12-10 · Status: proposed

## Context

`design-system/README.md` (Code) requires monochrome syntax colouring: keywords in `ink` at weight 500, identifiers and strings in `ink`, comments in `ink-muted` italic. It also requires a `label` above every block naming the language, and colours that come only from the tokens in `tokens.css`, in both themes (F-002, AC-002-14, AC-002-17).

Astro 7.4 highlights Markdown code with Shiki by default (`github-dark` theme). Shiki writes inline `style="color:#…"` on every token and `style="background-color:…;color:…; overflow-x: auto;"` on the `<pre>`. Inline hex colours cannot follow the active theme, they bring hues other than `ink`, and one of them may be close enough to `signal` to spend the red budget. Astro passes `markdown.shikiConfig.theme` (a bundled name or a theme object) and `markdown.shikiConfig.transformers` (Shiki transformers) to its highlighter. With the default Sätteri processor, the highlighted node replaces the original `<pre>`. Astro's own transformer runs first and also adds `data-language` to the `<pre>`.

## Decision

Keep Shiki, which is already in the build, and set two options in `astro.config.mjs`:

1. `markdown.shikiConfig.theme`: a project theme object (`src/lib/code.ts`) with no colours. It only marks token kinds through font style: keyword scopes (`keyword`, `storage.type`, `storage.modifier`) are bold, `keyword.operator` and punctuation are reset to normal, and `comment` scopes are italic.
2. `markdown.shikiConfig.transformers`: one project transformer (`src/lib/code.ts`) that
   - removes every inline `style` from the `<pre>` and the token spans;
   - turns the token's font-style flag into a class (`code-keyword`, `code-comment`). Other tokens get no class and inherit `ink`;
   - adds the `code` type-style class from `tokens.css` to the `<pre>`;
   - wraps the `<pre>` in `<figure class="code-block">`, with a `<figcaption class="label">` before it that holds the fence language. No caption is added for `plaintext` or for a fence without a language.

Every visual value then lives in site CSS that uses only tokens (`.code-keyword { font-weight: 500 }`, `.code-comment { color: var(--ink-muted); font-style: italic }`, the block on `var(--paper-raised)`, and so on), so both themes work with no extra code.

## Alternatives considered

- **Shiki's `css-variables` theme:** it still writes inline styles (`style="color:var(--astro-code-token-keyword)"`). It has no font weight or style. It puts operators such as `=` in the keyword colour. It would also need a second set of custom properties that look like tokens.
- **Prism (`syntaxHighlight: 'prism'`):** the output is class-based (`token keyword`), but it adds a dependency (`@astrojs/prism`) and an older grammar set. Astro treats it as the secondary path, and it would still need a plugin for the label.
- **`@shikijs/transformers` `transformerStyleToClass`:** it adds a dependency and generates hashed class names from the colours. Those names do not mean "keyword" or "comment", so styling them by token would be guesswork.
- **`syntaxHighlight: false`:** no inline styles, but also no token kinds, so keywords and comments cannot be told apart.
- **Highlighting in the browser:** it needs JavaScript, delays rendering and adds a dependency. It also breaks the no-JS behaviour.
- **A Sätteri `hastPlugins` entry for the label (`ctx.wrapNode`):** a valid fallback if a Shiki `root` hook cannot replace the `<pre>` with a `<figure>` under Sätteri. It is still a change inside `astro.config.mjs` only.

## Consequences

- Code blocks contain no inline styles and no literal colours, follow the active theme through CSS, and never use `signal`.
- The project owns a small theme and transformer, covered by unit and mutation tests. A Shiki upgrade that changes the transformer hooks breaks those tests, not production silently.
- `shiki` is added as a devDependency, pinned to the exact version Astro resolves, for types and for a unit test that runs the real highlighter. Upgrading Astro means bumping it as well.
- Highlighting a single line in `signal` (README) and file names in labels are not covered. Both can be added later in the same transformer.
- To reverse: remove the `markdown` block from `astro.config.mjs` and delete `src/lib/code.ts` and its tests. Astro goes back to inline `github-dark` colours, and the `.code-block` CSS stops matching anything.
