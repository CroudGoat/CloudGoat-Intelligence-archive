import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, Copy } from 'lucide-react';
import type { Article, ContentBlock, Language } from '../types/archive';
import type { UiStrings } from '../lib/i18n';
import { stripInlineMarkdown } from '../lib/markdownParser';
import { ArchitectureDiagram } from './ArchitectureDiagrams';
import { MathTex } from './MathTex';

/**
 * Finds the closing `$` of inline TeX, rejecting currency ranges such as `$5–$10`.
 * Returns -1 when no valid inline math starts at `start`.
 */
export function findInlineMathEnd(text: string, start: number): number {
  if (text[start] !== '$' || text[start + 1] === '$') return -1;
  if (text[start + 1] === undefined || /\s/.test(text[start + 1])) return -1;

  let end = start + 1;
  while (end < text.length) {
    if (text[end] === '\\' && end + 1 < text.length) {
      end += 2;
      continue;
    }
    if (text[end] === '\n') return -1;
    if (text[end] === '$') break;
    end++;
  }

  if (end <= start + 1 || end >= text.length) return -1;
  if (/\s/.test(text[end - 1])) return -1;

  const expression = text.slice(start + 1, end);
  if (/^\d/.test(expression) && /\d/.test(text[end + 1] ?? '')) return -1;
  return end;
}

function sanitizeInlineUrl(raw: string, allowMailto: boolean): string | null {
  const url = raw.trim();
  if (!url) return null;
  const scheme = url.match(/^([a-z][a-z0-9+.-]*):/i)?.[1].toLowerCase();
  if (!scheme) return url;
  if (scheme === 'http' || scheme === 'https') return url;
  if (allowMailto && scheme === 'mailto') return url;
  return null;
}

function parseInlineLink(
  text: string,
  bracketStart: number
): { label: string; url: string; end: number } | null {
  let depth = 0;
  let close = -1;
  for (let i = bracketStart; i < text.length; i++) {
    if (text[i] === '\\') {
      i++;
      continue;
    }
    if (text[i] === '[') {
      depth++;
    } else if (text[i] === ']') {
      depth--;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close === -1 || text[close + 1] !== '(') return null;

  let parenDepth = 0;
  let end = -1;
  for (let i = close + 2; i < text.length; i++) {
    if (text[i] === '\\') {
      i++;
      continue;
    }
    if (text[i] === '(') {
      parenDepth++;
    } else if (text[i] === ')') {
      if (parenDepth === 0) {
        end = i;
        break;
      }
      parenDepth--;
    }
  }
  if (end === -1) return null;

  const url = text.slice(close + 2, end).trim();
  if (!url) return null;
  return { label: text.slice(bracketStart + 1, close), url, end: end + 1 };
}

/**
 * Safely renders **bold**, *italic*, `code`, links, images, and inline TeX `$...$`
 * as React nodes without raw HTML injection.
 */
export function parseInlineNodes(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let buffer = '';
  let i = 0;

  const flush = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = '';
    }
  };

  while (i < text.length) {
    const ch = text[i];

    // Escaped dollar sign `\$`
    if (ch === '\\' && text[i + 1] === '$') {
      buffer += '$';
      i += 2;
      continue;
    }

    // Image `![alt](url)`
    if (ch === '!' && text[i + 1] === '[') {
      const link = parseInlineLink(text, i + 1);
      const url = link ? sanitizeInlineUrl(link.url, false) : null;
      if (link && url) {
        flush();
        nodes.push(
          <img
            key={`${keyPrefix}-img-${i}`}
            src={url}
            alt={stripInlineMarkdown(link.label)}
            loading="lazy"
            decoding="async"
            className="inline-block max-w-full h-auto rounded-[12px] border border-[var(--color-archive-line)] align-middle"
          />
        );
        i = link.end;
        continue;
      }
    }

    // Link `[label](url)`
    if (ch === '[') {
      const link = parseInlineLink(text, i);
      const url = link ? sanitizeInlineUrl(link.url, true) : null;
      if (link && url) {
        const external = /^https?:\/\//i.test(url);
        flush();
        nodes.push(
          <a
            key={`${keyPrefix}-l-${i}`}
            href={url}
            target={external ? '_blank' : undefined}
            rel={external ? 'noreferrer noopener' : undefined}
            className="underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors break-words"
          >
            {parseInlineNodes(link.label, `${keyPrefix}-l-${i}`)}
          </a>
        );
        i = link.end;
        continue;
      }
    }

    // Inline code `` `...` ``
    if (ch === '`') {
      const end = text.indexOf('`', i + 1);
      if (end > i + 1) {
        flush();
        nodes.push(
          <code
            key={`${keyPrefix}-c-${i}`}
            className="font-mono text-[0.88em] px-1.5 py-0.5 rounded bg-white/[0.07] text-[#f0efe9] break-words"
          >
            {text.slice(i + 1, end)}
          </code>
        );
        i = end + 1;
        continue;
      }
    }

    // Inline TeX `$...$`
    if (ch === '$') {
      const end = findInlineMathEnd(text, i);
      if (end !== -1) {
        const expr = text.slice(i + 1, end);
        flush();
        nodes.push(<MathTex key={`${keyPrefix}-m-${i}`} tex={expr} displayMode={false} />);
        i = end + 1;
        continue;
      }
    }

    // Bold `**...**`
    if (ch === '*' && text[i + 1] === '*') {
      const end = text.indexOf('**', i + 2);
      if (end > i + 2) {
        flush();
        nodes.push(
          <strong
            key={`${keyPrefix}-b-${i}`}
            className="font-semibold text-[var(--color-archive-ink)]"
          >
            {parseInlineNodes(text.slice(i + 2, end), `${keyPrefix}-b-${i}`)}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    // Italic `*...*`
    if (ch === '*' && text[i + 1] !== '*' && text[i + 1] !== undefined && !/\s/.test(text[i + 1])) {
      const end = text.indexOf('*', i + 1);
      if (end > i + 1 && !/\s/.test(text[end - 1])) {
        flush();
        nodes.push(
          <em key={`${keyPrefix}-i-${i}`}>
            {parseInlineNodes(text.slice(i + 1, end), `${keyPrefix}-i-${i}`)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    buffer += ch;
    i++;
  }

  flush();
  return nodes;
}

function InlineText({ text }: { text: string }) {
  return <>{parseInlineNodes(text, 'r')}</>;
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
    case 'subheading': {
      const Heading = block.level === 4 ? 'h4' : 'h3';
      const headingClass =
        block.level === 4
          ? 'mt-6 sm:mt-7 mb-2 text-[15px] sm:text-[15.5px] font-semibold tracking-[-0.01em] text-[var(--color-archive-ink)] leading-snug'
          : 'mt-7 sm:mt-8 mb-2.5 sm:mb-3 text-[16.5px] sm:text-[17.5px] font-semibold tracking-[-0.01em] text-[var(--color-archive-ink)] leading-snug';
      return (
        <Heading className={headingClass}>
          <InlineText text={block.text} />
        </Heading>
      );
    }

    case 'paragraph':
      return (
        <p className="text-[15px] sm:text-[16px] leading-[1.82] text-[#dfded8] tracking-[0.005em] break-words">
          <InlineText text={block.text} />
        </p>
      );

    case 'equation':
      return (
        <figure className="my-6 sm:my-7 rounded-[12px] bg-[#151515] border border-[var(--color-archive-line)] px-4 sm:px-5 py-4 sm:py-5 max-w-full overflow-hidden">
          {block.label && (
            <div className="text-[11.5px] text-[var(--color-archive-subtle)] mb-2.5 font-sans">
              <InlineText text={block.label} />
            </div>
          )}
          <MathTex tex={block.formula} displayMode />
          {block.caption && (
            <figcaption className="mt-3 text-[12.5px] text-[var(--color-archive-muted)] leading-relaxed break-words">
              <InlineText text={block.caption} />
            </figcaption>
          )}
        </figure>
      );

    case 'list':
      if (block.ordered) {
        return (
          <ol className="my-5 space-y-3 pl-5 list-decimal text-[15px] sm:text-[15.5px] leading-[1.78] text-[#dfded8] marker:text-[var(--color-archive-subtle)]">
            {block.items.map((item, idx) => (
              <li key={idx} className="pl-1 break-words">
                <InlineText text={item} />
              </li>
            ))}
          </ol>
        );
      }
      return (
        <ul className="my-5 space-y-3 pl-5 list-disc text-[15px] sm:text-[15.5px] leading-[1.78] text-[#dfded8] marker:text-[var(--color-archive-subtle)]">
          {block.items.map((item, idx) => (
            <li key={idx} className="pl-1 break-words">
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );

    case 'table':
      return (
        <figure className="my-6 sm:my-7">
          <div className="overflow-x-auto rounded-[12px] border border-[var(--color-archive-line)]">
            <table className="w-full min-w-[540px] text-left text-[13px] sm:text-[13.5px] border-collapse">
              <thead>
                <tr className="bg-[#151515] border-b border-[var(--color-archive-line)]">
                  {block.headers.map((h) => (
                    <th
                      key={h}
                      className="px-3.5 sm:px-4 py-3 font-medium text-[var(--color-archive-ink)] whitespace-nowrap"
                    >
                      <InlineText text={h} />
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
                        className={`px-3.5 sm:px-4 py-3 leading-relaxed tabular-nums ${
                          cIdx === 0
                            ? 'text-[var(--color-archive-ink)] font-medium whitespace-nowrap'
                            : 'text-[var(--color-archive-muted)]'
                        }`}
                      >
                        <InlineText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && (
            <figcaption className="mt-2.5 text-[12.5px] text-[var(--color-archive-subtle)] leading-relaxed">
              <InlineText text={block.caption} />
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
        <figure className="my-7 sm:my-8">
          <div className="overflow-x-auto rounded-[14px] -mx-1 px-1 sm:mx-0 sm:px-0">
            <div className="min-w-[560px] sm:min-w-0">
              <ArchitectureDiagram id={block.diagramId} language={language} />
            </div>
          </div>
          <figcaption className="mt-3 text-[12.5px] text-[var(--color-archive-subtle)] leading-relaxed break-words">
            <InlineText text={block.caption} />
          </figcaption>
        </figure>
      );

    case 'note':
      return (
        <aside className="my-6 sm:my-7 rounded-[12px] bg-[#151515] border border-[var(--color-archive-line)] px-4 sm:px-5 py-4 space-y-1.5">
          <div className="text-[13px] font-semibold text-[var(--color-archive-ink)]">
            <InlineText text={block.title} />
          </div>
          <p className="text-[14px] sm:text-[14.5px] leading-[1.78] text-[var(--color-archive-muted)] break-words">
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

      <div className="w-full max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-20 sm:pb-28 animate-archive-in">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,680px)_240px] gap-10 lg:gap-16 justify-center">
          {/* Main reading column */}
          <article className="min-w-0">
            <button
              type="button"
              onClick={onBackToRecent}
              className="mb-6 sm:mb-8 inline-flex items-center gap-1.5 min-h-[36px] text-[13px] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{strings.navRecent}</span>
            </button>

            <header className="pb-8 sm:pb-10 border-b border-[var(--color-archive-line)]">
              <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 mb-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[var(--color-archive-muted)] tabular-nums">
                  <span>{loc.categoryLabel}</span>
                  <span aria-hidden="true" className="text-[var(--color-archive-subtle)]">·</span>
                  <span>{strings.updatedLabel} {article.updatedAt}</span>
                </div>

                <button
                  type="button"
                  onClick={onToggleBookmark}
                  aria-label={`${isBookmarked ? strings.savedBookmark : strings.saveBookmark} — ${loc.title}`}
                  aria-pressed={isBookmarked}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-[12.5px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isBookmarked
                      ? 'bg-[var(--color-archive-ink)] text-[#0e0e0e] border-transparent font-medium'
                      : 'border-[var(--color-archive-line-strong)] text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)] hover:border-white/30'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
                  <span>{isBookmarked ? strings.savedBookmark : strings.saveBookmark}</span>
                </button>
              </div>

              <h1 tabIndex={-1} className="text-[28px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.025em] text-[var(--color-archive-ink)] leading-[1.16] [text-wrap:balance]">
                {loc.title}
              </h1>

              <p className="mt-3.5 sm:mt-4 text-[15.5px] sm:text-[17.5px] text-[var(--color-archive-muted)] leading-[1.65] max-w-[58ch]">
                {loc.subtitle}
              </p>

              <div className="mt-5 sm:mt-6 text-[12px] sm:text-[12.5px] text-[var(--color-archive-subtle)] font-mono break-words">
                {article.paperRef}
              </div>
            </header>

            {/* Mobile & Tablet collapsible Table of Contents */}
            <details className="lg:hidden mt-6 rounded-[12px] bg-[#151515] border border-[var(--color-archive-line)] group">
              <summary className="px-4 py-3 text-[13px] font-medium text-[var(--color-archive-ink)] flex items-center justify-between cursor-pointer list-none select-none min-h-[44px]">
                <span>{strings.contentsLabel}</span>
                <ChevronDown className="w-4 h-4 text-[var(--color-archive-muted)] transition-transform duration-150 group-open:rotate-180" />
              </summary>
              <nav
                aria-label={strings.contentsLabel}
                className="px-4 pb-4 pt-1 border-t border-[var(--color-archive-line)] space-y-1"
              >
                {loc.sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className={`flex items-baseline gap-2.5 py-2 text-[13.5px] leading-snug transition-colors ${
                      activeSectionId === section.id
                        ? 'text-[var(--color-archive-ink)] font-medium'
                        : 'text-[var(--color-archive-muted)] hover:text-[var(--color-archive-ink)]'
                    }`}
                  >
                    <span className="font-mono text-[11px] text-[var(--color-archive-subtle)] tabular-nums shrink-0">
                      {section.number}
                    </span>
                    <span>{section.heading}</span>
                  </a>
                ))}
              </nav>
            </details>

            {/* Sections */}
            <div className="pt-8 sm:pt-10 space-y-12 sm:space-y-14">
              {loc.sections.map((section) => (
                <section key={section.id} id={section.id} className="scroll-mt-20 sm:scroll-mt-24 space-y-4 sm:space-y-5">
                  <h2 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.015em] text-[var(--color-archive-ink)] leading-snug">
                    <span className="font-mono text-[13.5px] sm:text-[15px] text-[var(--color-archive-subtle)] mr-2.5 sm:mr-3 tabular-nums font-normal">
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
              aria-label={strings.articleNavigationLabel}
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
