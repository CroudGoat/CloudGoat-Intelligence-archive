import { useEffect, useMemo, useState } from 'react';
import { ARTICLES, getArticleBySlug, getRecentArticles } from './data/articles';
import {
  buildBm25Index,
  DEFAULT_BM25_PARAMS,
  searchBm25,
} from './lib/bm25';
import { UI_STRINGS } from './lib/i18n';
import type { Bm25Params, Language, ViewMode } from './types/archive';
import { SearchBox } from './components/SearchBox';
import { Bm25ResultsView } from './components/Bm25ResultsView';
import { ArticleListView } from './components/ArticleListView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { SalviaMark } from './components/SalviaMark';

const BOOKMARKS_KEY = 'intelligence-archive-bookmarks-v1';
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

function loadInitialBookmarks(): Set<string> {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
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

export default function App() {
  const [language, setLanguage] = useState<Language>(loadInitialLanguage);
  const [view, setView] = useState<ViewMode>('home');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [committedQuery, setCommittedQuery] = useState('');
  const [bm25Params, setBm25Params] = useState<Bm25Params>(DEFAULT_BM25_PARAMS);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(loadInitialBookmarks);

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
  const activeArticleIndex = activeArticle
    ? recentArticles.findIndex((a) => a.id === activeArticle.id)
    : -1;
  const prevArticle =
    activeArticleIndex > 0 ? recentArticles[activeArticleIndex - 1] : undefined;
  const nextArticle =
    activeArticleIndex >= 0 && activeArticleIndex < recentArticles.length - 1
      ? recentArticles[activeArticleIndex + 1]
      : undefined;

  useEffect(() => {
    const base = DEFAULT_META[language];
    const origin = window.location.origin;
    const url = origin + window.location.pathname;
    const imageUrl = `${origin}/og-image.png`;

    let title: string = base.title;
    let description: string = base.description;
    let ogType: 'website' | 'article' = 'website';

    if (view === 'article' && activeArticle) {
      const loc = activeArticle.locales[language];
      title = `${loc.title} – ${strings.brand}`;
      description = (loc.summary || loc.subtitle || base.description).slice(0, 160);
      ogType = 'article';
      if (activeArticle.publishedAt) {
        upsertMeta('property', 'article:published_time', activeArticle.publishedAt);
      }
      if (activeArticle.updatedAt) {
        upsertMeta('property', 'article:modified_time', activeArticle.updatedAt);
      }
    } else {
      removeMeta('property', 'article:published_time');
      removeMeta('property', 'article:modified_time');
      if (view === 'recent') {
        title = `${strings.navRecent} – ${strings.brand}`;
      } else if (view === 'bookmarks') {
        title = `${strings.navBookmarks} – ${strings.brand}`;
      } else if (view === 'search' && committedQuery.trim()) {
        title = `“${committedQuery.trim()}” – ${strings.brand}`;
      }
    }

    document.title = title;
    upsertCanonical(url);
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
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);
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

  const handleGoHome = () => {
    setView('home');
    setActiveSlug(null);
    window.scrollTo({ top: 0 });
  };

  const handleOpenRecent = () => {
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
    <div className="min-h-screen bg-[#111111] text-[var(--color-archive-ink)] flex flex-col">
      {view === 'home' ? (
        <>
          {/* Exact top-left coordinates from 1920x1080 reference: left 58px (3.02vw), y1=84px (7.78vh), y2=156px (14.44vh) */}
          <nav
            aria-label="Primary navigation"
            className="fixed left-[3.02vw] top-[7.5vh] z-30 flex flex-col items-start gap-[4.74vh]"
          >
            <button
              type="button"
              onClick={handleOpenRecent}
              className="text-[clamp(14px,1.08vw,22px)] leading-none font-normal tracking-[-0.025em] text-white hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.navRecent}
            </button>
            <button
              type="button"
              onClick={handleOpenBookmarks}
              className="text-[clamp(14px,1.08vw,22px)] leading-none font-normal tracking-[-0.025em] text-white hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {strings.navBookmarks}
            </button>
          </nav>

          {/* Discreet language toggle placed quietly out of the focal composition */}
          <div
            role="group"
            aria-label="Language switcher"
            className="fixed right-[3.02vw] top-[7.5vh] z-30 flex items-center gap-1.5 text-[11px] leading-none select-none opacity-35 hover:opacity-100 transition-opacity"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`cursor-pointer whitespace-nowrap shrink-0 ${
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
              className={`cursor-pointer whitespace-nowrap shrink-0 ${
                language === 'ja' ? 'text-white font-semibold' : 'text-white/60 hover:text-white'
              }`}
            >
              JA
            </button>
          </div>
        </>
      ) : (
        <header className="sticky top-0 z-30 h-16 px-6 sm:px-10 bg-[#111111]/90 backdrop-blur-md border-b border-[var(--color-archive-line)] flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={handleGoHome}
            className="inline-flex items-center gap-2 text-[15px] font-medium tracking-[-0.015em] text-[var(--color-archive-ink)] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SalviaMark className="w-[18px] h-[18px] shrink-0" />
            <span>{strings.brand}</span>
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-5 sm:gap-7">
            <button
              type="button"
              onClick={handleOpenRecent}
              className={`text-[13.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className={`text-[13.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          <section className="relative w-full min-h-screen overflow-hidden">
            {/* Search box top pinned at exact 48.70% of viewport height (y=526 / 1080) */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[48.70vh] z-20">
              <h1 className="absolute bottom-full left-1/2 -translate-x-1/2 mb-[clamp(20px,3.15vh,40px)] whitespace-nowrap text-[clamp(24px,2.08vw,48px)] leading-[1] font-medium tracking-[-0.042em] text-white text-center select-none">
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
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={handleOpenArticle}
          />
        )}

        {view === 'bookmarks' && (
          <ArticleListView
            mode="bookmarks"
            articles={bookmarkedArticles}
            language={language}
            strings={strings}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onOpenArticle={handleOpenArticle}
            onBrowseRecent={handleOpenRecent}
          />
        )}

        {view === 'article' && activeArticle && (
          <ArticleReaderView
            article={activeArticle}
            prevArticle={prevArticle}
            nextArticle={nextArticle}
            language={language}
            strings={strings}
            isBookmarked={bookmarkedIds.has(activeArticle.id)}
            onToggleBookmark={() => handleToggleBookmark(activeArticle.id)}
            onOpenArticle={handleOpenArticle}
            onBackToRecent={handleOpenRecent}
          />
        )}
      </main>
    </div>
  );
}
