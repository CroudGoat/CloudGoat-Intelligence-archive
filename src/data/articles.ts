import { parseArticleMarkdown } from '../lib/markdownParser';
import type { Article, Language } from '../types/archive';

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

const articleMap = new Map<string, Partial<Record<Language, ReturnType<typeof parseArticleMarkdown>>>>();

for (const [path, raw] of Object.entries(markdownModules)) {
  const match = path.match(/\/content\/articles\/([^/]+)\/(en|ja)\.md$/);
  if (!match) continue;
  const [, folderSlug, lang] = match as [string, string, Language];
  const parsed = parseArticleMarkdown(raw, folderSlug);
  const existing = articleMap.get(folderSlug) ?? {};
  existing[lang] = parsed;
  articleMap.set(folderSlug, existing);
}

export const ARTICLES: Article[] = Array.from(articleMap.entries())
  .map(([folderSlug, entry]) => {
    const primary = entry.en ?? entry.ja;
    if (!primary) return null;
    const enLocale = entry.en?.locale ?? primary.locale;
    const jaLocale = entry.ja?.locale ?? primary.locale;
    const mergeUnique = (a: string[] = [], b: string[] = []) =>
      Array.from(new Set([...a, ...b]));
    return {
      ...primary.meta,
      slug: primary.meta.slug || folderSlug,
      tags: mergeUnique(entry.en?.meta.tags, entry.ja?.meta.tags),
      buildsOn: mergeUnique(entry.en?.meta.buildsOn, entry.ja?.meta.buildsOn),
      related: mergeUnique(entry.en?.meta.related, entry.ja?.meta.related),
      locales: {
        en: enLocale,
        ja: jaLocale,
      },
    } satisfies Article;
  })
  .filter((a): a is Article => a !== null)
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getRecentArticles(): Article[] {
  return [...ARTICLES].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
