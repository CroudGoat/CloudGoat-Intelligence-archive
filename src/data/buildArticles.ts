import { parseArticleMarkdown } from '../lib/markdownParser';
import type { Article, Language } from '../types/archive';
import type { ParsedMarkdownArticle } from '../lib/markdownParser';

const SHARED_META_KEYS = [
  'id',
  'slug',
  'category',
  'publishedAt',
  'updatedAt',
  'paperRef',
  'authors',
] as const;

/**
 * Validates and assembles article markdown modules. Kept free of Vite glob
 * imports so the validation rules are unit-testable.
 */
export function buildArticles(
  markdownModules: Record<string, string>
): Article[] {
  const articleMap = new Map<
    string,
    Partial<Record<Language, ParsedMarkdownArticle>>
  >();

  for (const [path, raw] of Object.entries(markdownModules)) {
    const match = path.match(/(?:^|\/)content\/articles\/([^/]+)\/(en|ja)\.md$/);
    if (!match) continue;
    const [, folderSlug, lang] = match as [string, string, Language];
    const existing = articleMap.get(folderSlug) ?? {};
    if (existing[lang]) {
      throw new Error(`Duplicate ${lang}.md for article folder "${folderSlug}"`);
    }
    try {
      existing[lang] = parseArticleMarkdown(raw, folderSlug);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to parse ${path}: ${message}`);
    }
    articleMap.set(folderSlug, existing);
  }

  const articles: Article[] = [];
  const seenIds = new Map<string, string>();
  const seenSlugs = new Map<string, string>();

  for (const [folderSlug, entry] of articleMap.entries()) {
    if (!entry.en || !entry.ja) {
      const missing = !entry.en ? 'en' : 'ja';
      throw new Error(
        `Missing ${missing}.md for article folder "${folderSlug}"`
      );
    }

    for (const key of SHARED_META_KEYS) {
      if (entry.en.meta[key] !== entry.ja.meta[key]) {
        throw new Error(
          `Locale metadata "${key}" differs for "${folderSlug}" (en vs ja)`
        );
      }
    }

    const slug = entry.en.meta.slug || folderSlug;
    if (seenIds.has(entry.en.meta.id)) {
      throw new Error(
        `Duplicate article id "${entry.en.meta.id}" in "${folderSlug}" and "${seenIds.get(entry.en.meta.id)}"`
      );
    }
    if (seenSlugs.has(slug)) {
      throw new Error(
        `Duplicate article slug "${slug}" in "${folderSlug}" and "${seenSlugs.get(slug)}"`
      );
    }
    seenIds.set(entry.en.meta.id, folderSlug);
    seenSlugs.set(slug, folderSlug);

    articles.push({
      ...entry.en.meta,
      slug,
      locales: {
        en: entry.en.locale,
        ja: entry.ja.locale,
      },
    });
  }

  return articles.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
