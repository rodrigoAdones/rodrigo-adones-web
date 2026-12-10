// Driver: the only layer that knows how to talk to the system (a browser).
// If the way the site is served changes, only this file changes.
import type { Page } from '@playwright/test';

export class BrowserDriver {
  constructor(private readonly page: Page) {}

  async open(path: string): Promise<number | null> {
    const response = await this.page.goto(path);
    return response?.status() ?? null;
  }

  async documentLang(): Promise<string | null> {
    return this.page.locator('html').getAttribute('lang');
  }

  async textOf(testId: string): Promise<string> {
    return (await this.page.getByTestId(testId).first().textContent())?.trim() ?? '';
  }

  async textsOf(testId: string): Promise<string[]> {
    return (await this.page.getByTestId(testId).allTextContents()).map((s) => s.trim());
  }

  async hrefOf(testId: string): Promise<string | null> {
    return this.page.getByTestId(testId).first().getAttribute('href');
  }

  async click(testId: string): Promise<void> {
    await this.page.getByTestId(testId).first().click();
  }

  async heading(): Promise<string> {
    return (await this.page.locator('h1').first().textContent())?.trim() ?? '';
  }

  currentPath(): string {
    return new URL(this.page.url()).pathname;
  }
}
