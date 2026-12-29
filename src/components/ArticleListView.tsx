import { useMemo } from 'react';
import { ArrowUpRight, Bookmark, Check } from 'lucide-react';
import type { Article, ArticleCategory, Language } from '../types/archive';
import type { UiStrings } from '../lib/i18n';
import { getTagLabel } from '../data/tags';
import { SalviaMark } from './SalviaMark';

interface ArticleListViewProps {
  mode: 'recent' | 'bookmarks';
  articles: Article[];
  language: Language;
  strings: UiStrings;
  bookmarkedIds: Set<string>;
  completedIds: Set<string>;
  selectedCategory?: 'all' | ArticleCategory;
  onSelectCategory?: (category: 'all' | ArticleCategory) => void;
  selectedTag?: string | null;
  onSelectTag?: (tagId: string | null) => void;
  onToggleBookmark: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onOpenArticle: (slug: string) => void;
  onBrowseRecent?: () => void;
}

const FILTER_OPTIONS: Array<'all' | ArticleCategory> = [
  'all',
  'information-theory',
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
  completedIds,
  selectedCategory = 'all',
  onSelectCategory,
  selectedTag = null,
  onSelectTag,
  onToggleBookmark,
  onToggleComplete,
  onOpenArticle,
  onBrowseRecent,
}: ArticleListViewProps) {
  const heading = mode === 'recent' ? strings.recentHeading : strings.bookmarksHeading;
  const isSeriesView = mode === 'recent' && selectedCategory === 'information-theory';

  const seriesStats = useMemo(() => {
    const items = articles.filter((a) => a.category === 'information-theory');
    const done = items.filter((a) => completedIds.has(a.id)).length;
    return { done, total: items.length };
  }, [articles, completedIds]);

  const availableTags = useMemo(() => {
    const scope = isSeriesView
      ? articles.filter((a) => a.category === 'information-theory')
      : articles;
    const counts = new Map<string, number>();
    for (const a of scope) {
      for (const t of a.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id, count]) => ({ id, count }));
  }, [articles, isSeriesView]);

  const filtered = useMemo(() => {
    const base = articles.filter((a) => {
      if (mode === 'recent' && selectedCategory !== 'all' && a.category !== selectedCategory) {
        return false;
      }
      if (mode === 'recent' && selectedTag && !a.tags.includes(selectedTag)) {
        return false;
      }
      return true;
    });
    if (isSeriesView) {
      return [...base].sort(
        (a, b) => (a.seriesOrder ?? 999) - (b.seriesOrder ?? 999) || a.slug.localeCompare(b.slug)
      );
    }
    return base;
  }, [articles, mode, selectedCategory, selectedTag, isSeriesView]);

  const hasActiveFilter = mode === 'recent' && (selectedCategory !== 'all' || Boolean(selectedTag));

  const handleResetFilters = () => {
    onSelectCategory?.('all');
    onSelectTag?.(null);
  };

  return (
    <div className="w-full max-w-[780px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-20 sm:pb-24 animate-archive-in">
      <header className={`${mode === 'recent' ? 'pb-6 sm:pb-7' : 'pb-5 sm:pb-6'} border-b border-[var(--color-archive-line)]`}>
        <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] text-[var(--color-archive-ink)] leading-tight">
          {heading}
        </h1>

        {mode === 'recent' && (
          <div className="mt-5 sm:mt-6 space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Filter articles by category"
                className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0 flex-1 min-w-0"
              >
                {FILTER_OPTIONS.map((opt) => {
                  const isActive = selectedCategory === opt;
                  const label = opt === 'all' ? strings.filterAll : strings.categories[opt];
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        onSelectCategory?.(opt);
                        if (opt === 'information-theory') onSelectTag?.(null);
                      }}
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

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[12px] text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {strings.clearFilter}
                </button>
              )}
            </div>

            {availableTags.length > 0 && onSelectTag && (
              <div
                role="group"
                aria-label={strings.tagsLabel}
                className="flex flex-nowrap sm:flex-wrap items-center gap-x-3.5 gap-y-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-0.5 text-[12.5px]"
              >
                <button
                  type="button"
                  aria-pressed={selectedTag === null}
                  onClick={() => onSelectTag(null)}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedTag === null
                      ? 'text-[var(--color-archive-ink)] font-medium underline underline-offset-4 decoration-white/50'
                      : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-muted)]'
                  }`}
                >
                  {strings.allTags}
                </button>
                {availableTags.map(({ id, count }) => {
                  const isActive = selectedTag === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectTag(isActive ? null : id)}
                      className={`inline-flex items-baseline gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'text-[var(--color-archive-ink)] font-medium underline underline-offset-4 decoration-white/60'
                          : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)]'
                      }`}
                    >
                      <span>#{getTagLabel(id, language)}</span>
                      <span className="font-mono text-[10.5px] opacity-60 tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {isSeriesView && seriesStats.total > 0 && (
              <div className="pt-3 border-t border-[var(--color-archive-line)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-[13px] text-[var(--color-archive-muted)] leading-relaxed max-w-[56ch]">
                  {strings.seriesSubtitle}
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-[2px] bg-white/12 overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-archive-ink)] transition-transform duration-200 ease-out origin-left"
                      style={{
                        transform: `scaleX(${seriesStats.done / seriesStats.total})`,
                      }}
                    />
                  </div>
                  <span className="font-mono text-[11.5px] text-[var(--color-archive-muted)] tabular-nums whitespace-nowrap">
                    {strings.seriesProgressLabel(seriesStats.done, seriesStats.total)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {filtered.length === 0 ? (
        <div className="py-20 space-y-4">
          <SalviaMark className="w-7 h-7 opacity-70" />
          <h2 className="text-[20px] font-medium text-[var(--color-archive-ink)]">
            {mode === 'bookmarks'
              ? strings.bookmarksEmptyTitle
              : hasActiveFilter
                ? strings.noResultsTitle
                : strings.recentEmptyTitle}
          </h2>
          <p className="text-[15px] text-[var(--color-archive-muted)] max-w-[48ch] leading-relaxed">
            {mode === 'bookmarks'
              ? strings.bookmarksEmptyBody
              : hasActiveFilter
                ? strings.noResultsBody
                : strings.recentEmptyBody}
          </p>
          {mode === 'bookmarks' && onBrowseRecent && (
            <button
              type="button"
              onClick={onBrowseRecent}
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-[var(--color-archive-ink)] underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors cursor-pointer"
            >
              <span>{strings.browseArchive}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
          {mode === 'recent' && hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-[var(--color-archive-ink)] underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors cursor-pointer"
            >
              <span>{strings.clearFilter}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-archive-line)]">
          {filtered.map((article) => {
            const loc = article.locales[language];
            const isSaved = bookmarkedIds.has(article.id);
            const isCompleted = completedIds.has(article.id);
            const isSeriesItem = typeof article.seriesOrder === 'number';
            return (
              <article key={article.id} className="py-7 sm:py-9 group">
                <div className="flex items-start justify-between gap-3 sm:gap-5">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--color-archive-muted)] tabular-nums">
                      {isSeriesItem && (
                        <>
                          <span className="font-mono text-[11.5px] text-[var(--color-archive-ink)]/85">
                            {strings.partPrefix(article.seriesOrder!)}
                          </span>
                          <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                        </>
                      )}
                      <span>{loc.categoryLabel}</span>
                      <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                      <span>{article.updatedAt}</span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                          <span className="text-[var(--color-archive-ink)]/80">{strings.completedLabel}</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.slug)}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--color-archive-ink)] group-hover:text-white transition-colors leading-snug break-words">
                        {loc.title}
                      </h2>
                      <p className="mt-2 text-[14.5px] sm:text-[15px] text-[var(--color-archive-muted)] leading-relaxed max-w-[62ch] break-words">
                        {loc.summary}
                      </p>
                    </button>

                    {article.tags.length > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--color-archive-subtle)]">
                        {article.tags.map((tagId) =>
                          onSelectTag && mode === 'recent' ? (
                            <button
                              key={tagId}
                              type="button"
                              onClick={() => onSelectTag(selectedTag === tagId ? null : tagId)}
                              className={`transition-colors cursor-pointer ${
                                selectedTag === tagId
                                  ? 'text-[var(--color-archive-ink)] underline underline-offset-4 decoration-white/50'
                                  : 'hover:text-[var(--color-archive-muted)]'
                              }`}
                            >
                              #{getTagLabel(tagId, language)}
                            </button>
                          ) : (
                            <span key={tagId}>#{getTagLabel(tagId, language)}</span>
                          )
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.slug)}
                      className="pt-1.5 inline-flex items-center gap-1.5 text-[13px] text-[var(--color-archive-ink)]/75 hover:text-white transition-colors cursor-pointer"
                    >
                      <span>{strings.openArticle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    {isSeriesItem && (
                      <button
                        type="button"
                        onClick={() => onToggleComplete(article.id)}
                        aria-label={isCompleted ? strings.completedLabel : strings.markComplete}
                        title={isCompleted ? strings.completedLabel : strings.markComplete}
                        className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isCompleted
                            ? 'text-[var(--color-archive-ink)] hover:bg-white/10'
                            : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)] hover:bg-white/8'
                        }`}
                      >
                        <Check className="w-4 h-4" strokeWidth={isCompleted ? 2.4 : 1.75} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(article.id)}
                      aria-label={isSaved ? strings.removeBookmark : strings.saveBookmark}
                      title={isSaved ? strings.savedBookmark : strings.saveBookmark}
                      className={`w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[var(--color-archive-ink)] hover:bg-white/10'
                          : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-ink)] hover:bg-white/8'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
