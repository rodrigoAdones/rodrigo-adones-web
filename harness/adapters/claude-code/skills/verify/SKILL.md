---
name: verify
description: See a change working in the built site, in both themes (paper and ink) and at desktop and mobile widths, before saying it is done. Use after any change to src/, public/, styles or content that a visitor would see, and before moving a feature to review.
---

# Verify a change in the real site

Tests say the behavior is right; this says the pages a visitor sees are right. Run it for every change a visitor would see. It needs no screen, no secrets and no network beyond localhost.

## Steps

1. Build the three variants (production, under test, empty):

   ```sh
   pnpm build
   ```

2. Pick the paths the change touches, in both languages when the page exists in both (Spanish without a prefix, English under `/en/`). For a post, take one from the blog index rather than naming a real post in anything you commit. Then run:

   ```sh
   node .claude/skills/verify/screenshots.mjs / /en/ /blog/ /en/blog/
   ```

   It serves the build under test on port 4322, opens each path in `paper` and `ink` at 1280 px and 390 px, saves full-page screenshots to `reports/verify/`, and exits 1 if a page is not HTTP 200, logs an error, or does not apply the theme it was given. With an installed Chrome: `CHROME_PATH=/path/to/chrome node .claude/skills/verify/screenshots.mjs …`.

3. Open the screenshots for the changed parts and check them against `design-system/README.md`:
   - One `signal` red element per view (links in running text exempt).
   - Hairline rules, not boxes, cards, shadows or gradients.
   - Text is readable in both themes; nothing disappears in `ink`.
   - Nothing overflows or overlaps at 390 px.

4. Try one thing that should fail or look wrong if the change were broken: the other language, a page with no posts, a long title, the theme toggled. Say what you tried.

5. Report what you checked: the command, its last line, and the screenshot paths you looked at. If something is off, fix it and run again; do not report a change as done on screenshots you did not open.

## Limits

- This checks the build under test (real posts plus fixtures), not production.
- Screenshots are evidence for the person; they are not committed and are not a visual regression test.
