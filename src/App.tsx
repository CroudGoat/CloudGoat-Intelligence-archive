import { useEffect, useMemo, useState } from 'react';
import { ARTICLES, getArticleBySlug, getRecentArticles } from './data/articles';
import {
  buildBm25Index,
  DEFAULT_BM25_PARAMS,
  searchBm25,
} from './lib/bm25';
import { UI_STRINGS } from './lib/i18n';
import type { ArticleCategory, Bm25Params, Language, ViewMode } from './types/archive';
import { SearchBox } from './components/SearchBox';
import { Bm25ResultsView } from './components/Bm25ResultsView';
import { ArticleListView } from './components/ArticleListView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { SalviaMark } from './components/SalviaMark';

const BOOKMARKS_KEY = 'intelligence-archive-bookmarks-v1';
const COMPLETED_KEY = 'intelligence-archive-completed-v1';
const LANGUAGE_KEY = 'intelligence-archive-lang-v1';

function loadInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'en' || saved === 'ja') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function loadInitialIdSet(storageKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

const DEFAULT_META = {
  en: {
    title: 'Intelligence archive – AI, ML & LLM Knowledge Archive',
    description:
      'Explore clear, bilingual technical monographs on AI, ML, and LLM research with fast client-side BM25 search inside Intelligence archive.',
    locale: 'en_US',
    altLocale: 'ja_JP',
  },
  ja: {
    title: 'Intelligence archive – AI・ML・LLM ナレッジアーカイブ',
    description:
      'AI・機械学習・LLMの研究を専門知識がなくてもわかりやすく解説する日英バイリンガルアーカイブ。高速なBM25検索に対応しています。',
    locale: 'ja_JP',
    altLocale: 'en_US',
  },
} as const;

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string) {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(id: string, data: Record<string, unknown>) {
  let el = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function removeJsonLd(id: string) {
  document.head.querySelector(`script#${id}`)?.remove();
}

export default function App() {
  const [language, setLanguage] = useState<Language>(loadInitialLanguage);
  const [view, setView] = useState<ViewMode>('home');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [committedQuery, setCommittedQuery] = useState('');
  const [bm25Params, setBm25Params] = useState<Bm25Params>(DEFAULT_BM25_PARAMS);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() =>
    loadInitialIdSet(BOOKMARKS_KEY)
  );
  const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
    loadInitialIdSet(COMPLETED_KEY)
  );
  const [selectedCategory, setSelectedCategory] = useState<'all' | ArticleCategory>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const strings = UI_STRINGS[language];

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(Array.from(bookmarkedIds)));
    } catch {
      // ignore storage errors
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(Array.from(completedIds)));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  const bm25Index = useMemo(() => buildBm25Index(ARTICLES, language), [language]);

  const searchResults = useMemo(() => {
    const activeQ = view === 'search' ? searchQuery : committedQuery;
    if (!activeQ.trim()) return [];
    return searchBm25(bm25Index, activeQ, bm25Params);
  }, [bm25Index, searchQuery, committedQuery, view, bm25Params]);

  const recentArticles = useMemo(() => getRecentArticles(), []);

  const bookmarkedArticles = useMemo(
    () => recentArticles.filter((a) => bookmarkedIds.has(a.id)),
    [recentArticles, bookmarkedIds]
  );

  const activeArticle = activeSlug ? getArticleBySlug(activeSlug) : undefined;
  const navOrderArticles = useMemo(() => {
    if (activeArticle && typeof activeArticle.seriesOrder === 'number') {
      return recentArticles
        .filter((a) => a.category === activeArticle.category && typeof a.seriesOrder === 'number')
        .sort((a, b) => (a.seriesOrder ?? 999) - (b.seriesOrder ?? 999));
    }
    return recentArticles;
  }, [activeArticle, recentArticles]);

  const activeArticleIndex = activeArticle
    ? navOrderArticles.findIndex((a) => a.id === activeArticle.id)
    : -1;
  const prevArticle =
    activeArticleIndex > 0 ? navOrderArticles[activeArticleIndex - 1] : undefined;
  const nextArticle =
    activeArticleIndex >= 0 && activeArticleIndex < navOrderArticles.length - 1
      ? navOrderArticles[activeArticleIndex + 1]
      : undefined;

  useEffect(() => {
    const base = DEFAULT_META[language];
    const origin = window.location.origin;
    const baseUrl = origin + window.location.pathname;
    const imageUrl = `${origin}/og-image.png`;

    let url = baseUrl;
    let title: string = base.title;
    let description: string = base.description;
    let ogType: 'website' | 'article' = 'website';
    let imageAlt = `${strings.brand} — ${title}`;
    let robotsContent = 'index, follow, max-image-preview:large, max-snippet:-1';

    if (view === 'article' && activeArticle) {
      const loc = activeArticle.locales[language];
      url = `${baseUrl}?article=${encodeURIComponent(activeArticle.slug)}`;
      title = `${loc.title} – ${strings.brand}`;
      description = (loc.summary || loc.subtitle || base.description).slice(0, 160);
      ogType = 'article';
      imageAlt = loc.title;
      if (activeArticle.publishedAt) {
        upsertMeta('property', 'article:published_time', activeArticle.publishedAt);
      }
      if (activeArticle.updatedAt) {
        upsertMeta('property', 'article:modified_time', activeArticle.updatedAt);
      }
      upsertJsonLd('article-jsonld', {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: loc.title,
        description,
        inLanguage: language,
        datePublished: activeArticle.publishedAt,
        dateModified: activeArticle.updatedAt,
        url,
        mainEntityOfPage: url,
        image: imageUrl,
        keywords: loc.keywords.join(', '),
        author: {
          '@type': 'Person',
          name: activeArticle.authors,
        },
        publisher: {
          '@type': 'Organization',
          name: strings.brand,
          url: baseUrl,
        },
      });
    } else {
      removeMeta('property', 'article:published_time');
      removeMeta('property', 'article:modified_time');
      removeJsonLd('article-jsonld');
      if (view === 'recent') {
        url = `${baseUrl}?view=recent`;
        title = `${strings.navRecent} – ${strings.brand}`;
      } else if (view === 'bookmarks') {
        title = `${strings.navBookmarks} – ${strings.brand}`;
        robotsContent = 'noindex, follow';
      } else if (view === 'search') {
        robotsContent = 'noindex, follow';
        if (committedQuery.trim()) {
          title = `“${committedQuery.trim()}” – ${strings.brand}`;
        }
      }
    }

    document.title = title;
    upsertCanonical(url);
    upsertMeta('name', 'robots', robotsContent);
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', strings.brand);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:locale', base.locale);
    upsertMeta('property', 'og:locale:alternate', base.altLocale);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:secure_url', imageUrl);
    upsertMeta('property', 'og:image:alt', imageAlt);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:domain', window.location.host);
    upsertMeta('name', 'twitter:url', url);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', imageAlt);
  }, [view, activeArticle, language, committedQuery, strings.brand, strings.navRecent, strings.navBookmarks]);

  const handleToggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleComplete = (id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleGoHome = () => {
    setView('home');
    setActiveSlug(null);
    window.scrollTo({ top: 0 });
  };

  const handleOpenRecent = () => {
    setSelectedTag(null);
    setView('recent');
    setActiveSlug(null);
    window.scrollTo({ top: 0 });
  };

  const handleSelectTag = (tagId: string) => {
    setSelectedCategory('all');
    setSelectedTag(tagId);
    setView('recent');
    setActiveSlug(null);
    window.scrollTo({ top: 0 });
  };

  const handleOpenBookmarks = () => {
    setView('bookmarks');
    setActiveSlug(null);
    window.scrollTo({ top: 0 });
  };

  const handleOpenArticle = (slug: string) => {
    setActiveSlug(slug);
    setView('article');
    window.scrollTo({ top: 0 });
  };

  const handleSearchSubmit = (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setSearchQuery(rawQuery);
    setCommittedQuery(trimmed);
    if (!trimmed) {
      setView('recent');
    } else {
      setView('search');
    }
    window.scrollTo({ top: 0 });
  };

  const handleSearchInputChange = (val: string) => {
    setSearchQuery(val);
    if (view === 'search') {
      setCommittedQuery(val.trim());
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#111111] text-[var(--color-archive-ink)] flex flex-col">
      {view === 'home' ? (
        <>
          {/* Exact top-left coordinates on desktop from 1920x1080 reference: left 58px (3.02vw), y1=84px (7.5vh) */}
          <nav
            aria-label="Primary navigation"
            className="fixed left-5 top-6 sm:left-[3.02vw] sm:top-[7.5vh] z-30 flex flex-col items-start gap-3.5 sm:gap-[4.74vh]"
          >
            <button
              type="button"
              onClick={handleOpenRecent}
              className="py-1 sm:py-0 text-[15px] sm:text-[clamp(15px,1.08vw,22px)] leading-none font-normal tracking-[-0.025em] text-white hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.navRecent}
            </button>
            <button
              type="button"
              onClick={handleOpenBookmarks}
              className="py-1 sm:py-0 text-[15px] sm:text-[clamp(15px,1.08vw,22px)] leading-none font-normal tracking-[-0.025em] text-white hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.navBookmarks}
            </button>
          </nav>

          {/* Discreet language toggle placed quietly out of the focal composition */}
          <div
            role="group"
            aria-label="Language switcher"
            className="fixed right-5 top-6 sm:right-[3.02vw] sm:top-[7.5vh] z-30 flex items-center gap-1.5 text-[12px] sm:text-[11px] leading-none select-none opacity-75 sm:opacity-35 hover:opacity-100 transition-opacity"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`py-1 px-0.5 sm:p-0 cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'en' ? 'text-white font-semibold' : 'text-white/60 hover:text-white'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true" className="text-white/40">/</span>
            <button
              type="button"
              onClick={() => setLanguage('ja')}
              aria-pressed={language === 'ja'}
              className={`py-1 px-0.5 sm:p-0 cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'ja' ? 'text-white font-semibold' : 'text-white/60 hover:text-white'
              }`}
            >
              JA
            </button>
          </div>
        </>
      ) : (
        <header className="sticky top-0 z-30 h-14 sm:h-16 px-3.5 sm:px-8 lg:px-10 bg-[#111111]/90 backdrop-blur-md border-b border-[var(--color-archive-line)] flex items-center justify-between gap-2.5 sm:gap-6">
          <button
            type="button"
            onClick={handleGoHome}
            aria-label={strings.brand}
            className="inline-flex items-center gap-2 min-h-[40px] text-[15px] font-medium tracking-[-0.015em] text-[var(--color-archive-ink)] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SalviaMark className="w-[19px] h-[19px] sm:w-[18px] sm:h-[18px] shrink-0" />
            <span className="hidden sm:inline">{strings.brand}</span>
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-7">
            <button
              type="button"
              onClick={handleOpenRecent}
              className={`py-1.5 text-[13px] sm:text-[13.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'recent'
                  ? 'text-white font-medium underline underline-offset-4 decoration-white/60'
                  : 'text-[var(--color-archive-muted)] hover:text-white'
              }`}
            >
              {strings.navRecent}
            </button>
            <button
              type="button"
              onClick={handleOpenBookmarks}
              className={`py-1.5 text-[13px] sm:text-[13.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'bookmarks'
                  ? 'text-white font-medium underline underline-offset-4 decoration-white/60'
                  : 'text-[var(--color-archive-muted)] hover:text-white'
              }`}
            >
              {strings.navBookmarks}
            </button>
          </nav>

          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center gap-2 text-[12.5px] select-none shrink-0"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'text-white font-semibold'
                  : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)]'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">/</span>
            <button
              type="button"
              onClick={() => setLanguage('ja')}
              aria-pressed={language === 'ja'}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'ja'
                  ? 'text-white font-semibold'
                  : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)]'
              }`}
            >
              JA
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {view === 'home' && (
          <section className="relative w-full min-h-[100dvh] flex flex-col items-center justify-center px-4 pt-24 pb-16 sm:[@media(min-height:560px)]:block sm:[@media(min-height:560px)]:p-0 overflow-hidden">
            {/* Search box top pinned at exact 48.70% of viewport height on desktop; safely centered on mobile/short viewports */}
            <div className="relative z-20 flex flex-col items-center w-full sm:w-auto sm:[@media(min-height:560px)]:absolute sm:[@media(min-height:560px)]:left-1/2 sm:[@media(min-height:560px)]:-translate-x-1/2 sm:[@media(min-height:560px)]:top-[48.70vh]">
              <h1 className="mb-6 sm:[@media(min-height:560px)]:mb-[clamp(20px,3.15vh,40px)] sm:[@media(min-height:560px)]:absolute sm:[@media(min-height:560px)]:bottom-full sm:[@media(min-height:560px)]:left-1/2 sm:[@media(min-height:560px)]:-translate-x-1/2 whitespace-nowrap text-[clamp(26px,6.8vw,34px)] sm:text-[clamp(28px,2.08vw,48px)] leading-[1.08] font-medium tracking-[-0.042em] text-white text-center select-none">
                {strings.heroTitle}
              </h1>

              <SearchBox
                value={searchQuery}
                onChange={handleSearchInputChange}
                onSubmit={handleSearchSubmit}
                placeholder={strings.searchPlaceholder}
                submitLabel={strings.searchButtonLabel}
                clearLabel={strings.clearSearch}
                variant="hero"
              />
            </div>
          </section>
        )}

        {view === 'search' && (
          <Bm25ResultsView
            query={searchQuery}
            resultQuery={committedQuery}
            onQueryChange={handleSearchInputChange}
            onSearchSubmit={handleSearchSubmit}
            results={searchResults}
            avgDocLength={bm25Index.avgDocLength}
            bm25Params={bm25Params}
            onParamsChange={setBm25Params}
            language={language}
            strings={strings}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={handleOpenArticle}
          />
        )}

        {view === 'recent' && (
          <ArticleListView
            mode="recent"
            articles={recentArticles}
            language={language}
            strings={strings}
            bookmarkedIds={bookmarkedIds}
            completedIds={completedIds}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            onToggleBookmark={handleToggleBookmark}
            onToggleComplete={handleToggleComplete}
            onOpenArticle={handleOpenArticle}
            selectedTag={selectedTag}
            onSelectTag={setSelectedTag}
          />
        )}

        {view === 'bookmarks' && (
          <ArticleListView
            mode="bookmarks"
            articles={bookmarkedArticles}
            language={language}
            strings={strings}
            bookmarkedIds={bookmarkedIds}
            completedIds={completedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleComplete={handleToggleComplete}
            onOpenArticle={handleOpenArticle}
            onBrowseRecent={handleOpenRecent}
          />
        )}

        {view === 'article' && activeArticle && (
          <ArticleReaderView
            article={activeArticle}
            allArticles={recentArticles}
            prevArticle={prevArticle}
            nextArticle={nextArticle}
            language={language}
            strings={strings}
            isBookmarked={bookmarkedIds.has(activeArticle.id)}
            isCompleted={completedIds.has(activeArticle.id)}
            onToggleBookmark={() => handleToggleBookmark(activeArticle.id)}
            onToggleComplete={() => handleToggleComplete(activeArticle.id)}
            onOpenArticle={handleOpenArticle}
            onSelectTag={handleSelectTag}
            onBackToRecent={handleOpenRecent}
          />
        )}
      </main>
    </div>
  );
}
