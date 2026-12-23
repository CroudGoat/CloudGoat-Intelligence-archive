import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, Copy } from 'lucide-react';
import type { Article, ContentBlock, Language } from '../types/archive';
import type { UiStrings } from '../lib/i18n';
import { ArchitectureDiagram } from './ArchitectureDiagrams';

/** Safely renders **bold**, *italic*, and `code` as React nodes (no raw HTML injection). */
function InlineText({ text }: { text: string }) {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);
  const nodes: ReactNode[] = parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-white/[0.07] text-[#f0efe9]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--color-archive-ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
  return <>{nodes}</>;
}

interface ArticleReaderViewProps {
  article: Article;
  prevArticle?: Article;
  nextArticle?: Article;
  language: Language;
  strings: UiStrings;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onOpenArticle: (slug: string) => void;
  onBackToRecent: () => void;
}

function CodeBlock({
  code,
  language,
  caption,
  uiLanguage,
}: {
  code: string;
  language: string;
  caption?: string;
  uiLanguage: Language;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <figure className="my-7">
      <div className="rounded-[12px] bg-[#141414] border border-[var(--color-archive-line)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-archive-line)]">
          <span className="font-mono text-[11.5px] text-[var(--color-archive-subtle)]">
            {language}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{uiLanguage === 'ja' ? 'コピー済み' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{uiLanguage === 'ja' ? 'コピー' : 'Copy'}</span>
              </>
            )}
          </button>
        </div>
        <pre className="p-4 overflow-x-auto text-[13px] leading-[1.65] font-mono text-[#e4e3dc]">
          <code>{code}</code>
        </pre>
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-[12.5px] text-[var(--color-archive-subtle)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function RenderBlock({
  block,
  language,
}: {
  block: ContentBlock;
  language: Language;
}) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p className="text-[16px] leading-[1.82] text-[#dfded8] tracking-[0.005em]">
          <InlineText text={block.text} />
        </p>
      );

    case 'equation':
      return (
        <figure className="my-7 rounded-[12px] bg-[#151515] border border-[var(--color-archive-line)] px-5 py-5 overflow-x-auto">
          {block.label && (
            <div className="text-[11.5px] text-[var(--color-archive-subtle)] mb-2 font-sans">
              {block.label}
            </div>
          )}
          <div className="font-mono text-[14px] sm:text-[15px] text-[#f4f3ee] leading-relaxed whitespace-pre-wrap">
            {block.formula}
          </div>
          {block.caption && (
            <figcaption className="mt-3 text-[12.5px] text-[var(--color-archive-muted)] leading-relaxed">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'list':
      if (block.ordered) {
        return (
          <ol className="my-5 space-y-3 pl-5 list-decimal text-[15.5px] leading-[1.78] text-[#dfded8] marker:text-[var(--color-archive-subtle)]">
            {block.items.map((item, idx) => (
              <li key={idx} className="pl-1">
                <InlineText text={item} />
              </li>
            ))}
          </ol>
        );
      }
      return (
        <ul className="my-5 space-y-3 pl-5 list-disc text-[15.5px] leading-[1.78] text-[#dfded8] marker:text-[var(--color-archive-subtle)]">
          {block.items.map((item, idx) => (
            <li key={idx} className="pl-1">
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );

    case 'table':
      return (
        <figure className="my-7">
          <div className="overflow-x-auto rounded-[12px] border border-[var(--color-archive-line)]">
            <table className="w-full text-left text-[13.5px] border-collapse">
              <thead>
                <tr className="bg-[#151515] border-b border-[var(--color-archive-line)]">
                  {block.headers.map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 font-medium text-[var(--color-archive-ink)] whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-archive-line)]">
                {block.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-white/[0.02] transition-colors">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-4 py-3 leading-relaxed tabular-nums ${
                          cIdx === 0
                            ? 'text-[var(--color-archive-ink)] font-medium'
                            : 'text-[var(--color-archive-muted)]'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && (
            <figcaption className="mt-2.5 text-[12.5px] text-[var(--color-archive-subtle)]">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'code':
      return (
        <CodeBlock
          code={block.code}
          language={block.language}
          caption={block.caption}
          uiLanguage={language}
        />
      );

    case 'diagram':
      return (
        <figure className="my-8">
          <ArchitectureDiagram id={block.diagramId} language={language} />
          <figcaption className="mt-3 text-[12.5px] text-[var(--color-archive-subtle)] leading-relaxed">
            {block.caption}
          </figcaption>
        </figure>
      );

    case 'note':
      return (
        <aside className="my-7 rounded-[12px] bg-[#151515] border border-[var(--color-archive-line)] px-5 py-4 space-y-1.5">
          <div className="text-[13px] font-semibold text-[var(--color-archive-ink)]">
            {block.title}
          </div>
          <p className="text-[14.5px] leading-[1.75] text-[var(--color-archive-muted)]">
            <InlineText text={block.text} />
          </p>
        </aside>
      );
  }
}

export function ArticleReaderView({
  article,
  prevArticle,
  nextArticle,
  language,
  strings,
  isBookmarked,
  onToggleBookmark,
  onOpenArticle,
  onBackToRecent,
}: ArticleReaderViewProps) {
  const loc = article.locales[language];
  const [progress, setProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    loc.sections[0]?.id ?? ''
  );

  useEffect(() => {
    setActiveSectionId(loc.sections[0]?.id ?? '');
  }, [article.id, language]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);

      // Update active section in Table of Contents
      let current = loc.sections[0]?.id ?? '';
      for (const section of loc.sections) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 160) {
            current = section.id;
          }
        }
      }
      setActiveSectionId(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [loc.sections]);

  return (
    <>
      {/* Quiet 2px reading progress hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-40 pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-[var(--color-archive-ink)]/70 transition-[width] duration-100 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="w-full max-w-[1100px] mx-auto px-6 sm:px-8 pt-10 pb-28 animate-archive-in">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,680px)_240px] gap-12 lg:gap-16 justify-center">
          {/* Main reading column */}
          <article className="min-w-0">
            <button
              type="button"
              onClick={onBackToRecent}
              className="mb-8 inline-flex items-center gap-1.5 text-[13px] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{strings.navRecent}</span>
            </button>

            <header className="pb-10 border-b border-[var(--color-archive-line)]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--color-archive-muted)] tabular-nums">
                  <span>{loc.categoryLabel}</span>
                  <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                  <span>{strings.updatedLabel} {article.updatedAt}</span>
                </div>

                <button
                  type="button"
                  onClick={onToggleBookmark}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isBookmarked
                      ? 'bg-[var(--color-archive-ink)] text-[#0e0e0e] border-transparent font-medium'
                      : 'border-[var(--color-archive-line-strong)] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] hover:border-white/30'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                  <span>{isBookmarked ? strings.savedBookmark : strings.saveBookmark}</span>
                </button>
              </div>

              <h1 className="text-[34px] sm:text-[42px] font-semibold tracking-[-0.025em] text-[var(--color-archive-ink)] leading-[1.14] [text-wrap:balance]">
                {loc.title}
              </h1>

              <p className="mt-4 text-[17.5px] text-[var(--color-archive-muted)] leading-[1.6] max-w-[58ch]">
                {loc.subtitle}
              </p>

              <div className="mt-6 text-[12.5px] text-[var(--color-archive-subtle)] font-mono">
                {article.paperRef}
              </div>
            </header>

            {/* Sections */}
            <div className="pt-10 space-y-14">
              {loc.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-5">
                  <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.015em] text-[var(--color-archive-ink)] leading-snug">
                    <span className="font-mono text-[15px] text-[var(--color-archive-subtle)] mr-3 tabular-nums font-normal">
                      {section.number}.
                    </span>
                    {section.heading}
                  </h2>
                  <div className="space-y-4">
                    {section.blocks.map((block, idx) => (
                      <RenderBlock key={idx} block={block} language={language} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* References */}
            <section className="mt-16 pt-10 border-t border-[var(--color-archive-line)]">
              <h2 className="text-[15px] font-semibold text-[var(--color-archive-ink)] mb-5">
                {strings.referencesLabel}
              </h2>
              <ol className="space-y-3.5 text-[13.5px] leading-relaxed text-[var(--color-archive-muted)]">
                {loc.references.map((ref, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="font-mono text-[12px] text-[var(--color-archive-subtle)] tabular-nums pt-0.5 shrink-0">
                      [{idx + 1}]
                    </span>
                    <span>
                      <span className="text-[var(--color-archive-ink)]/90">{ref.authors}</span>{' '}
                      ({ref.year}). <em>{ref.title}</em>. {ref.venue}
                      {ref.arxiv ? ` · ${ref.arxiv}` : ''}.
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Previous / Next navigation */}
            <nav
              aria-label="Article navigation"
              className="mt-14 pt-8 border-t border-[var(--color-archive-line)] grid grid-cols-1 sm:grid-cols-2 gap-6"
            >
              <div>
                {prevArticle && (
                  <button
                    type="button"
                    onClick={() => onOpenArticle(prevArticle.slug)}
                    className="group text-left cursor-pointer"
                  >
                    <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-archive-subtle)] mb-1">
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{strings.previousArticle}</span>
                    </div>
                    <div className="text-[16px] font-medium text-[var(--color-archive-ink)] group-hover:text-white transition-colors">
                      {prevArticle.locales[language].title}
                    </div>
                  </button>
                )}
              </div>
              <div className="sm:text-right">
                {nextArticle && (
                  <button
                    type="button"
                    onClick={() => onOpenArticle(nextArticle.slug)}
                    className="group text-left sm:text-right inline-block cursor-pointer"
                  >
                    <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--color-archive-subtle)] mb-1">
                      <span>{strings.nextArticle}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-[16px] font-medium text-[var(--color-archive-ink)] group-hover:text-white transition-colors">
                      {nextArticle.locales[language].title}
                    </div>
                  </button>
                )}
              </div>
            </nav>
          </article>

          {/* Desktop sticky side rail: Contents & Key Metadata */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-8">
              <div>
                <div className="text-[12px] text-[var(--color-archive-subtle)] mb-3.5">
                  {strings.contentsLabel}
                </div>
                <nav className="space-y-2.5">
                  {loc.sections.map((section) => {
                    const isActive = activeSectionId === section.id;
                    return (
                      <a
                        key={section.id}
                        href={`#${section.id}`}
                        className={`block text-[13px] leading-snug transition-colors ${
                          isActive
                            ? 'text-[var(--color-archive-ink)] font-medium'
                            : 'text-[var(--color-archive-subtle)] hover:text-[var(--color-archive-muted)]'
                        }`}
                      >
                        <span className="font-mono text-[11px] mr-2 tabular-nums">
                          {section.number}
                        </span>
                        {section.heading}
                      </a>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-6 border-t border-[var(--color-archive-line)] space-y-2">
                <div className="text-[12px] text-[var(--color-archive-subtle)]">
                  {strings.sourcePaperLabel}
                </div>
                <div className="text-[12.5px] text-[var(--color-archive-muted)] leading-relaxed">
                  {article.authors}
                </div>
                <div className="text-[11.5px] font-mono text-[var(--color-archive-subtle)]">
                  {article.paperRef}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
