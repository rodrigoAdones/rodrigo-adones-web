import { LOCALES, type Locale } from '../../contracts/content';

export { LOCALES, type Locale };

export type RouteKey = 'home' | 'about' | 'blog';

// Must match contracts/routes.json (checked by a unit test and `pnpm contracts`).
const ROUTES: Record<Locale, Record<RouteKey, string>> = {
  es: { home: '/', about: '/sobre-mi/', blog: '/blog/' },
  en: { home: '/en/', about: '/en/about/', blog: '/en/blog/' },
};

// Must match "feeds" in contracts/routes.json (checked by a unit test). Published feed URLs never move (ADR 0006).
const FEEDS: Record<Locale, string> = {
  es: '/rss.xml',
  en: '/en/rss.xml',
};

export function feedPath(locale: Locale): string {
  return FEEDS[locale];
}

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
    'nav.work': 'Trabaja conmigo',
    'home.table.number': 'Nº',
    'home.table.essay': 'Artículo',
    'home.table.date': 'Fecha',
    'spec.title': 'Ficha técnica',
    'spec.role.label': 'Rol',
    'spec.role.value': 'Engineering Manager · Arquitecto de software',
    'spec.experience.label': 'Experiencia',
    'spec.experience.value': 'Más de 15 años construyendo software',
    'spec.sectors.label': 'Sectores',
    'spec.sectors.value': 'Comercio · pagos · movilidad',
    'spec.languages.label': 'Idiomas',
    'spec.languages.value': 'ES · EN · PT',
    'spec.base.label': 'Base',
    'spec.base.value': 'Chile',
    'services.label': 'Servicios · 3 piezas',
    'services.title': 'En qué puedo ayudar a tu equipo',
    'service.1.duration': '2 semanas',
    'service.1.title': 'Diagnóstico de delivery',
    'service.1.text':
      'Descubro dónde se pierde el tiempo entre la idea y producción, con una línea base de métricas DORA. Te dejo 5 cuellos de botella priorizados y un plan de 90 días.',
    'service.2.duration': '1 a 2 semanas',
    'service.2.title': 'Revisión de arquitectura',
    'service.2.text':
      'Reviso tu sistema contra lo que el negocio necesita antes de escalar, migrar o rehacer. Te dejo los riesgos priorizados, las decisiones clave como ADRs y un roadmap.',
    'service.3.duration': 'Piloto de 4 semanas',
    'service.3.title': 'Adopción de IA en equipos',
    'service.3.text':
      'Hago que las herramientas de IA que ya pagas se noten en lo que el equipo entrega. Te dejo guías, la configuración en un repo piloto y métricas antes y después.',
    'footer.linkedin': 'LinkedIn ↗',
    'footer.github': 'GitHub ↗',
    'footer.rss': 'RSS',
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
    'home.latest': 'Latest articles',
    'home.kicker': 'Engineering · Platform · Delivery',
    'home.headline': 'I turn AI speed into team delivery',
    'home.lede':
      'I lead engineering teams on commerce, payments and mobility platforms across Latin America. I write about measuring and improving delivery now that AI writes much of the code.',
    'home.allPosts': 'See all articles →',
    'blog.title': 'Blog',
    'blog.empty': 'No posts yet.',
    'about.title': 'About',
    'notFound.title': 'Page not found',
    'nav.work': 'Work with me',
    'home.table.number': 'No.',
    'home.table.essay': 'Article',
    'home.table.date': 'Date',
    'spec.title': 'Spec sheet',
    'spec.role.label': 'Role',
    'spec.role.value': 'Engineering Manager · Software architect',
    'spec.experience.label': 'Experience',
    'spec.experience.value': 'More than 15 years building software',
    'spec.sectors.label': 'Sectors',
    'spec.sectors.value': 'Commerce · payments · mobility',
    'spec.languages.label': 'Languages',
    'spec.languages.value': 'ES · EN · PT',
    'spec.base.label': 'Base',
    'spec.base.value': 'Chile',
    'services.label': 'Services · 3 pieces',
    'services.title': 'How I can help your team',
    'service.1.duration': '2 weeks',
    'service.1.title': 'Delivery diagnostic',
    'service.1.text':
      'I find where time gets lost between the idea and production, starting from a DORA metrics baseline. You get 5 prioritised bottlenecks and a 90-day plan.',
    'service.2.duration': '1 to 2 weeks',
    'service.2.title': 'Architecture review',
    'service.2.text':
      'I review your system against what the business needs before you scale, migrate or rebuild. You get the risks prioritised, the key decisions as ADRs and a roadmap.',
    'service.3.duration': '4-week pilot',
    'service.3.title': 'AI adoption in teams',
    'service.3.text':
      'I make the AI tools you already pay for show in what the team delivers. You get guides, the setup in a pilot repo and before-and-after metrics.',
    'footer.linkedin': 'LinkedIn ↗',
    'footer.github': 'GitHub ↗',
    'footer.rss': 'RSS',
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
