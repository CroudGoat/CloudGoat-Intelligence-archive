import { describe, expect, test } from 'bun:test';
import { tokenize, tokenizeQuery } from '../src/lib/bm25';

describe('Latin tokenization', () => {
  test('indexing and queries both keep hyphenated terms and their components', () => {
    for (const term of ['scaled-dot-product', 'ties-merging', 'h-net']) {
      const parts = term.split('-');
      expect(tokenize(term)).toEqual(expect.arrayContaining(parts));
      expect(tokenizeQuery(term)).toEqual(expect.arrayContaining(parts));
    }
  });

  test('indexing and queries both keep single-character terms', () => {
    expect(tokenize('R')).toContain('r');
    expect(tokenizeQuery('R')).toContain('r');
  });

  test('stopwords are excluded on both sides', () => {
    expect(tokenize('the')).toEqual([]);
    expect(tokenizeQuery('the')).toEqual([]);
  });
});
