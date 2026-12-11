// Driver: reads the hosting configuration the way wrangler itself does.
// `experimental_readRawConfig` parses wrangler.jsonc (comments and trailing commas allowed) and merges no defaults,
// so tests see exactly what the file declares.
import { experimental_readRawConfig } from 'wrangler';
import { resolve } from 'node:path';

export type RawEntry = unknown;

export interface RawHostingConfig {
  name: unknown;
  assets: { directory: unknown; not_found_handling: unknown } | null;
  hasMainScript: boolean;
  hasSingularRoute: boolean;
  // Entries of the top-level `routes`; empty when the key is absent.
  routes: RawEntry[];
}

// red-first runs the specs against a base worktree and exposes it as RED_FIRST_BASE_DIR; read its wrangler.jsonc, not the cwd's.
const CONFIG_PATH = resolve(process.env.RED_FIRST_BASE_DIR ?? process.cwd(), 'wrangler.jsonc');

export function readHostingConfig(): RawHostingConfig {
  const { rawConfig } = experimental_readRawConfig({ config: CONFIG_PATH });
  const raw = rawConfig as Record<string, unknown>;
  const assets = raw.assets;
  return {
    name: raw.name,
    assets:
      assets && typeof assets === 'object'
        ? {
            directory: (assets as Record<string, unknown>).directory,
            not_found_handling: (assets as Record<string, unknown>).not_found_handling,
          }
        : null,
    hasMainScript: 'main' in raw,
    hasSingularRoute: 'route' in raw,
    routes: Array.isArray(raw.routes) ? raw.routes : [],
  };
}
