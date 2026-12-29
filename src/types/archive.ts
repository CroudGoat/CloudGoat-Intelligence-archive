export type Language = 'en' | 'ja';

export type ViewMode = 'home' | 'search' | 'recent' | 'bookmarks' | 'article';

export type ArticleCategory =
  | 'architecture'
  | 'optimization'
  | 'sequence-modeling'
  | 'information-theory';

export interface TagDefinition {
  id: string;
  labels: Record<Language, string>;
}

export type DiagramId =
  | 'attention-flow'
  | 'multi-head-split'
  | 'model-merging'
  | 'ties-merging-steps'
  | 'h-net-pipeline'
  | 'h-net-routing-smoothing'
  | 'it-roadmap-flow'
  | 'it-entropy-venn-dpi'
  | 'it-kraft-arithmetic'
  | 'it-ctw-bitsback'
  | 'it-rate-distortion-curve'
  | 'it-channel-coding-packing'
  | 'it-variational-bounds';

export type ContentBlock =
  | {
      type: 'subheading';
      text: string;
      level?: 3 | 4;
    }
  | {
      type: 'paragraph';
      text: string;
    }
  | {
      type: 'equation';
      label?: string;
      formula: string;
      caption?: string;
    }
  | {
      type: 'list';
      ordered?: boolean;
      items: string[];
    }
  | {
      type: 'table';
      caption?: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'code';
      language: string;
      caption?: string;
      code: string;
    }
  | {
      type: 'diagram';
      diagramId: DiagramId;
      caption: string;
    }
  | {
      type: 'note';
      title: string;
      text: string;
    };

export interface ArticleSection {
  id: string;
  number: string;
  heading: string;
  blocks: ContentBlock[];
}

export interface ArticleReference {
  authors: string;
  year: string;
  title: string;
  venue: string;
  arxiv?: string;
}

export interface ArticleLocale {
  title: string;
  subtitle: string;
  summary: string;
  categoryLabel: string;
  readTime: string;
  keywords: string[];
  sections: ArticleSection[];
  references: ArticleReference[];
}

export interface Article {
  id: string;
  slug: string;
  category: ArticleCategory;
  publishedAt: string;
  updatedAt: string;
  paperRef: string;
  authors: string;
  seriesOrder?: number;
  tags: string[];
  buildsOn: string[];
  related: string[];
  locales: Record<Language, ArticleLocale>;
}

export interface Bm25Params {
  k1: number;
  b: number;
}

export interface Bm25TermContribution {
  term: string;
  tf: number;
  docFreq: number;
  idf: number;
  contribution: number;
}

export interface Bm25Result {
  article: Article;
  score: number;
  docLength: number;
  matchedTerms: string[];
  snippet: string;
  snippetHeading?: string;
  breakdown: Bm25TermContribution[];
}
