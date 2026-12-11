import { formatDate, type Locale } from './i18n';

// `label` text separates its parts with a middle dot (README, Typography).
export const LABEL_SEPARATOR = ' · ';

// Joins the non-blank parts of a label. Blank parts are dropped, so the result never starts or ends with
// the separator and never doubles it.
export function joinLabel(parts: readonly string[]): string {
  return parts
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(LABEL_SEPARATOR);
}

export interface PostKickerInput {
  pubDate: Date;
  tags: readonly string[];
}

// The kicker of a post: its date and its pillar. The pillar is the first tag (DECISION-3); a post with no
// tags, or with a blank first tag, has none and shows only the date.
export function postKicker(post: PostKickerInput, locale: Locale): { date: string; pillar: string | null } {
  const first = post.tags[0]?.trim();
  return { date: formatDate(post.pubDate, locale), pillar: first ? first : null };
}
