export type NavSection = 'home' | 'blog' | 'about';

export interface NavLinkState {
  // Styled as the active section (ink).
  active: boolean;
  // `aria-current="page"` only when the link points at the page being shown (DECISION-12).
  ariaCurrent: 'page' | undefined;
}

// `section` is the section the page belongs to; `exact` says the page is the link's own target (a blog index),
// not something inside the section (a post). Nothing is active when `section` is missing (not-found page).
export function navLinkState(item: NavSection, section: NavSection | undefined, exact: boolean): NavLinkState {
  const active = item === section;
  return { active, ariaCurrent: active && exact ? 'page' : undefined };
}
