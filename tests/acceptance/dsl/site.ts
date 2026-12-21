// Domain DSL: what a visitor does and sees, in business language.
// Acceptance tests use only this; never the driver or raw selectors.
import { chromium, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  BrowserDriver,
  type ColourScheme,
  type HomeSnapshot,
  type PixelPoint,
  type ToggleAudit,
  type ToggleLook,
  type TogglePlacement,
} from '../driver/browser';
import { palette, type Palette, type Theme } from './palette';
import { blogPath, expectedPostPath, publishedPosts, type Post } from './content';
import { emptyBuildExists, EMPTY_SITE_ORIGIN, serveEmptyBuild } from '../driver/empty-site';

export { palette };
export type { Palette, Theme, ColourScheme, HomeSnapshot, PixelPoint, ToggleAudit, ToggleLook, TogglePlacement };

type Lang = 'es' | 'en';

const PATHS: Record<Lang, { home: string; blog: string; about: string }> = {
  es: { home: '/', blog: '/blog/', about: '/sobre-mi/' },
  en: { home: '/en/', blog: '/en/blog/', about: '/en/about/' },
};

const THEME_KEY = 'theme';

export interface View {
  name: string;
  lang: Lang;
  kind: 'page' | 'post' | 'not-found';
  // null opens the missing route, or (with firstListedPostOf) the post the index lists first.
  path: string | null;
  // Opens the first post listed on the blog index of this language.
  firstListedPostOf?: Lang;
  // Link target of the navigation item styled as the current section, if any (on a post this is Blog).
  currentNavTarget: string | null;
}

const FIXED_VIEWS: View[] = [
  { name: 'home (es)', lang: 'es', kind: 'page', path: '/', currentNavTarget: '/' },
  { name: 'about (es)', lang: 'es', kind: 'page', path: '/sobre-mi/', currentNavTarget: '/sobre-mi/' },
  { name: 'blog (es)', lang: 'es', kind: 'page', path: '/blog/', currentNavTarget: '/blog/' },
  { name: 'home (en)', lang: 'en', kind: 'page', path: '/en/', currentNavTarget: '/en/' },
  { name: 'about (en)', lang: 'en', kind: 'page', path: '/en/about/', currentNavTarget: '/en/about/' },
  { name: 'blog (en)', lang: 'en', kind: 'page', path: '/en/blog/', currentNavTarget: '/en/blog/' },
  { name: 'not-found', lang: 'es', kind: 'not-found', path: null, currentNavTarget: null },
];

const postView = (post: Post): View => ({
  name: `${post.lang}:${post.slug}`,
  lang: post.lang,
  kind: 'post',
  path: post.path,
  currentNavTarget: blogPath(post.lang),
});

// Every published post in the content catalogue (R1, R6): the real posts and the published fixtures.
// AC-001-3 proves the blog indexes list exactly these paths, so this is the list of posts a visitor can reach.
export const PUBLISHED_POST_VIEWS: View[] = publishedPosts().map(postView);

// "Every view" of F-002: the fixed pages, every published post, and the not-found page.
export const EVERY_VIEW: View[] = [
  ...FIXED_VIEWS.filter((v) => v.kind === 'page' && v.lang === 'es'),
  ...PUBLISHED_POST_VIEWS.filter((v) => v.lang === 'es'),
  ...FIXED_VIEWS.filter((v) => v.kind === 'page' && v.lang === 'en'),
  ...PUBLISHED_POST_VIEWS.filter((v) => v.lang === 'en'),
  ...FIXED_VIEWS.filter((v) => v.kind === 'not-found'),
];

// Where a check needs only a post page: the post the blog index of this language lists first.
const FIRST_LISTED_POST_VIEWS: View[] = (['es', 'en'] as const).map((lang) => ({
  name: `first listed post (${lang})`,
  lang,
  kind: 'post',
  path: null,
  firstListedPostOf: lang,
  currentNavTarget: blogPath(lang),
}));

export function viewNamed(name: string): View {
  const view = [...EVERY_VIEW, ...FIRST_LISTED_POST_VIEWS].find((v) => v.name === name);
  if (!view) throw new Error(`Unknown view: ${name}`);
  return view;
}

// The kicker of each home page, as rendered (uppercase through the label style), and whether a view is a home page.
export const HOME_KICKERS: Record<Lang, string> = {
  es: 'ENGINEERING · PLATAFORMA · DELIVERY',
  en: 'ENGINEERING · PLATFORM · DELIVERY',
};
export const isHomeView = (view: View) => view.kind === 'page' && (view.path === '/' || view.path === '/en/');

export type TextKind =
  'body paragraph' | 'post title' | 'page title' | 'section heading' | 'kicker' | 'navigation item';

export type FontSystem = 'Chakra Petch' | 'IBM Plex Sans' | 'IBM Plex Mono';

export class Site {
  private readonly driver: BrowserDriver;
  private context: BrowserContext | null = null;
  private profileDir: string | null = null;

  constructor(page: Page) {
    this.driver = new BrowserDriver(page);
  }

  // A visitor in a brand new browser profile (empty storage and cache), optionally without JavaScript.
  static async freshVisitor(browser: Browser, baseURL: string, options: { javaScript: boolean }): Promise<Site> {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: options.javaScript });
    const site = new Site(await context.newPage());
    site.context = context;
    return site;
  }

  // A visitor with a brand new profile that records browsing history, which Chrome needs to style visited
  // links. Plain test contexts never do, so this one is launched with its own profile directory.
  static async freshVisitorWithHistory(baseURL: string): Promise<Site> {
    const profileDir = mkdtempSync(join(tmpdir(), 'visitor-'));
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL,
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chromium' }),
    });
    const site = new Site(await context.newPage());
    site.context = context;
    site.profileDir = profileDir;
    return site;
  }

  // True when the build that holds no published post has been made.
  static emptyBuildExists() {
    return emptyBuildExists();
  }

  // A visitor of the build that holds no published post, which is rendered from its files without a server.
  static async emptyBuildVisitor(browser: Browser): Promise<Site> {
    const context = await browser.newContext({ baseURL: EMPTY_SITE_ORIGIN });
    await serveEmptyBuild(context);
    const site = new Site(await context.newPage());
    site.context = context;
    return site;
  }

  async leave() {
    await this.context?.close();
    if (this.profileDir) rmSync(this.profileDir, { recursive: true, force: true });
  }

  // ---- visiting -----------------------------------------------------------------------------

  async visitHome(lang: Lang) {
    await this.driver.open(PATHS[lang].home);
  }

  async visitBlog(lang: Lang) {
    await this.driver.open(PATHS[lang].blog);
  }

  async visitAbout(lang: Lang) {
    await this.driver.open(PATHS[lang].about);
  }

  // A published post must answer; a visitor who lands on the not-found page has not seen the post.
  async visitPost(lang: Lang, slug: string): Promise<number | null> {
    const path = expectedPostPath(lang, slug);
    const status = await this.driver.open(path);
    expect(status, `${path} answers`).toBe(200);
    return status;
  }

  // Opens the post the blog index of this language lists at this position (0 is the first); returns its path.
  async visitListedPost(lang: Lang, position = 0): Promise<string> {
    await this.driver.open(PATHS[lang].blog);
    const paths = await this.driver.hrefsOf('post-link');
    expect(paths.length, `the ${lang} blog index lists no post to open`).toBeGreaterThan(position);
    expect(await this.driver.open(paths[position]), `${paths[position]} answers`).toBe(200);
    return paths[position];
  }

  async visitMissingPage(): Promise<number | null> {
    return this.driver.open('/esta-pagina-no-existe/');
  }

  async visitView(view: View) {
    if (view.firstListedPostOf) await this.visitListedPost(view.firstListedPostOf);
    else if (view.path === null) await this.visitMissingPage();
    else if (view.kind === 'post') await this.visitPost(view.lang, view.path!.split('/').filter(Boolean).pop()!);
    else await this.driver.open(view.path);
  }

  async visitPath(path: string): Promise<number | null> {
    return this.driver.open(path);
  }

  async reload() {
    await this.driver.reload();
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

  // The language switch's target, without following it.
  languageSwitchTarget() {
    return this.driver.hrefOf('lang-switch');
  }

  listedPostTitles() {
    return this.driver.textsOf('post-link');
  }

  blogLinkTarget() {
    return this.driver.hrefOf('blog-link');
  }

  // The home page's link to the blog, as rendered (uppercase by its label style).
  blogLinkText() {
    return this.driver.renderedTextOf('blog-link');
  }

  // The lede under the page title, or null when the page has none.
  async ledeText(): Promise<string | null> {
    return (await this.driver.elementCount('lede')) === 0 ? null : this.driver.renderedTextOf('lede');
  }

  // The document title shown in the browser tab.
  documentTitle() {
    return this.driver.documentTitle();
  }

  // The text of the main content, leaving out the site header and the post list.
  mainContentTextWithoutPostList() {
    return this.driver.mainTextWithoutPostList();
  }

  // The lede under the page title: its text, type, colour and position; null when the page has none.
  ledeLook() {
    return this.driver.ledeLook();
  }

  // How many links to the blog the page has, and whether the first comes after the post list.
  blogLinkPlacement() {
    return this.driver.blogLinkPlacement();
  }

  notFoundMessage() {
    return this.driver.textOf('not-found');
  }

  currentPath() {
    return this.driver.currentPath();
  }

  // ---- empty states -------------------------------------------------------------------------

  // List elements (a list or one of its items) in the main content, and the targets of the links to posts
  // (a path under a blog index).
  listElementsInMainContent() {
    return this.driver.listElementCount();
  }

  postLinkTargetsInMainContent() {
    return this.driver.postLinkTargetsInMain();
  }

  // The paragraph that follows the section heading with this text, in document order, with its type style;
  // null when there is no such heading.
  paragraphAfterHeading(heading: string) {
    return this.driver.paragraphAfterHeading(heading);
  }

  // The text of every heading on the page, in document order.
  pageHeadings() {
    return this.driver.headingTexts();
  }

  // ---- environment --------------------------------------------------------------------------

  systemPrefers(scheme: ColourScheme) {
    return this.driver.emulateColourScheme(scheme);
  }

  // The browser replaces the page's colours with the visitor's own palette (Windows high contrast and similar).
  forcedColours(active: boolean) {
    return this.driver.emulateForcedColours(active);
  }

  atViewport(width: number) {
    return this.driver.setViewportWidth(width);
  }

  // Call before visiting: the browser refuses every use of device storage.
  deviceStorageRefused(how: 'property' | 'methods' = 'property') {
    return this.driver.refuseStorage(how);
  }

  storedTheme() {
    return this.driver.readStorage(THEME_KEY);
  }

  // For setup only: pretend the visitor chose a theme earlier.
  rememberTheme(theme: Theme) {
    return this.driver.writeStorage(THEME_KEY, theme);
  }

  // For setup only: pretend the visitor has never chosen a theme (call before visiting).
  forgetTheme() {
    return this.driver.eraseStorage(THEME_KEY);
  }

  // Call before visiting: records what <html> says at the moment <body> first exists.
  watchThemeWhileLoading() {
    return this.driver.recordThemeAttribute();
  }

  themeAttributeWhenBodyAppeared() {
    return this.driver.themeAttributeWhenBodyAppeared();
  }

  // Every change of data-theme on <html> since the navigation started, each with its old value.
  themeAttributeMutations() {
    return this.driver.themeAttributeMutations();
  }

  themeAttribute() {
    return this.driver.htmlAttribute('data-theme');
  }

  consoleErrors() {
    return this.driver.consoleErrors();
  }

  // ---- theme --------------------------------------------------------------------------------

  async activeTheme(): Promise<Theme | 'unknown'> {
    const { background, text } = await this.driver.pageColours();
    for (const theme of ['paper', 'ink'] as const) {
      const p = palette(theme);
      if (background === p.paper && text === p.ink) return theme;
    }
    return 'unknown';
  }

  pageColours() {
    return this.driver.pageColours();
  }

  metadataColours() {
    return this.driver.metadataColours();
  }

  // Leaves a mark on the open document; it is gone if the page is reloaded or replaced.
  markDocument() {
    return this.driver.markDocument();
  }

  documentIsMarked() {
    return this.driver.documentIsMarked();
  }

  themeToggle() {
    return this.driver.toggleState();
  }

  // The parts of the toggle: its rendered text, the word for light, the track, the knob and the word for dark.
  // Parts the page does not have come back as null.
  themeToggleLook() {
    return this.driver.toggleLook();
  }

  // Call before visiting: from then on, every page records how the toggle looks in the first frame in which it
  // is rendered (and holds back script writes of its pressed state until then).
  watchThemeToggleFirstFrame() {
    return this.driver.watchToggleFirstFrame();
  }

  themeToggleLookInFirstFrame() {
    return this.driver.toggleLookAtFirstFrame();
  }

  // Where the toggle sits in the page and what it is, as markup.
  themeTogglePlacement() {
    return this.driver.togglePlacement();
  }

  // Everything inside the toggle (itself included) that uses the theme's signal colour, shadows, images or
  // rounded corners, plus the elements and text it holds.
  themeToggleAudit(theme: Theme) {
    return this.driver.toggleAudit(palette(theme).signal);
  }

  pointerOverThemeToggle() {
    return this.driver.hoverToggle();
  }

  activateThemeToggle(how: 'click' | 'Enter' | 'Space') {
    return this.driver.activateToggle(how);
  }

  // Moves through the page with Tab until the theme toggle has focus. False if it never does.
  tabToThemeToggle() {
    return this.driver.tabUntilToggleFocused();
  }

  tabToLink(target: string) {
    return this.driver.tabUntilLinkFocused(target);
  }

  focusRing() {
    return this.driver.focusedElement();
  }

  // Every link and button reached by Tab, in order, with its focus outline.
  async keyboardStops() {
    const stops = await this.driver.tabThroughEverything();
    return stops.filter((s) => s.tag === 'A' || s.tag === 'BUTTON');
  }

  // ---- home content, navigation and footer (F-010) ------------------------------------------

  // What the open page shows of the essays, the spec sheet, the services, the footer and the navigation.
  // Works on any page: what the page does not have comes back empty or null.
  home() {
    return this.driver.homeSnapshot();
  }

  // The same, while the pointer rests on the nth element with this hook (to read its hover state).
  homeWhileHovering(hook: 'nav-work' | 'footer-link' | 'post-link', position = 0) {
    return this.driver.homeSnapshot({ testId: hook, index: position });
  }

  // A visitor activates the work-with-me link of the navigation; returns where the page is afterwards.
  async followWorkLink(): Promise<{ path: string; hash: string }> {
    expect(await this.driver.elementCount('nav-work'), 'the page has a work-with-me link').toBeGreaterThan(0);
    await this.driver.followNavWork();
    return { path: this.driver.currentPath(), hash: this.driver.currentHash() };
  }

  // True when the top edge of the services section is within the viewport (once scrolling has settled).
  servicesTopInView() {
    return this.driver.topEdgeInView('services');
  }

  // Colour of single pixels of the footer's unit tag, as a visitor sees them.
  footerUnitTagPixels(points: PixelPoint[]) {
    return this.driver.pixelsOf('footer-unit-tag', points);
  }

  // ---- type and layout ----------------------------------------------------------------------

  typographyOf(kind: TextKind) {
    return this.driver.typographyOf(kind);
  }

  textColumn() {
    return this.driver.textColumn();
  }

  headerLeftEdge() {
    return this.driver.headerLeftEdge();
  }

  scrollsHorizontally() {
    return this.driver.scrollsHorizontally();
  }

  // ---- headers ------------------------------------------------------------------------------

  // The kicker tags on the page: box, fill, corners and the kicker each one holds, with its type.
  kickerTags() {
    return this.driver.kickerTags();
  }

  // How many elements carry this test hook (for example the retired `signature-rule`).
  countOf(hook: string) {
    return this.driver.elementCount(hook);
  }

  // How the kicker tag and the page title sit: null when the page lacks either.
  headerStack() {
    return this.driver.headerStack();
  }

  // The header (banner landmark) with its home link, the unit tag and the wordmark.
  siteHeader() {
    return this.driver.siteHeader();
  }

  // Colour of single pixels of the unit tag or of the first kicker tag, as a visitor sees them.
  unitTagPixels(points: PixelPoint[]) {
    return this.driver.pixelsOf('unit-tag', points);
  }

  kickerTagPixels(points: PixelPoint[]) {
    return this.driver.pixelsOf('kicker-tag', points);
  }

  // Moves through the page with Tab until the header home link has focus. False if it never does.
  tabToSiteHome() {
    return this.driver.tabUntilTestIdFocused('site-home');
  }

  // The clip-path of the header home link and of each of its ancestors.
  clipPathsAroundSiteHome() {
    return this.driver.clipPathsAlong('site-home');
  }

  // Colour of the pixel 1px inside each outer corner of the focus outline of the focused element.
  focusOutlineCorners() {
    return this.driver.focusOutlineCorners();
  }

  // ---- caution stripe -----------------------------------------------------------------------

  // Scrolls to the foot of the page and reads the stripe there; `stripe` is null when there is none.
  cautionStripe() {
    return this.driver.cautionStripe();
  }

  cautionStripeImage() {
    return this.driver.cautionStripeImage();
  }

  // The stripe's pixel colours at these rows (from its top), over the first `columns` columns (from its left).
  cautionStripeRows(rows: number[], columns: number) {
    return this.driver.cautionStripeRows(rows, columns);
  }

  cautionStripeCrop() {
    return this.driver.cautionStripeCrop();
  }

  // Elements (with their ::before and ::after) that show an image as background.
  backgroundImageCensus() {
    return this.driver.backgroundImageCensus();
  }

  // Rendered elements that use this colour in any colour property, leaving out running-text links.
  // Every element using this colour in any colour property, running-text links included.
  elementsUsingColour(colour: string) {
    return this.driver.elementsUsingColour(colour);
  }

  // The <link rel="preload"> elements of the open page.
  preloadLinks() {
    return this.driver.preloadLinks();
  }

  declaredFontFamilies() {
    return this.driver.declaredFontFamilies();
  }

  elementsNamingFont(family: string) {
    return this.driver.elementsNamingFont(family);
  }

  requestedUrls() {
    return this.driver.requestUrls();
  }

  kickerText() {
    return this.driver.renderedTextOf('kicker');
  }

  // ---- code ---------------------------------------------------------------------------------

  codeBlockCount() {
    return this.driver.codeBlockCount();
  }

  // Code blocks are addressed in document order: 0 is the ts block, 1 the plain-text block, 2 the block with no language.
  codeBlock(index = 0) {
    return this.driver.codeBlock(index);
  }

  // Style of the rendered text inside the block (a token, or the plain text itself).
  codeToken(text: string, index = 0) {
    return this.driver.codeToken(text, index);
  }

  coloursInsideCodeBlock(index = 0) {
    return this.driver.coloursInsideCodeBlock(index);
  }

  // Null when the block has no label.
  codeLabel(index = 0) {
    return this.driver.codeLabel(index);
  }

  // Inline code spans with this text in the first paragraph of the post body.
  inlineCodeInFirstParagraph(text: string) {
    return this.driver.inlineCodeInFirstParagraph(text);
  }

  // Section headings (h2) inside the post body.
  postSectionHeadings() {
    return this.driver.postSectionHeadings();
  }

  paragraphEdges() {
    return this.driver.paragraphEdges();
  }

  // ---- links --------------------------------------------------------------------------------

  runningTextLinks(options: { hovering?: boolean } = {}) {
    return this.driver.runningTextLinks(options.hovering ?? false);
  }

  navigationLinks(options: { hovering?: boolean } = {}) {
    return this.driver.navigationLinks(options.hovering ?? false);
  }

  postListTitleLinks(options: { hovering?: boolean } = {}) {
    return this.driver.postListTitleLinks(options.hovering ?? false);
  }

  homeBlogLink(options: { hovering?: boolean } = {}) {
    return this.driver.homeBlogLink(options.hovering ?? false);
  }

  pointerOverNavigationLink() {
    return this.driver.hoverNavigationLink();
  }

  // Visits the target of the running-text link at this position (0 is the first), comes back, and compares
  // the pixels of the link.
  runningTextLinkLooksTheSameOnceVisited(position = 0) {
    return this.driver.visitedLinkLooksUnvisited(position);
  }

  // ---- alternates ---------------------------------------------------------------------------

  // The alternate-language links the open page advertises to search engines (language and absolute address).
  alternateLinks() {
    return this.driver.alternateLinks();
  }

  // ---- tables -------------------------------------------------------------------------------

  // Paths of the posts listed on the blog index of this language.
  async publishedPostPaths(lang: Lang) {
    await this.driver.open(PATHS[lang].blog);
    return this.driver.hrefsOf('post-link');
  }

  // The posts listed on the blog index of this language, in order: where each links and the title shown.
  async listedPosts(lang: Lang): Promise<{ path: string; title: string }[]> {
    await this.driver.open(PATHS[lang].blog);
    const paths = await this.driver.hrefsOf('post-link');
    const titles = await this.driver.textsOf('post-link');
    return paths.map((path, i) => ({ path, title: titles[i] }));
  }

  tablesInPost() {
    return this.driver.tableCount();
  }

  // Every table of the post, in document order (empty when it has none): where it sits in the column.
  tableEdges() {
    return this.driver.tableEdges();
  }

  // Every table of the post: its box, its rows and its cells.
  tableBoxes() {
    return this.driver.tableBoxes();
  }

  // Cells of the first table (the metrics table).
  tableCells() {
    return this.driver.tableCells('first');
  }

  // Cells of every table of the post; each cell says which table (0 is the first) it belongs to.
  cellsOfEveryTable() {
    return this.driver.tableCells('every');
  }

  numbersInTable() {
    return this.driver.tableNumbers();
  }

  plainTextInTableBody() {
    return this.driver.tableBodyText();
  }

  // Every digit-bearing piece of text in a header or body cell of any table, with its type style.
  digitsInTables() {
    return this.driver.digitsInTables();
  }

  // Texts of the cells, in every table of the post, whose content is clipped or sticks out of the cell.
  tableCellsHidingContent() {
    return this.driver.tableCellsHidingContent('every');
  }

  // The same, for the ten-column table only.
  wideTableCellsHidingContent() {
    return this.driver.tableCellsHidingContent('wide');
  }

  // How many tables in the post have exactly ten columns.
  wideTableCount() {
    return this.driver.wideTableCount();
  }

  // Null when the post has no ten-column table.
  wideTable() {
    return this.driver.wideTable();
  }

  // Links in table body cells.
  linksInTableCells() {
    return this.driver.linksInTableCells();
  }

  // The first link inside a paragraph of the post body that is not in a table; null when the post has none.
  linkInParagraphOutsideTables() {
    return this.driver.firstParagraphLinkOutsideTables();
  }

  // Inline code in the first table (the metrics table) whose text is the given value, split into the ones in
  // header cells and the ones in body cells, each with its rendered width and letter-spacing.
  codeValueInMetricsTable(value: string) {
    return this.driver.codeValueInFirstTable(value);
  }

  // The last header cell of the metrics table (the first table): its code elements (source text, rendered
  // text, text transform) and its own rendered text. Null when there is no table or no header cell.
  lastHeaderCellOfMetricsTable() {
    return this.driver.lastHeaderCellOfFirstTable();
  }

  // Elements in every table that use signal, apart from the text and underline colour of links in cells.
  tableElementsUsingSignal(theme: Theme) {
    return this.driver.tableElementsUsingColour(palette(theme).signal);
  }

  // ---- budget and bans ----------------------------------------------------------------------

  // Rendered elements, other than running-text links, that use the given theme's signal colour.
  elementsUsingSignal(theme: Theme) {
    // Running-text links are exempt from the signal budget, and only from it.
    return this.driver.elementsUsingColour(palette(theme).signal, true);
  }

  designViolations() {
    return this.driver.designViolations();
  }

  // ---- network and fonts --------------------------------------------------------------------

  requestOrigins() {
    return this.driver.requestOrigins();
  }

  ownOrigin() {
    return this.driver.ownOrigin();
  }

  fontRequestUrls() {
    return this.driver.fontRequestUrls();
  }

  // A loaded, declared font face of the site that covers this family, weight and style; and where it came from.
  declaredFaceFor(family: FontSystem, weight: number, style: 'normal' | 'italic') {
    return this.driver.declaredFaceFor(family, weight, style);
  }
}
