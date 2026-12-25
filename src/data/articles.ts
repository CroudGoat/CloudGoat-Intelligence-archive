import { buildArticles } from './buildArticles';
import type { Article } from '../types/archive';

/**
 * Automatically loads and parses every Markdown article under
 * `src/content/articles/<slug>/<en|ja>.md` at build time.
 * Adding a new folder with `en.md` and `ja.md` automatically registers
 * the article across Recent Updates, Bookmarks, Reader, and BM25 search.
 */
const markdownModules = import.meta.glob('../content/articles/*/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

export const ARTICLES: Article[] = buildArticles(markdownModules);

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getRecentArticles(): Article[] {
  return [...ARTICLES].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
