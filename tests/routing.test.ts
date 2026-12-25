import { describe, expect, test } from 'bun:test';
import { parseRoute, routeToSearch } from '../src/lib/routing';
import type { AppRoute } from '../src/lib/routing';

describe('parseRoute', () => {
  test('maps supported query strings to views', () => {
    expect(parseRoute('')).toEqual({ view: 'home' });
    expect(parseRoute('?view=recent')).toEqual({ view: 'recent' });
    expect(parseRoute('?view=bookmarks')).toEqual({ view: 'bookmarks' });
    expect(parseRoute('?q=scaled+dot')).toEqual({ view: 'search', query: 'scaled dot' });
    expect(parseRoute('?q=')).toEqual({ view: 'search', query: '' });
    expect(parseRoute('?article=model-merging')).toEqual({
      view: 'article',
      slug: 'model-merging',
    });
  });

  test('falls back to home for unknown views', () => {
    expect(parseRoute('?view=unknown')).toEqual({ view: 'home' });
  });

  test('an article parameter takes precedence over a query', () => {
    expect(parseRoute('?article=model-merging&q=test')).toEqual({
      view: 'article',
      slug: 'model-merging',
    });
  });
});

describe('routeToSearch', () => {
  test('round-trips every route type', () => {
    const routes: AppRoute[] = [
      { view: 'home' },
      { view: 'recent' },
      { view: 'bookmarks' },
      { view: 'search', query: 'attention & merging' },
      { view: 'article', slug: 'model-merging' },
    ];
    for (const route of routes) {
      expect(parseRoute(routeToSearch(route))).toEqual(route);
    }
  });
});
