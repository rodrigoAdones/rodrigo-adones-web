// Domain DSL: what a visitor does and sees, in business language.
// Acceptance tests use only this; never the driver or raw selectors.
import type { Page } from '@playwright/test';
import { BrowserDriver } from '../driver/browser';

type Lang = 'es' | 'en';

const PATHS: Record<Lang, { home: string; blog: string; about: string }> = {
  es: { home: '/', blog: '/blog/', about: '/sobre-mi/' },
  en: { home: '/en/', blog: '/en/blog/', about: '/en/about/' },
};

export class Site {
  private readonly driver: BrowserDriver;

  constructor(page: Page) {
    this.driver = new BrowserDriver(page);
  }

  async visitHome(lang: Lang) {
    await this.driver.open(PATHS[lang].home);
  }

  async visitBlog(lang: Lang) {
    await this.driver.open(PATHS[lang].blog);
  }

  async visitPost(lang: Lang, slug: string) {
    await this.driver.open(`${PATHS[lang].blog}${slug}/`);
  }

  async visitMissingPage(): Promise<number | null> {
    return this.driver.open('/esta-pagina-no-existe/');
  }

  async switchLanguage() {
    await this.driver.click('lang-switch');
  }

  pageLanguage() {
    return this.driver.documentLang();
  }

  title() {
    return this.driver.heading();
  }

  listedPostTitles() {
    return this.driver.textsOf('post-link');
  }

  blogLinkTarget() {
    return this.driver.hrefOf('blog-link');
  }

  notFoundMessage() {
    return this.driver.textOf('not-found');
  }

  currentPath() {
    return this.driver.currentPath();
  }
}
