import { getCollection, type CollectionEntry } from 'astro:content';
import tagData from '../data/tags.json';

export const postsPerPage = 5;
export type BlogPost = CollectionEntry<'blog'>;

const tagsBySlug = new Map(tagData.map((tag) => [tag.slug, tag]));

export function sortPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return sortPosts(posts);
}

export function tagName(slug: string): string {
  return tagsBySlug.get(slug)?.name ?? slug.replaceAll('-', ' ');
}

export function tagIsSinglePage(slug: string): boolean {
  return tagsBySlug.get(slug)?.singlePage ?? false;
}

export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}/${date.getUTCMonth() + 1}`;
}

export function monthLabel(key: string): string {
  const [year, month] = key.split('/').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(date);
}

export function monthGroups(posts: BlogPost[]): Array<{ key: string; label: string; count: number }> {
  const groups = new Map<string, number>();
  for (const post of posts) {
    const key = monthKey(post.data.pubDate);
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  return [...groups.entries()].map(([key, count]) => ({ key, label: monthLabel(key), count }));
}
