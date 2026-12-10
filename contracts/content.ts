// Living contract: frontmatter structure of blog posts.
// Changing it is a T2 trigger (see AGENTS.md).
import { z } from 'astro/zod';

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const blogPostSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  lang: z.enum(LOCALES),
  // Links the versions of the same post across languages.
  translationKey: z.string().min(1),
  draft: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
});

export type BlogPostData = z.infer<typeof blogPostSchema>;
