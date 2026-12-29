import type { Article, ArticleSection } from '../src/types/archive';

interface MarkdownFixtureOptions {
  id?: string;
  slug?: string;
  category?: string;
  title?: string;
  summary?: string;
  publishedAt?: string;
  updatedAt?: string;
  body?: string;
}

/** Minimal frontmatter + body that satisfies the article parser. */
export function articleMarkdown({
  id = 'alpha',
  slug = id,
  category = 'architecture',
  title = 'Alpha article',
  summary = 'A short summary.',
  publishedAt = '2025-01-01',
  updatedAt = publishedAt,
  body = '## 01. Intro\n\nBody text.',
}: MarkdownFixtureOptions = {}): string {
  return [
    '---',
    `id: ${JSON.stringify(id)}`,
    `slug: ${JSON.stringify(slug)}`,
    `category: ${JSON.stringify(category)}`,
    `publishedAt: ${JSON.stringify(publishedAt)}`,
    `updatedAt: ${JSON.stringify(updatedAt)}`,
    `paperRef: ${JSON.stringify('Test paper')}`,
    `authors: ${JSON.stringify('Test Author')}`,
    `title: ${JSON.stringify(title)}`,
    `subtitle: ${JSON.stringify('Test subtitle')}`,
    `summary: ${JSON.stringify(summary)}`,
    `categoryLabel: ${JSON.stringify('Architecture')}`,
    `readTime: ${JSON.stringify('1 min')}`,
    'keywords: [test, fixture]',
    '---',
    '',
    body,
    '',
  ].join('\n');
}

interface ArticleFixtureOptions {
  id?: string;
  title?: string;
  summary?: string;
  sections?: ArticleSection[];
}

/** Small in-memory article used by BM25 tests (both locales share the content). */
export function makeArticle({
  id = 'alpha',
  title = id,
  summary = '',
  sections = [{ id: 'section-01', number: '01', heading: 'Overview', blocks: [] }],
}: ArticleFixtureOptions = {}): Article {
  const locale = {
    title,
    subtitle: '',
    summary,
    categoryLabel: 'Architecture',
    readTime: '1 min',
    keywords: [],
    sections,
    references: [],
  };
  return {
    id,
    slug: id,
    category: 'architecture',
    publishedAt: '2025-01-01',
    updatedAt: '2025-01-02',
    paperRef: 'Test paper',
    authors: 'Test Author',
    tags: [],
    buildsOn: [],
    related: [],
    locales: { en: locale, ja: locale },
  };
}
