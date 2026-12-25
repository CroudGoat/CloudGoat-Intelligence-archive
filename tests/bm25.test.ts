import { describe, expect, test } from 'bun:test';
import type { ContentBlock } from '../src/types/archive';
import { buildBm25Index, searchBm25 } from '../src/lib/bm25';
import { makeArticle } from './helpers';

describe('search result snippets', () => {
  const cases: { label: string; term: string; block: ContentBlock }[] = [
    { label: 'list', term: 'zqxlist', block: { type: 'list', items: ['zqxlist'] } },
    {
      label: 'table',
      term: 'zqxtable',
      block: { type: 'table', headers: ['Term'], rows: [['zqxtable']] },
    },
    { label: 'equation', term: 'zqxmath', block: { type: 'equation', formula: 'zqxmath' } },
    { label: 'note', term: 'zqxnote', block: { type: 'note', title: 'Note', text: 'zqxnote' } },
  ];

  for (const { label, term, block } of cases) {
    test(`includes ${label} content instead of falling back to the summary`, () => {
      const article = makeArticle({
        id: `article-${label}`,
        summary: 'A summary without the term.',
        sections: [{ id: 'section-01', number: '01', heading: 'Section', blocks: [block] }],
      });
      const index = buildBm25Index([article], 'en');
      const [result] = searchBm25(index, term);

      expect(result).toBeDefined();
      expect(result.snippet).toContain(term);
    });
  }
});

describe('prefix query document frequency', () => {
  test('uses the real number of matching documents for the IDF', () => {
    const index = buildBm25Index(
      [
        makeArticle({ id: 'alpha', title: 'Alpha', summary: 'attention mechanism' }),
        makeArticle({ id: 'beta', title: 'Beta', summary: 'attention mechanism' }),
      ],
      'en'
    );
    const results = searchBm25(index, 'atten');

    expect(results).toHaveLength(2);
    for (const result of results) {
      expect(result.breakdown.find((item) => item.term === 'atten')?.docFreq).toBe(2);
    }
  });
});
