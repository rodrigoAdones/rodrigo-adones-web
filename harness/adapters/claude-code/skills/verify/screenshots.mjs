// Serves the build under test, opens each path in both themes at desktop and mobile widths, saves a screenshot
// of each, and fails if a page does not load, logs an error, or does not apply the theme it was given.
// Usage: node .claude/skills/verify/screenshots.mjs / /blog/ /en/   (run `pnpm build` first)
// Output: reports/verify/*.png (reports/ is git-ignored). Uses CHROME_PATH when set, like `pnpm acceptance`.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4322; // not 4321, so a running `pnpm dev` or acceptance server is left alone
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = join(process.cwd(), 'reports', 'verify');
const THEMES = ['paper', 'ink'];
const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

const paths = process.argv.slice(2);
if (!paths.length) {
  console.error('Pass the paths to check, e.g. / /blog/ /en/');
  process.exit(1);
}

async function waitForServer(server) {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error('astro preview exited; did you run `pnpm build`?');
    try {
      if ((await fetch(`${BASE}/`)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`astro preview did not answer on ${BASE} within 30 s`);
}

// The astro binary directly (pnpm exec does not pass on the kill signal), in its own process group so the whole
// server stops at the end. --ignore-lock, as in playwright.config.ts: run in the foreground even if another
// preview server holds the lock.
const server = spawn(
  join(process.cwd(), 'node_modules', '.bin', 'astro'),
  ['preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(PORT)],
  {
    env: { ...process.env, SITE_BUILD: 'under-test' },
    stdio: 'ignore',
    detached: true,
  },
);
const stopServer = () => {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    // already gone
  }
};

const problems = [];
let browser;
try {
  await waitForServer(server);
  mkdirSync(OUT, { recursive: true });
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const path of paths) {
    for (const theme of THEMES) {
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          colorScheme: theme === 'ink' ? 'dark' : 'light',
        });
        // Same storage key the site reads (src/lib/theme.ts), set before any page script runs.
        await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
        const page = await context.newPage();
        const label = `${path} ${theme} ${vp.name}`;
        page.on('console', (msg) => msg.type() === 'error' && problems.push(`${label}: console error: ${msg.text()}`));
        page.on('pageerror', (err) => problems.push(`${label}: page error: ${err.message}`));
        const response = await page.goto(`${BASE}${path}`, {
          waitUntil: 'networkidle',
        });
        if (!response || response.status() !== 200) problems.push(`${label}: HTTP ${response?.status() ?? 'none'}`);
        const applied = await page.evaluate(() => document.documentElement.dataset.theme);
        if (applied !== theme) problems.push(`${label}: data-theme is "${applied}", expected "${theme}"`);
        const slug = path.replace(/^\/|\/$/g, '').replace(/[^\w-]+/g, '_') || 'home';
        const file = join(OUT, `${slug}-${theme}-${vp.name}.png`);
        await page.screenshot({ path: file, fullPage: true });
        console.log(`saved ${file}`);
        await context.close();
      }
    }
  }
} catch (err) {
  problems.push(String(err?.message ?? err));
} finally {
  await browser?.close();
  stopServer();
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`\nAll ${paths.length * THEMES.length * VIEWPORTS.length} views loaded cleanly.`);
