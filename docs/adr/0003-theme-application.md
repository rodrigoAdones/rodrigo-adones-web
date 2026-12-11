# 0003. Theme application: CSS first, a stored override applied before first paint

Date: 2026-12-10 · Status: proposed

## Context

The site has two first-class themes, `paper` and `ink` (`design-system/README.md`, Color). `tokens.css` already follows the system through `@media (prefers-color-scheme: dark)` on `:root:not([data-theme="paper"])`, and an explicit `data-theme` on `<html>` wins. F-002 adds a two-state toggle (DECISION-2). The visitor's choice must be remembered on the device, applied on every page before anything is painted (AC-002-9), and work without JavaScript, where the site follows the system and shows no toggle (AC-002-19). The site is static (ADR 0001): no server can read a cookie and render the right theme.

## Decision

- **System theme: CSS only.** The site imports `tokens.css` render-blocking from `<head>`. While no choice is stored, `<html>` never gets a `data-theme` attribute, and the media query does all the work, including live system changes. `color-scheme` is `light dark` by default, and `light` or `dark` under an explicit `data-theme`.
- **Stored choice: `localStorage`, key `theme`, value `paper` or `ink`.** Any other value, or a read that throws, means "no choice". No cookies: a cookie would travel to the server for no purpose.
- **Applying it: a tiny classic inline script early in `<head>`**, before any `<body>` content. It reads the key inside `try/catch` and, only for a valid value, sets `data-theme` on `<html>`. It is synchronous and render-blocking by design, does nothing else, and has no imports.
- **Toggle: a native `<button aria-pressed>` with a bundled module script** that imports the pure, unit-tested logic in `src/lib/theme.ts` and `src/lib/theme-toggle.ts`. Clicking it sets `data-theme` to the other theme and tries to store it. A write that throws is ignored, so the switch still works on that page. While no explicit theme is set, a `matchMedia` listener keeps `aria-pressed` in sync with the system.
- **Without JavaScript the toggle is not shown** because of a `<noscript><style>` rule in `<head>`. The button is in the HTML from the start, so it never pops in after load and moves the header.

## Alternatives considered

- **Cookie + server rendering:** this needs SSR, which ADR 0001 rejects, and it sends data to the server.
- **Theme chosen entirely by JavaScript:** it fails without JavaScript, and it paints the wrong theme first while the script loads.
- **Setting `data-theme` from the system on every load:** it breaks AC-002-9 (no attribute while following the system), and it stops CSS from following live system changes.
- **A React island for the toggle:** it hydrates late, and React is not needed for one button.
- **The `hidden` attribute on the toggle, removed by script (the analyst's ASSUMPTION-2):** without JavaScript the result is the same, but a deferred module would make the button appear after first paint. On narrow screens, where the header wraps, that would shift the content.
- **A third "follow the system" state:** the owner rejected it (DECISION-2).

## Consequences

- Visitors with no stored choice get the right theme from CSS alone, with or without JavaScript. Visitors with a stored choice get it before first paint.
- The key `theme` and the values `paper` and `ink` become a compatibility promise to devices that have already stored a choice. A later change must either keep reading them or ignore them safely. Ignoring them is the current behaviour for unknown values.
- The inline head script repeats in one line the validation rule that `src/lib/theme.ts` holds. Acceptance tests cover that line (AC-002-8, AC-002-9, AC-002-11).
- A future Content Security Policy must allow this inline script by hash.
- To reverse: remove the head script, the `<noscript>` rule and the toggle. The site then follows the system through `tokens.css` alone. A stale `theme` entry left on a device has no effect without the script, and the site never reads it from anywhere else.
