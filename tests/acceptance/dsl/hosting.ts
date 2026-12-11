// Domain DSL: where the site is published, as the repository declares it (wrangler.jsonc).
import { readHostingConfig, type RawEntry } from '../driver/wrangler';

export interface DeclaredRoute {
  // The entry's pattern (a bare string entry is its own pattern); undefined when it has none.
  pattern: unknown;
  customDomain: unknown;
  hasZoneId: boolean;
  hasZoneName: boolean;
  hasEnabled: boolean;
  // Every string the entry holds, wherever it is.
  strings: string[];
}

export interface WorkerConfiguration {
  name: unknown;
  assetsDirectory: unknown;
  notFoundHandling: unknown;
  hasMainScript: boolean;
}

const asRecord = (entry: RawEntry): Record<string, unknown> =>
  entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {};

const stringsIn = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(stringsIn)
      : [];

export class Hosting {
  private readonly config = readHostingConfig();

  // The entries of `routes`, in file order.
  declaredRoutes(): DeclaredRoute[] {
    return this.config.routes.map((entry) => {
      const e = asRecord(entry);
      return {
        pattern: typeof entry === 'string' ? entry : e.pattern,
        customDomain: e.custom_domain,
        hasZoneId: 'zone_id' in e,
        hasZoneName: 'zone_name' in e,
        hasEnabled: 'enabled' in e,
        strings: stringsIn(entry),
      };
    });
  }

  // Whether the file has a singular `route` key.
  declaresSingularRoute() {
    return this.config.hasSingularRoute;
  }

  // The patterns of the routes declared as custom domains (custom_domain is true).
  customDomains(): string[] {
    return this.declaredRoutes()
      .filter((r) => r.customDomain === true && typeof r.pattern === 'string')
      .map((r) => r.pattern as string);
  }

  workerConfiguration(): WorkerConfiguration {
    return {
      name: this.config.name,
      assetsDirectory: this.config.assets?.directory,
      notFoundHandling: this.config.assets?.not_found_handling,
      hasMainScript: this.config.hasMainScript,
    };
  }
}
