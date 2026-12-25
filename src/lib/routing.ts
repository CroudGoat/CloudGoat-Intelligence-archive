export type AppRoute =
  | { view: 'home' }
  | { view: 'recent' }
  | { view: 'bookmarks' }
  | { view: 'search'; query: string }
  | { view: 'article'; slug: string };

export function parseRoute(search: string): AppRoute {
  const params = new URLSearchParams(search);
  const slug = params.get('article');
  if (slug) return { view: 'article', slug };
  if (params.has('q') || params.get('view') === 'search') {
    return { view: 'search', query: params.get('q') ?? '' };
  }
  const view = params.get('view');
  if (view === 'recent' || view === 'bookmarks') return { view };
  return { view: 'home' };
}

export function routeToSearch(route: AppRoute): string {
  const params = new URLSearchParams();
  if (route.view === 'article') {
    params.set('article', route.slug);
  } else if (route.view === 'search') {
    params.set('q', route.query);
  } else if (route.view === 'recent' || route.view === 'bookmarks') {
    params.set('view', route.view);
  }
  const search = params.toString();
  return search ? `?${search}` : '';
}
