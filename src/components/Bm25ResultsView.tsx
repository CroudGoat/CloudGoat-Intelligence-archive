import { useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { DEFAULT_BM25_PARAMS, highlightSegments } from '../lib/bm25';
import type { Bm25Params, Bm25Result, Language } from '../types/archive';
import type { UiStrings } from '../lib/i18n';
import { ArticleLink } from './ArticleLink';
import { SearchBox } from './SearchBox';

interface Bm25ResultsViewProps {
  query: string;
  resultQuery: string;
  onQueryChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  results: Bm25Result[];
  avgDocLength: number;
  bm25Params: Bm25Params;
  onParamsChange: (params: Bm25Params) => void;
  language: Language;
  strings: UiStrings;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (id: string) => void;
  onOpenArticle: (slug: string) => void;
}

function SearchMessage({
  title,
  body,
  suggestionsLabel,
  suggestions,
  onSelect,
}: {
  title: string;
  body: string;
  suggestionsLabel: string;
  suggestions: string[];
  onSelect: (term: string) => void;
}) {
  return (
    <div className="py-20 text-left space-y-5">
      <h2 className="text-xl font-medium text-[var(--color-archive-ink)]">{title}</h2>
      <p className="text-[15px] text-[var(--color-archive-muted)] max-w-[52ch] leading-relaxed">
        {body}
      </p>
      <div className="pt-2 space-y-2">
        <div className="text-[12.5px] text-[var(--color-archive-subtle)]">
          {suggestionsLabel}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {suggestions.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => onSelect(term)}
              className="text-[13.5px] text-[var(--color-archive-ink)]/80 hover:text-white underline underline-offset-4 decoration-white/25 hover:decoration-white/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function HighlightedText({
  text,
  terms,
  rawQuery,
}: {
  text: string;
  terms: string[];
  rawQuery: string;
}) {
  const segments = highlightSegments(text, terms, rawQuery);
  return (
    <>
      {segments.map((seg, i) =>
        seg.matched ? (
          <mark
            key={i}
            className="bg-white/15 text-[#ffffff] rounded-[3px] px-0.5 font-medium"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

export function Bm25ResultsView({
  query,
  resultQuery,
  onQueryChange,
  onSearchSubmit,
  results,
  avgDocLength,
  bm25Params,
  onParamsChange,
  language,
  strings,
  bookmarkedIds,
  onToggleBookmark,
  onOpenArticle,
}: Bm25ResultsViewProps) {
  const [showScoringPanel, setShowScoringPanel] = useState(false);

  const isDefaultParams =
    bm25Params.k1 === DEFAULT_BM25_PARAMS.k1 &&
    bm25Params.b === DEFAULT_BM25_PARAMS.b;

  return (
    <div className="w-full max-w-[780px] mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-20 sm:pb-24 animate-archive-in">
      <h1
        tabIndex={-1}
        className="mb-5 sm:mb-6 text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] text-[var(--color-archive-ink)] leading-tight"
      >
        {strings.resultsFor}
      </h1>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {resultQuery.trim().length > 0
          ? results.length === 0
            ? strings.noResultsTitle
            : strings.resultsCount(results.length)
          : ''}
      </div>
      <div className="mb-6 sm:mb-8">
        <SearchBox
          value={query}
          onChange={onQueryChange}
          onSubmit={onSearchSubmit}
          placeholder={strings.searchPlaceholder}
          submitLabel={strings.searchButtonLabel}
          clearLabel={strings.clearSearch}
          variant="compact"
        />
      </div>

      {/* Results summary & expandable BM25 inspector toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--color-archive-line)]">
        <div className="text-[13px] text-[var(--color-archive-muted)] tabular-nums">
          <span>{strings.resultsCount(results.length)}</span>
          {resultQuery.trim().length > 0 && (
            <>
              <span className="mx-2 text-[var(--color-archive-subtle)]" aria-hidden="true">·</span>
              <span className="text-[var(--color-archive-ink)]">“{resultQuery.trim()}”</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowScoringPanel((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{showScoringPanel ? strings.hideDetails : strings.rankingDetails}</span>
          {showScoringPanel ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Collapsible BM25 Parameter Tuning */}
      {showScoringPanel && (
        <div className="py-5 border-b border-[var(--color-archive-line)] space-y-5 animate-archive-in">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-[13px] text-[var(--color-archive-muted)] max-w-[54ch] leading-relaxed">
              {strings.bm25FormulaHint}
            </p>
            {!isDefaultParams && (
              <button
                type="button"
                onClick={() => onParamsChange(DEFAULT_BM25_PARAMS)}
                className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{strings.resetParams}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-[12.5px]">
            <label className="space-y-2 block">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[var(--color-archive-muted)]">{strings.k1Label}</span>
                <span className="font-mono text-[var(--color-archive-ink)] tabular-nums">
                  {bm25Params.k1.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={3.0}
                step={0.05}
                value={bm25Params.k1}
                onChange={(e) =>
                  onParamsChange({ ...bm25Params, k1: Number(e.target.value) })
                }
                className="w-full archive-slider"
              />
            </label>

            <label className="space-y-2 block">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[var(--color-archive-muted)]">{strings.bLabel}</span>
                <span className="font-mono text-[var(--color-archive-ink)] tabular-nums">
                  {bm25Params.b.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={bm25Params.b}
                onChange={(e) =>
                  onParamsChange({ ...bm25Params, b: Number(e.target.value) })
                }
                className="w-full archive-slider"
              />
            </label>

            <div className="flex sm:flex-col justify-between sm:justify-center gap-1 font-mono text-[12px] text-[var(--color-archive-muted)] tabular-nums">
              <span>{strings.avgDocLengthLabel}</span>
              <span className="text-[var(--color-archive-ink)] text-[14px]">
                {Math.round(avgDocLength)} {strings.tokensLabel}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Ranked Results */}
      {resultQuery.trim().length === 0 ? (
        <SearchMessage
          title={strings.searchPromptTitle}
          body={strings.searchPromptBody}
          suggestionsLabel={strings.trySearching}
          suggestions={strings.suggestedQueries}
          onSelect={onSearchSubmit}
        />
      ) : results.length === 0 ? (
        <SearchMessage
          title={strings.noResultsTitle}
          body={strings.noResultsBody}
          suggestionsLabel={strings.trySearching}
          suggestions={strings.suggestedQueries}
          onSelect={onSearchSubmit}
        />
      ) : (
        <div className="divide-y divide-[var(--color-archive-line)]">
          {results.map((result) => {
            const loc = result.article.locales[language];
            const isSaved = bookmarkedIds.has(result.article.id);
            return (
              <article key={result.article.id} className="py-6 sm:py-8 group">
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {/* Unboxed typographic metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--color-archive-muted)] tabular-nums">
                      <span>{loc.categoryLabel}</span>
                      <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                      <span>{result.article.updatedAt}</span>
                      <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                      <span className="font-mono text-[var(--color-archive-ink)]/90">
                        {strings.bm25ScoreLabel} {result.score.toFixed(2)}
                      </span>
                    </div>

                    <ArticleLink
                      slug={result.article.slug}
                      onOpenArticle={onOpenArticle}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.015em] text-[var(--color-archive-ink)] group-hover:text-white transition-colors leading-snug break-words">
                        <HighlightedText
                          text={loc.title}
                          terms={result.matchedTerms}
                          rawQuery={resultQuery}
                        />
                      </h2>
                      <p className="mt-1.5 text-[14px] sm:text-[14.5px] text-[var(--color-archive-muted)] leading-relaxed break-words">
                        {result.snippetHeading && result.snippetHeading !== loc.title && (
                          <span className="text-[var(--color-archive-subtle)] mr-2">
                            {result.snippetHeading} —
                          </span>
                        )}
                        <HighlightedText
                          text={result.snippet}
                          terms={result.matchedTerms}
                          rawQuery={resultQuery}
                        />
                      </p>
                    </ArticleLink>

                    {/* Per-term BM25 breakdown when inspector is open */}
                    {showScoringPanel && result.breakdown.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--color-archive-line)] overflow-x-auto">
                        <div className="text-[11.5px] text-[var(--color-archive-subtle)] mb-2 font-mono tabular-nums">
                          {strings.docLengthLabel}: {result.docLength}
                        </div>
                        <table className="w-full min-w-[340px] max-w-[460px] text-left font-mono text-[12px] tabular-nums">
                          <thead>
                            <tr className="text-[var(--color-archive-subtle)] border-b border-[var(--color-archive-line)]">
                              <th className="py-1.5 pr-4 font-normal">{strings.tableTerm}</th>
                              <th className="py-1.5 pr-4 font-normal text-right">{strings.tableTf}</th>
                              <th className="py-1.5 pr-4 font-normal text-right">{strings.tableDf}</th>
                              <th className="py-1.5 pr-4 font-normal text-right">{strings.tableIdf}</th>
                              <th className="py-1.5 font-normal text-right">{strings.tableContribution}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--color-archive-line)]">
                            {result.breakdown.map((row) => (
                              <tr key={row.term} className="text-[var(--color-archive-muted)]">
                                <td className="py-1.5 pr-4 text-[var(--color-archive-ink)]">{row.term}</td>
                                <td className="py-1.5 pr-4 text-right">{row.tf.toFixed(1)}</td>
                                <td className="py-1.5 pr-4 text-right">{row.docFreq}</td>
                                <td className="py-1.5 pr-4 text-right">{row.idf.toFixed(3)}</td>
                                <td className="py-1.5 text-right text-[var(--color-archive-ink)]">
                                  +{row.contribution.toFixed(3)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(result.article.id)}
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
