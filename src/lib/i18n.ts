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
  recentEmptyTitle: string;
  recentEmptyBody: string;
  bookmarksHeading: string;
  bookmarksSubtitle: string;
  bookmarksEmptyTitle: string;
  bookmarksEmptyBody: string;
  browseArchive: string;
  filterAll: string;
  categories: Record<ArticleCategory, string>;
  resultsFor: string;
  resultsCount: (count: number) => string;
  noResultsTitle: string;
  noResultsBody: string;
  searchPromptTitle: string;
  searchPromptBody: string;
  trySearching: string;
  suggestedQueries: string[];
  bm25ScoreLabel: string;
  matchedLabel: string;
  rankingDetails: string;
  hideDetails: string;
  bm25FormulaHint: string;
  k1Label: string;
  bLabel: string;
  tokensLabel: string;
  docLengthLabel: string;
  avgDocLengthLabel: string;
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
  tagsLabel: string;
  allTags: string;
  clearFilter: string;
  connectionsHeading: string;
  buildsOnLabel: string;
  builtUponByLabel: string;
  sharedTagLinksLabel: string;
  markComplete: string;
  completedLabel: string;
  seriesProgressLabel: (done: number, total: number) => string;
  seriesSubtitle: string;
  partPrefix: (order: number) => string;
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
    recentSubtitle: 'Long-form reading notes on the ideas, proofs, and quirks behind modern AI.',
    recentEmptyTitle: 'No articles yet',
    recentEmptyBody: 'New monographs will appear here as they are added to the archive.',
    bookmarksHeading: 'Bookmarks',
    bookmarksSubtitle: 'Kept locally in this browser for a second read.',
    bookmarksEmptyTitle: 'Nothing saved yet',
    bookmarksEmptyBody: 'Bookmark any piece while reading to leave a quiet trail back to it.',
    browseArchive: 'Browse Recent Updates',
    filterAll: 'All',
    categories: {
      architecture: 'Architecture',
      optimization: 'Optimization',
      'sequence-modeling': 'Sequence Modeling',
      'information-theory': 'Information Theory',
    },
    resultsFor: 'Search results',
    resultsCount: (count) => `${count} ${count === 1 ? 'article' : 'articles'} ranked by BM25`,
    noResultsTitle: 'No matching articles found',
    noResultsBody: 'Try different technical terms, model names, or concepts from the archive.',
    searchPromptTitle: 'Search the archive',
    searchPromptBody: 'Enter a concept, paper title, or mathematical term to rank monographs locally with BM25.',
    trySearching: 'Suggested queries',
    suggestedQueries: ['softmax', 'SLERP', 'dynamic chunking', 'TIES-Merging', 'BPE', 'positional encoding'],
    bm25ScoreLabel: 'BM25',
    matchedLabel: 'Matched',
    rankingDetails: 'BM25 scoring details',
    hideDetails: 'Hide scoring details',
    bm25FormulaHint: 'Okapi BM25 with non-negative Lucene IDF across weighted title, heading, keyword, and body fields.',
    k1Label: 'k1 (TF saturation)',
    bLabel: 'b (length norm)',
    tokensLabel: 'tokens',
    docLengthLabel: 'Doc length',
    avgDocLengthLabel: 'Avg length',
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
    tagsLabel: 'Tags',
    allTags: 'All tags',
    clearFilter: 'Reset filter',
    connectionsHeading: 'Connections',
    buildsOnLabel: 'Builds on',
    builtUponByLabel: 'Extended by',
    sharedTagLinksLabel: 'Connected via tags',
    markComplete: 'Mark complete',
    completedLabel: 'Completed',
    seriesProgressLabel: (done, total) => `${done} / ${total} completed`,
    seriesSubtitle: 'Seven notebooks moving from surprise and coding to rate-distortion and how models learn.',
    partPrefix: (order) => `Part ${String(order).padStart(2, '0')}`,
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
    recentSubtitle: 'AI・ML・LLMの数理と発想を、手を動かしながらたどる解説ノート。',
    recentEmptyTitle: 'まだ記事がありません',
    recentEmptyBody: '新しい解説ノートが追加されると、ここに表示されます。',
    bookmarksHeading: 'ブックマーク',
    bookmarksSubtitle: 'あとで読み返したい記事を、このブラウザに残しておけます。',
    bookmarksEmptyTitle: 'まだ何も保存されていません',
    bookmarksEmptyBody: '気になった記事を保存しておくと、いつでもここから開けます。',
    browseArchive: '最近の更新を見る',
    filterAll: 'すべて',
    categories: {
      architecture: 'アーキテクチャ',
      optimization: '最適化・統合',
      'sequence-modeling': '系列モデリング',
      'information-theory': '情報理論',
    },
    resultsFor: '検索結果',
    resultsCount: (count) => `BM25スコア順に ${count} 件表示`,
    noResultsTitle: '一致する記事が見つかりませんでした',
    noResultsBody: '別の専門用語やモデル名、英語または日本語のキーワードで試してみてください。',
    searchPromptTitle: 'アーカイブを検索',
    searchPromptBody: '概念名や論文タイトル、数理用語を入力すると、ブラウザ内のBM25で記事を順位付けします。',
    trySearching: '検索キーワードの例',
    suggestedQueries: ['自己注意', 'タスクベクトル', '動的チャンキング', 'TIES-Merging', 'トークナイザー', 'SLERP'],
    bm25ScoreLabel: 'BM25',
    matchedLabel: '一致語',
    rankingDetails: 'BM25スコアの内訳',
    hideDetails: '内訳を閉じる',
    bm25FormulaHint: 'タイトル・見出し・キーワード・本文に重み付けを行い、非負Lucene IDFを用いたOkapi BM25で順位付けしています。',
    k1Label: 'k1（TF飽和）',
    bLabel: 'b（文書長補正）',
    tokensLabel: 'トークン',
    docLengthLabel: '文書長',
    avgDocLengthLabel: '平均文書長',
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
    tagsLabel: 'タグ',
    allTags: 'すべてのタグ',
    clearFilter: '絞り込みを解除',
    connectionsHeading: '関連・つながり',
    buildsOnLabel: 'この理論の土台',
    builtUponByLabel: 'この理論を発展させた記事',
    sharedTagLinksLabel: '共通タグでつながる記事',
    markComplete: '完了として記録',
    completedLabel: '完了済み',
    seriesProgressLabel: (done, total) => `${done} / ${total} 完了`,
    seriesSubtitle: '「驚き」を測るところから始めて、符号化・レート歪み・学習理論まで証明を端折らずに歩く全7部。',
    partPrefix: (order) => `第${String(order).padStart(2, '0')}部`,
  },
};
