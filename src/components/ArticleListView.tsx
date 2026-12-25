import { useState } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import type { Article, ArticleCategory, Language } from '../types/archive';
import type { UiStrings } from '../lib/i18n';
import { ArticleLink } from './ArticleLink';
import { SalviaMark } from './SalviaMark';

interface ArticleListViewProps {
  mode: 'recent' | 'bookmarks';
  articles: Article[];
  language: Language;
  strings: UiStrings;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (id: string) => void;
  onOpenArticle: (slug: string) => void;
  onBrowseRecent?: () => void;
}

const FILTER_OPTIONS: Array<'all' | ArticleCategory> = [
  'all',
  'sequence-modeling',
  'optimization',
  'architecture',
];

export function ArticleListView({
  mode,
  articles,
  language,
  strings,
  bookmarkedIds,
  onToggleBookmark,
  onOpenArticle,
  onBrowseRecent,
}: ArticleListViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ArticleCategory>('all');

  const heading = mode === 'recent' ? strings.recentHeading : strings.bookmarksHeading;
  const emptyTitle =
    mode === 'recent' ? strings.recentEmptyTitle : strings.bookmarksEmptyTitle;
  const emptyBody =
    mode === 'recent' ? strings.recentEmptyBody : strings.bookmarksEmptyBody;

  const filtered =
    mode === 'recent' && selectedCategory !== 'all'
      ? articles.filter((a) => a.category === selectedCategory)
      : articles;

  return (
    <div className="w-full max-w-[780px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-24 animate-archive-in">
      <header className={`${mode === 'recent' ? 'pb-6 sm:pb-7' : 'pb-5 sm:pb-6'} border-b border-[var(--color-archive-line)]`}>
        <h1 tabIndex={-1} className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] text-[var(--color-archive-ink)] leading-tight">
          {heading}
        </h1>

        {mode === 'recent' && (
          <div
            role="group"
            aria-label={strings.filterArticlesLabel}
            className="mt-5 sm:mt-6 flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0"
          >
            {FILTER_OPTIONS.map((opt) => {
              const isActive = selectedCategory === opt;
              const label = opt === 'all' ? strings.filterAll : strings.categories[opt];
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(opt)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--color-archive-ink)] text-[#0e0e0e] font-medium'
                      : 'text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] hover:bg-white/6'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {filtered.length === 0 ? (
        <div className="py-20 space-y-4">
          <SalviaMark className="w-7 h-7 opacity-70" />
          <h2 className="text-[20px] font-medium text-[var(--color-archive-ink)]">
            {emptyTitle}
          </h2>
          <p className="text-[15px] text-[var(--color-archive-muted)] max-w-[48ch] leading-relaxed">
            {emptyBody}
          </p>
          {onBrowseRecent && (
            <button
              type="button"
              onClick={onBrowseRecent}
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-[var(--color-archive-ink)] underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors cursor-pointer"
            >
              <span>{strings.browseArchive}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-archive-line)]">
          {filtered.map((article) => {
            const loc = article.locales[language];
            const isSaved = bookmarkedIds.has(article.id);
            return (
              <article key={article.id} className="py-7 sm:py-9 group">
                <div className="flex items-start justify-between gap-3 sm:gap-5">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--color-archive-muted)] tabular-nums">
                      <span>{loc.categoryLabel}</span>
                      <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                      <span>{article.updatedAt}</span>
                    </div>

                    <ArticleLink
                      slug={article.slug}
                      onOpenArticle={onOpenArticle}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-archive-ink)] group-hover:text-white transition-colors leading-snug break-words">
                        {loc.title}
                      </h2>
                      <p className="mt-2 text-[14.5px] sm:text-[15px] text-[var(--color-archive-muted)] leading-relaxed max-w-[62ch] break-words">
                        {loc.summary}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-[var(--color-archive-ink)]/75 group-hover:text-white transition-colors">
                        <span>{strings.openArticle}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </ArticleLink>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(article.id)}
                    aria-label={`${isSaved ? strings.removeBookmark : strings.saveBookmark} — ${loc.title}`}
                    title={isSaved ? strings.savedBookmark : strings.saveBookmark}
                    className={`shrink-0 w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isSaved
                        ? 'text-[var(--color-archive-ink)] hover:bg-white/10'
                        : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)] hover:bg-white/8'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
