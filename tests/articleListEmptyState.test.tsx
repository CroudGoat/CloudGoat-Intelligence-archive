import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleListView } from '../src/components/ArticleListView';
import { UI_STRINGS } from '../src/lib/i18n';

const renderEmpty = (mode: 'recent' | 'bookmarks') =>
  renderToStaticMarkup(
    <ArticleListView
      mode={mode}
      articles={[]}
      language="en"
      strings={UI_STRINGS.en}
      bookmarkedIds={new Set()}
      completedIds={new Set()}
      onToggleBookmark={() => {}}
      onToggleComplete={() => {}}
      onOpenArticle={() => {}}
    />
  );

describe('article list empty states', () => {
  test('recent uses the recent copy, not the bookmarks copy', () => {
    const html = renderEmpty('recent');

    expect(html).toContain(UI_STRINGS.en.recentEmptyTitle);
    expect(html).not.toContain(UI_STRINGS.en.bookmarksEmptyTitle);
  });

  test('bookmarks keeps the bookmarks copy', () => {
    const html = renderEmpty('bookmarks');

    expect(html).toContain(UI_STRINGS.en.bookmarksEmptyTitle);
    expect(html).not.toContain(UI_STRINGS.en.recentEmptyTitle);
  });
});
