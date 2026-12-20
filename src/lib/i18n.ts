import { LOCALES, type Locale } from '../../contracts/content';

export { LOCALES, type Locale };

export type RouteKey = 'home' | 'about' | 'blog';

// Must match contracts/routes.json (checked by a unit test and `pnpm contracts`).
const ROUTES: Record<Locale, Record<RouteKey, string>> = {
  es: { home: '/', about: '/sobre-mi/', blog: '/blog/' },
  en: { home: '/en/', about: '/en/about/', blog: '/en/blog/' },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function routeFor(key: RouteKey, locale: Locale): string {
  return ROUTES[locale][key];
}

export function postPath(slug: string, locale: Locale): string {
  const clean = slug.replace(/^\/+|\/+$/g, '');
  return `${routeFor('blog', locale)}${clean}/`;
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'es' ? 'en' : 'es';
}

const UI = {
  es: {
    'theme.toggle': 'Tema oscuro',
    'theme.light': 'Claro',
    'theme.dark': 'Oscuro',
    'kicker.site': 'rodrigoadones.com',
    'brand.unit': 'RA-01',
    'brand.name': 'Rodrigo Adones',
    'nav.label': 'Principal',
    'nav.home': 'Inicio',
    'nav.about': 'Sobre mí',
    'nav.blog': 'Blog',
    'lang.switch': 'English',
    'home.title': 'Rodrigo Adones',
    'home.latest': 'Últimos artículos',
    'home.kicker': 'Engineering · Plataforma · Delivery',
    'home.headline': 'Convierto la velocidad de la IA en delivery de equipo',
    'home.lede':
      'Lidero equipos de ingeniería en plataformas de comercio, pagos y movilidad en Latinoamérica. Escribo sobre cómo medir y mejorar el delivery cuando la IA ya escribe buena parte del código.',
    'home.allPosts': 'Ver todos los artículos →',
    'blog.title': 'Blog',
    'blog.empty': 'Todavía no hay artículos.',
    'about.title': 'Sobre mí',
    'notFound.title': 'Página no encontrada',
  },
  en: {
    'theme.toggle': 'Dark theme',
    'theme.light': 'Light',
    'theme.dark': 'Dark',
    'kicker.site': 'rodrigoadones.com',
    'brand.unit': 'RA-01',
    'brand.name': 'Rodrigo Adones',
    'nav.label': 'Main',
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.blog': 'Blog',
    'lang.switch': 'Español',
    'home.title': 'Rodrigo Adones',
    'home.latest': 'Latest posts',
    'home.kicker': 'Engineering · Platform · Delivery',
    'home.headline': 'I turn AI speed into team delivery',
    'home.lede':
      'I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code.',
    'home.allPosts': 'See all articles →',
    'blog.title': 'Blog',
    'blog.empty': 'No posts yet.',
    'about.title': 'About',
    'notFound.title': 'Page not found',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type UiKey = keyof (typeof UI)['es'];

export function t(locale: Locale, key: UiKey): string {
  return UI[locale][key];
}

export function formatDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-CL' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
