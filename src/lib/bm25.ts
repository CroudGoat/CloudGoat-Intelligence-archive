import type {
  Article,
  Bm25Params,
  Bm25Result,
  Bm25TermContribution,
  ContentBlock,
  Language,
} from '../types/archive';
import { stripInlineMarkdown, stripTexToPlain } from './markdownParser';
import { getTagLabel } from '../data/tags';

export const DEFAULT_BM25_PARAMS: Bm25Params = {
  k1: 1.5,
  b: 0.75,
};

const EN_STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'for', 'from',
  'has', 'have', 'if', 'in', 'into', 'is', 'it', 'its', 'of', 'on', 'or',
  'such', 'that', 'the', 'their', 'then', 'there', 'these', 'they', 'this',
  'to', 'was', 'were', 'will', 'with', 'we', 'you', 'can', 'also', 'which',
  'not', 'than', 'more', 'most', 'only', 'both', 'each', 'when', 'where',
]);

const JA_STOPWORDS = new Set([
  'の', 'に', 'は', 'を', 'た', 'が', 'で', 'て', 'と', 'し', 'れ', 'さ',
  'ある', 'いる', 'も', 'する', 'から', 'な', 'こと', 'として', 'い', 'や',
  'など', 'なっ', 'ない', 'この', 'ため', 'その', 'あっ', 'よう', 'また',
  'もの', 'という', 'あり', 'まで', 'られ', 'なる', 'へ', 'か', 'だ', 'これ',
  'によって', 'により', 'おり', 'より', 'による', 'ず', 'なり', 'られる',
  'において', 'ば', 'なかっ', 'なく', 'しかし', 'について', 'せ', 'だっ',
  'その後', 'できる', 'それ', 'う', 'ので', 'なお', 'のみ', 'でき', 'つつ',
  'および', 'です', 'ます', 'した', 'して', 'する', 'れる',
]);

const CJK_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const LATIN_WORD_REGEX = /[a-z0-9]+(?:[-_./+][a-z0-9]+)*/gi;
const CJK_RUN_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g;

// Both indexing and querying use this helper so a token matched on one side
// can always be produced on the other. Single-letter Latin terms are kept
// intentionally (queries such as "R" are meaningful in this corpus).
function tokenizeLatin(text: string): string[] {
  const latinMatches = text.match(LATIN_WORD_REGEX);
  if (!latinMatches) return [];
  const tokens: string[] = [];
  for (const match of latinMatches) {
    const cleaned = match.replace(/^[-_./+]+|[-_./+]+$/g, '');
    if (!cleaned) continue;
    if (!EN_STOPWORDS.has(cleaned)) {
      tokens.push(cleaned);
    }
    if (/[-_./+]/.test(cleaned)) {
      for (const part of cleaned.split(/[-_./+]+/)) {
        if (part && !EN_STOPWORDS.has(part)) {
          tokens.push(part);
        }
      }
    }
  }
  return tokens;
}

type SegmenterLike = {
  segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
};

let jaSegmenter: SegmenterLike | null | undefined;

function getJaSegmenter(): SegmenterLike | null {
  if (jaSegmenter !== undefined) return jaSegmenter;
  try {
    const IntlWithSegmenter = Intl as unknown as {
      Segmenter?: new (locale: string, opts: { granularity: string }) => SegmenterLike;
    };
    if (typeof IntlWithSegmenter.Segmenter === 'function') {
      jaSegmenter = new IntlWithSegmenter.Segmenter('ja', { granularity: 'word' });
    } else {
      jaSegmenter = null;
    }
  } catch {
    jaSegmenter = null;
  }
  return jaSegmenter;
}

/**
 * Tokenizes mixed English/Japanese text into normalized terms for BM25 scoring.
 * - Preserves hyphenated technical terms (e.g. "h-net", "ties-merging") and also emits split parts.
 * - Keeps single-character Latin terms so short technical queries still match.
 * - Segments Japanese words via Intl.Segmenter and adds CJK bigrams so compound terms match reliably.
 */
export function tokenize(raw: string): string[] {
  if (!raw) return [];
  const text = raw.normalize('NFKC').toLowerCase();
  const tokens: string[] = [];

  // 1. Latin / numeric / hyphenated technical tokens
  tokens.push(...tokenizeLatin(text));

  // 2. Japanese / CJK runs
  if (CJK_REGEX.test(text)) {
    const runs = text.match(CJK_RUN_REGEX);
    if (runs) {
      const segmenter = getJaSegmenter();
      for (const run of runs) {
        if (segmenter) {
          for (const seg of segmenter.segment(run)) {
            if (!seg.isWordLike) continue;
            const word = seg.segment.trim();
            if (!word || JA_STOPWORDS.has(word)) continue;
            // Skip isolated single hiragana particles
            if (word.length === 1 && /^[\u3040-\u309f]$/.test(word)) continue;
            tokens.push(word);
          }
        }
        // Add character bigrams for partial Japanese compound matching
        if (run.length >= 2) {
          for (let i = 0; i < run.length - 1; i++) {
            const bg = run.slice(i, i + 2);
            if (!JA_STOPWORDS.has(bg)) {
              tokens.push(bg);
            }
          }
        } else if (!JA_STOPWORDS.has(run) && !/^[\u3040-\u309f]$/.test(run)) {
          tokens.push(run);
        }
      }
    }
  }

  return tokens;
}

/**
 * Extracts user-facing query tokens (deduplicated) without emitting redundant overlapping bigrams
 * unless the query term itself is pure Japanese longer than 2 chars without segmenter hits.
 */
export function tokenizeQuery(raw: string): string[] {
  if (!raw) return [];
  const text = raw.normalize('NFKC').toLowerCase().trim();
  if (!text) return [];

  const unique = new Set<string>();

  for (const token of tokenizeLatin(text)) {
    unique.add(token);
  }

  if (CJK_REGEX.test(text)) {
    const runs = text.match(CJK_RUN_REGEX);
    if (runs) {
      const segmenter = getJaSegmenter();
      for (const run of runs) {
        let addedForRun = false;
        if (segmenter) {
          for (const seg of segmenter.segment(run)) {
            if (!seg.isWordLike) continue;
            const word = seg.segment.trim();
            if (!word || JA_STOPWORDS.has(word)) continue;
            if (word.length === 1 && /^[\u3040-\u309f]$/.test(word)) continue;
            unique.add(word);
            addedForRun = true;
          }
        }
        // Fallback or additional precision for compound kanji/katakana terms
        if (!addedForRun || run.length >= 4) {
          if (run.length >= 2) {
            for (let i = 0; i < run.length - 1; i++) {
              const bg = run.slice(i, i + 2);
              if (!JA_STOPWORDS.has(bg)) {
                unique.add(bg);
              }
            }
          } else if (!JA_STOPWORDS.has(run)) {
            unique.add(run);
          }
        }
      }
    }
  }

  return Array.from(unique);
}

function blockToText(block: ContentBlock): string {
  switch (block.type) {
    case 'subheading':
      return stripInlineMarkdown(block.text);
    case 'paragraph':
      return stripInlineMarkdown(block.text);
    case 'equation':
      return [
        block.label,
        stripTexToPlain(block.formula),
        block.caption ? stripInlineMarkdown(block.caption) : undefined,
      ]
        .filter(Boolean)
        .join(' ');
    case 'list':
      return block.items.map(stripInlineMarkdown).join(' ');
    case 'table':
      return [
        block.caption ? stripInlineMarkdown(block.caption) : undefined,
        block.headers.map(stripInlineMarkdown).join(' '),
        block.rows.map((r) => r.map(stripInlineMarkdown).join(' ')).join(' '),
      ]
        .filter(Boolean)
        .join(' ');
    case 'code':
      return [block.caption, block.code].filter(Boolean).join(' ');
    case 'diagram':
      return stripInlineMarkdown(block.caption);
    case 'note':
      return `${block.title} ${stripInlineMarkdown(block.text)}`;
  }
}

interface IndexedPassage {
  heading: string;
  text: string;
  tokens: Set<string>;
}

interface IndexedDocument {
  article: Article;
  termFreqs: Map<string, number>;
  docLength: number;
  passages: IndexedPassage[];
}

export interface Bm25Index {
  language: Language;
  documents: IndexedDocument[];
  docFreqs: Map<string, number>;
  avgDocLength: number;
  totalDocs: number;
}

function addWeightedTokens(freqMap: Map<string, number>, text: string, weight: number): number {
  const toks = tokenize(text);
  for (const tok of toks) {
    freqMap.set(tok, (freqMap.get(tok) ?? 0) + weight);
  }
  return toks.length;
}

/**
 * Builds a weighted Okapi BM25 inverted index for the chosen display language,
 * also indexing the alternate language's title & keywords so bilingual queries always hit.
 */
export function buildBm25Index(articles: Article[], language: Language): Bm25Index {
  const otherLang: Language = language === 'en' ? 'ja' : 'en';
  const documents: IndexedDocument[] = [];
  const docFreqs = new Map<string, number>();
  let totalLength = 0;

  for (const article of articles) {
    const loc = article.locales[language];
    const alt = article.locales[otherLang];
    const termFreqs = new Map<string, number>();
    const passages: IndexedPassage[] = [];

    let rawLength = 0;
    rawLength += addWeightedTokens(termFreqs, loc.title, 3.0);
    rawLength += addWeightedTokens(termFreqs, loc.subtitle, 2.0);
    rawLength += addWeightedTokens(termFreqs, loc.summary, 2.0);
    rawLength += addWeightedTokens(termFreqs, loc.keywords.join(' '), 2.5);
    rawLength += addWeightedTokens(
      termFreqs,
      article.tags.map((t) => getTagLabel(t, language)).join(' '),
      2.2
    );
    rawLength += addWeightedTokens(termFreqs, loc.categoryLabel, 1.5);
    rawLength += addWeightedTokens(termFreqs, article.authors, 1.2);
    rawLength += addWeightedTokens(termFreqs, article.paperRef, 1.2);

    // Cross-lingual bridge for title/keywords/tags so searching in either language works naturally
    addWeightedTokens(termFreqs, alt.title, 1.5);
    addWeightedTokens(termFreqs, alt.keywords.join(' '), 1.4);
    addWeightedTokens(
      termFreqs,
      article.tags.map((t) => getTagLabel(t, otherLang)).join(' '),
      1.6
    );

    passages.push({
      heading: loc.title,
      text: loc.summary,
      tokens: new Set(tokenize(`${loc.title} ${loc.subtitle} ${loc.summary}`)),
    });

    for (const section of loc.sections) {
      rawLength += addWeightedTokens(termFreqs, section.heading, 2.0);
      for (const block of section.blocks) {
        const txt = blockToText(block);
        rawLength += addWeightedTokens(termFreqs, txt, 1.0);
        if (
          block.type === 'paragraph' ||
          block.type === 'note' ||
          block.type === 'list' ||
          block.type === 'table' ||
          block.type === 'equation'
        ) {
          const passageText =
            block.type === 'paragraph' || block.type === 'note'
              ? stripInlineMarkdown(block.text)
              : txt;
          passages.push({
            heading: `${section.number}. ${section.heading}`,
            text: passageText,
            tokens: new Set(tokenize(`${section.heading} ${txt}`)),
          });
        }
      }
    }

    for (const term of termFreqs.keys()) {
      docFreqs.set(term, (docFreqs.get(term) ?? 0) + 1);
    }

    documents.push({
      article,
      termFreqs,
      docLength: Math.max(1, rawLength),
      passages,
    });
    totalLength += Math.max(1, rawLength);
  }

  return {
    language,
    documents,
    docFreqs,
    avgDocLength: documents.length > 0 ? totalLength / documents.length : 1,
    totalDocs: documents.length,
  };
}

function selectBestSnippet(
  doc: IndexedDocument,
  queryTokens: string[],
  rawQuery: string,
  fallbackSummary: string
): { snippet: string; heading?: string } {
  const lowerRaw = rawQuery.normalize('NFKC').toLowerCase().trim();
  let bestScore = -1;
  let bestPassage: IndexedPassage | null = null;

  for (const passage of doc.passages) {
    const lowerText = passage.text.normalize('NFKC').toLowerCase();
    let score = 0;

    if (lowerRaw.length >= 2 && lowerText.includes(lowerRaw)) {
      score += 5;
    }

    for (const qt of queryTokens) {
      if (passage.tokens.has(qt) || lowerText.includes(qt)) {
        score += 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestPassage = passage;
    }
  }

  if (!bestPassage || bestScore <= 0) {
    return { snippet: fallbackSummary };
  }

  const text = bestPassage.text;
  const maxLen = doc.article.locales.ja.summary === fallbackSummary ? 120 : 210;
  if (text.length <= maxLen) {
    return { snippet: text, heading: bestPassage.heading };
  }

  // Center excerpt around earliest match
  const lowerText = text.toLowerCase();
  let hitIndex = lowerRaw.length >= 2 ? lowerText.indexOf(lowerRaw) : -1;
  if (hitIndex === -1) {
    for (const qt of queryTokens) {
      const idx = lowerText.indexOf(qt);
      if (idx !== -1 && (hitIndex === -1 || idx < hitIndex)) {
        hitIndex = idx;
      }
    }
  }

  if (hitIndex === -1) {
    return { snippet: `${text.slice(0, maxLen).trim()}…`, heading: bestPassage.heading };
  }

  const start = Math.max(0, hitIndex - Math.floor(maxLen * 0.35));
  const end = Math.min(text.length, start + maxLen);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return {
    snippet: `${prefix}${text.slice(start, end).trim()}${suffix}`,
    heading: bestPassage.heading,
  };
}

/**
 * Runs Okapi BM25 ranking with non-negative Lucene IDF:
 *   IDF(t) = ln(1 + (N - n(t) + 0.5) / (n(t) + 0.5))
 *   BM25(D, Q) = sum_{t in Q} IDF(t) * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * |D| / avgdl))
 */
export function searchBm25(
  index: Bm25Index,
  query: string,
  params: Bm25Params = DEFAULT_BM25_PARAMS
): Bm25Result[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const queryTokens = tokenizeQuery(trimmed);
  if (queryTokens.length === 0) return [];

  const { k1, b } = params;
  const N = index.totalDocs;
  const avgdl = index.avgDocLength;
  const results: Bm25Result[] = [];
  const prefixDfCache = new Map<string, number>();

  for (const doc of index.documents) {
    const lengthNorm = 1 - b + b * (doc.docLength / avgdl);
    const breakdown: Bm25TermContribution[] = [];
    const matchedTerms: string[] = [];
    let totalScore = 0;

    for (const term of queryTokens) {
      let tf = doc.termFreqs.get(term) ?? 0;

      // Support prefix matching for English/acronym queries >= 3 chars (e.g. "attent" -> "attention")
      if (tf === 0 && !CJK_REGEX.test(term) && term.length >= 3) {
        let prefixTf = 0;
        for (const [docTerm, docTf] of doc.termFreqs.entries()) {
          if (docTerm.startsWith(term)) {
            prefixTf += docTf * 0.7;
          }
        }
        tf = prefixTf;
      }

      if (tf <= 0) continue;

      let df = index.docFreqs.get(term);
      if (df === undefined) {
        df = prefixDfCache.get(term);
        if (df === undefined) {
          df = index.documents.reduce((count, candidate) => {
            for (const candidateTerm of candidate.termFreqs.keys()) {
              if (candidateTerm.startsWith(term)) return count + 1;
            }
            return count;
          }, 0);
          prefixDfCache.set(term, df);
        }
      }
      if (df <= 0) continue;

      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const numerator = tf * (k1 + 1);
      const denominator = tf + k1 * lengthNorm;
      const contribution = idf * (numerator / denominator);

      totalScore += contribution;
      matchedTerms.push(term);
      breakdown.push({
        term,
        tf: Number(tf.toFixed(1)),
        docFreq: df,
        idf: Number(idf.toFixed(3)),
        contribution: Number(contribution.toFixed(3)),
      });
    }

    if (totalScore > 0) {
      const { snippet, heading } = selectBestSnippet(
        doc,
        queryTokens,
        trimmed,
        doc.article.locales[index.language].summary
      );
      breakdown.sort((a, bItem) => bItem.contribution - a.contribution);
      results.push({
        article: doc.article,
        score: Number(totalScore.toFixed(3)),
        docLength: doc.docLength,
        matchedTerms,
        snippet,
        snippetHeading: heading,
        breakdown,
      });
    }
  }

  results.sort((a, bItem) => bItem.score - a.score);
  return results;
}

/**
 * Splits text into segments marking substrings that match the user query or BM25 matched terms.
 */
export function highlightSegments(
  text: string,
  terms: string[],
  rawQuery: string
): Array<{ text: string; matched: boolean }> {
  const candidates = new Set<string>();
  const trimmedRaw = rawQuery.trim();
  if (trimmedRaw.length >= 2) {
    candidates.add(trimmedRaw);
  }
  for (const t of terms) {
    if (t.length >= 2) candidates.add(t);
  }

  const ordered = Array.from(candidates).sort((a, b) => b.length - a.length);
  if (ordered.length === 0) return [{ text, matched: false }];

  const escaped = ordered.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      matched: ordered.some((cand) => cand.toLowerCase() === part.toLowerCase()),
    }));
}
