import { describe, expect, test } from 'bun:test';
import { buildArticles } from '../src/data/buildArticles';
import { articleMarkdown } from './helpers';

const pathFor = (folder: string, lang: 'en' | 'ja') =>
  `../content/articles/${folder}/${lang}.md`;

describe('article assembly validation', () => {
  test('assembles a bilingual pair and sorts by updatedAt', () => {
    const articles = buildArticles({
      [pathFor('alpha', 'en')]: articleMarkdown({ id: 'alpha', updatedAt: '2025-01-02' }),
      [pathFor('alpha', 'ja')]: articleMarkdown({
        id: 'alpha',
        title: 'アルファ',
        updatedAt: '2025-01-02',
      }),
      [pathFor('beta', 'en')]: articleMarkdown({ id: 'beta', updatedAt: '2025-01-05' }),
      [pathFor('beta', 'ja')]: articleMarkdown({ id: 'beta', updatedAt: '2025-01-05' }),
    });

    expect(articles.map((article) => article.id)).toEqual(['beta', 'alpha']);
    expect(articles[1].locales.ja.title).toBe('アルファ');
  });

  test('rejects an article with only one language', () => {
    expect(() =>
      buildArticles({
        [pathFor('alpha', 'en')]: articleMarkdown({ id: 'alpha' }),
      })
    ).toThrow(/Missing ja\.md/);
  });

  test('rejects mismatched language-independent metadata', () => {
    expect(() =>
      buildArticles({
        [pathFor('alpha', 'en')]: articleMarkdown({
          id: 'alpha',
          updatedAt: '2025-01-03',
        }),
        [pathFor('alpha', 'ja')]: articleMarkdown({
          id: 'alpha',
          updatedAt: '2025-01-04',
        }),
      })
    ).toThrow(/Locale metadata "updatedAt" differs/);
  });

  test('rejects duplicate ids and duplicate slugs', () => {
    expect(() =>
      buildArticles({
        [pathFor('alpha', 'en')]: articleMarkdown({ id: 'same', slug: 'alpha' }),
        [pathFor('alpha', 'ja')]: articleMarkdown({ id: 'same', slug: 'alpha' }),
        [pathFor('beta', 'en')]: articleMarkdown({ id: 'same', slug: 'beta' }),
        [pathFor('beta', 'ja')]: articleMarkdown({ id: 'same', slug: 'beta' }),
      })
    ).toThrow(/Duplicate article id/);

    expect(() =>
      buildArticles({
        [pathFor('alpha', 'en')]: articleMarkdown({ id: 'alpha', slug: 'same' }),
        [pathFor('alpha', 'ja')]: articleMarkdown({ id: 'alpha', slug: 'same' }),
        [pathFor('beta', 'en')]: articleMarkdown({ id: 'beta', slug: 'same' }),
        [pathFor('beta', 'ja')]: articleMarkdown({ id: 'beta', slug: 'same' }),
      })
    ).toThrow(/Duplicate article slug/);
  });

  test('wraps parser errors with the source path', () => {
    expect(() =>
      buildArticles({
        [pathFor('alpha', 'en')]: articleMarkdown({
          id: 'alpha',
          category: 'unknown-category',
        }),
        [pathFor('alpha', 'ja')]: articleMarkdown({ id: 'alpha' }),
      })
    ).toThrow(/Failed to parse .*alpha\/en\.md/);
  });
});
