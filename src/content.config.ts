import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import type { Loader } from 'astro/loaders';
import { blogPostSchema } from '../contracts/content';
import { FIXTURE_POSTS_DIR, REAL_POSTS_DIR, parseSiteBuild, postId } from './lib/site-build';

// Posts live in src/content/blog/<language>/<slug>.md. The build variant (SITE_BUILD, ADR 0005) decides
// whether fixture posts are added (under-test) or no post is loaded (empty). Production is unchanged.
const variant = parseSiteBuild(process.env.SITE_BUILD);

const noPosts: Loader = {
  name: 'no-posts',
  load: async ({ store }) => {
    store.clear();
  },
};

const loader =
  variant === 'under-test'
    ? glob({
        pattern: [`${REAL_POSTS_DIR}/**/*.md`, `${FIXTURE_POSTS_DIR}/**/*.md`],
        base: '.',
        generateId: ({ entry, data }) => postId({ entry, data }),
      })
    : variant === 'empty'
      ? noPosts
      : glob({ pattern: '**/*.md', base: './src/content/blog' });

const blog = defineCollection({ loader, schema: blogPostSchema });

export const collections = { blog };
