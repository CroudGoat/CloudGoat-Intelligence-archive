import type { ArticleCategory, Language } from '../types/archive';

export interface UiStrings {
  brand: string;
  navRecent: string;
  navBookmarks: string;
  heroTitle: string;
  searchPlaceholder: string;
  searchButtonLabel: string;
  clearSearch: string;
  backHome: string;
  recentHeading: string;
  recentSubtitle: string;
  bookmarksHeading: string;
  bookmarksSubtitle: string;
  bookmarksEmptyTitle: string;
  bookmarksEmptyBody: string;
  recentEmptyTitle: string;
  recentEmptyBody: string;
  browseArchive: string;
  filterAll: string;
  categories: Record<ArticleCategory, string>;
  resultsFor: string;
  resultsCount: (count: number) => string;
  searchPromptTitle: string;
  searchPromptBody: string;
  noResultsTitle: string;
  noResultsBody: string;
  trySearching: string;
  suggestedQueries: string[];
  bm25ScoreLabel: string;
  matchedLabel: string;
  rankingDetails: string;
  hideDetails: string;
  bm25FormulaHint: string;
  docLengthLabel: string;
  avgDocLengthLabel: string;
  k1Label: string;
  bLabel: string;
  tokensLabel: string;
  resetParams: string;
  tableTerm: string;
  tableTf: string;
  tableDf: string;
  tableIdf: string;
  tableContribution: string;
  saveBookmark: string;
  savedBookmark: string;
  removeBookmark: string;
  contentsLabel: string;
  sourcePaperLabel: string;
  referencesLabel: string;
  updatedLabel: string;
  previousArticle: string;
  nextArticle: string;
  openArticle: string;
  quickTopicsLabel: string;
  primaryNavigationLabel: string;
  languageSwitcherLabel: string;
  filterArticlesLabel: string;
  articleNavigationLabel: string;
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  en: {
    brand: 'Intelligence archive',
    navRecent: 'Recent Updates',
    navBookmarks: 'Bookmarks',
    heroTitle: 'Dive into Intelligence',
    searchPlaceholder: 'What are you looking for?',
    searchButtonLabel: 'Search archive with BM25',
    clearSearch: 'Clear',
    backHome: 'Home',
    recentHeading: 'Recent Updates',
    recentSubtitle: 'Long-form notes and architectural monographs on modern AI, ML, and LLM research.',
    bookmarksHeading: 'Bookmarks',
    bookmarksSubtitle: 'Monographs saved locally in this browser for later reading.',
    bookmarksEmptyTitle: 'No saved articles yet',
    bookmarksEmptyBody: 'Save any monograph while reading or browsing to keep it here for quick reference.',
    recentEmptyTitle: 'No articles in this view yet',
    recentEmptyBody: 'Try another category, or check back as new articles are added to the archive.',
    browseArchive: 'Browse Recent Updates',
    filterAll: 'All',
    categories: {
      architecture: 'Architecture',
      optimization: 'Optimization',
      'sequence-modeling': 'Sequence Modeling',
    },
    resultsFor: 'Search results',
    resultsCount: (count) => `${count} ${count === 1 ? 'article' : 'articles'} ranked by BM25`,
    searchPromptTitle: 'Search the archive',
    searchPromptBody: 'Enter a keyword, concept, or model name to find monographs across the archive.',
    noResultsTitle: 'No matching articles found',
    noResultsBody: 'Try different technical terms, model names, or concepts from the archive.',
    trySearching: 'Suggested queries',
    suggestedQueries: ['softmax', 'SLERP', 'dynamic chunking', 'TIES-Merging', 'BPE', 'positional encoding'],
    bm25ScoreLabel: 'BM25',
    matchedLabel: 'Matched',
    rankingDetails: 'BM25 scoring details',
    hideDetails: 'Hide scoring details',
    bm25FormulaHint: 'Okapi BM25 with non-negative Lucene IDF across weighted title, heading, keyword, and body fields.',
    docLengthLabel: 'Doc length',
    avgDocLengthLabel: 'Avg length',
    k1Label: 'k₁ (TF saturation)',
    bLabel: 'b (Length norm)',
    tokensLabel: 'tokens',
    resetParams: 'Reset defaults',
    tableTerm: 'Term',
    tableTf: 'TF',
    tableDf: 'DF',
    tableIdf: 'IDF',
    tableContribution: 'Score',
    saveBookmark: 'Save',
    savedBookmark: 'Saved',
    removeBookmark: 'Remove',
    contentsLabel: 'Contents',
    sourcePaperLabel: 'Foundational paper',
    referencesLabel: 'References',
    updatedLabel: 'Updated',
    previousArticle: 'Previous',
    nextArticle: 'Next',
    openArticle: 'Read monograph',
    quickTopicsLabel: 'Start with',
    primaryNavigationLabel: 'Primary navigation',
    languageSwitcherLabel: 'Language switcher',
    filterArticlesLabel: 'Filter articles by category',
    articleNavigationLabel: 'Article navigation',
  },
  ja: {
    brand: 'Intelligence archive',
    navRecent: 'Recent Updates',
    navBookmarks: 'Bookmarks',
    heroTitle: '知恵の彼方へ',
    searchPlaceholder: '何を探していますか？',
    searchButtonLabel: 'BM25で記事を検索',
    clearSearch: 'クリア',
    backHome: 'ホーム',
    recentHeading: '最近の更新',
    recentSubtitle: 'AI・ML・LLM研究の中核をなす論文とアーキテクチャの解説記事。',
    bookmarksHeading: 'ブックマーク',
    bookmarksSubtitle: 'このブラウザに保存された記事一覧。',
    bookmarksEmptyTitle: '保存された記事はありません',
    bookmarksEmptyBody: '記事の閲覧中や一覧からブックマークすると、いつでもすぐに読み返せます。',
    recentEmptyTitle: 'この表示の記事はまだありません',
    recentEmptyBody: '別のカテゴリを選ぶか、新しい記事が追加されるまでお待ちください。',
    browseArchive: '最近の更新を見る',
    filterAll: 'すべて',
    categories: {
      architecture: 'アーキテクチャ',
      optimization: '最適化・統合',
      'sequence-modeling': '系列モデリング',
    },
    resultsFor: '検索結果',
    resultsCount: (count) => `BM25スコア順に ${count} 件表示`,
    searchPromptTitle: 'アーカイブを検索',
    searchPromptBody: 'キーワードや概念、モデル名を入力すると、関連する記事を検索できます。',
    noResultsTitle: '一致する記事が見つかりませんでした',
    noResultsBody: '別の専門用語やモデル名、英語または日本語のキーワードで試してみてください。',
    trySearching: '検索キーワードの例',
    suggestedQueries: ['自己注意', 'タスクベクトル', '動的チャンキング', 'TIES-Merging', 'トークナイザー', 'SLERP'],
    bm25ScoreLabel: 'BM25',
    matchedLabel: '一致語',
    rankingDetails: 'BM25スコアの内訳',
    hideDetails: '内訳を閉じる',
    bm25FormulaHint: 'タイトル・見出し・キーワード・本文に重み付けを行い、非負Lucene IDFを用いたOkapi BM25で順位付けしています。',
    docLengthLabel: '文書長',
    avgDocLengthLabel: '平均文書長',
    k1Label: 'k₁（TF飽和）',
    bLabel: 'b（文書長正規化）',
    tokensLabel: 'トークン',
    resetParams: '初期値に戻す',
    tableTerm: 'トークン',
    tableTf: 'TF',
    tableDf: 'DF',
    tableIdf: 'IDF',
    tableContribution: '寄与',
    saveBookmark: '保存',
    savedBookmark: '保存済み',
    removeBookmark: '解除',
    contentsLabel: '目次',
    sourcePaperLabel: '主要論文',
    referencesLabel: '参考文献',
    updatedLabel: '更新',
    previousArticle: '前の記事',
    nextArticle: '次の記事',
    openArticle: '記事を読む',
    quickTopicsLabel: '収録記事',
    primaryNavigationLabel: 'メインナビゲーション',
    languageSwitcherLabel: '言語切り替え',
    filterArticlesLabel: 'カテゴリで記事を絞り込む',
    articleNavigationLabel: '記事ナビゲーション',
  },
};
