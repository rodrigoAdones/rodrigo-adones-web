import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildFeed } from '../../lib/feed';

export const GET: APIRoute = async ({ site }) => {
  const { channel, items } = buildFeed(await getCollection('blog'), 'en', site!);
  return rss({
    title: channel.title,
    description: channel.description,
    site: channel.link,
    customData: `<language>${channel.language}</language>`,
    items,
  });
};
