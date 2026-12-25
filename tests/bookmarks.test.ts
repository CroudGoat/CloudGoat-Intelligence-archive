import { describe, expect, test } from 'bun:test';
import {
  parseBookmarkedIds,
  serializeBookmarkedIds,
  toggleBookmarkId,
} from '../src/lib/bookmarks';

describe('bookmark storage helpers', () => {
  test('parses only string ids from stored arrays', () => {
    expect(parseBookmarkedIds('["alpha", 3, null, "beta"]')).toEqual(
      new Set(['alpha', 'beta'])
    );
    expect(parseBookmarkedIds('{"alpha":true}')).toEqual(new Set());
    expect(parseBookmarkedIds('not json')).toEqual(new Set());
    expect(parseBookmarkedIds(null)).toEqual(new Set());
  });

  test('round-trips ids and toggles without mutating the original set', () => {
    const original = new Set(['alpha']);
    const added = toggleBookmarkId(original, 'beta');
    const removed = toggleBookmarkId(added, 'alpha');

    expect(added).toEqual(new Set(['alpha', 'beta']));
    expect(removed).toEqual(new Set(['beta']));
    expect(original).toEqual(new Set(['alpha']));
    expect(parseBookmarkedIds(serializeBookmarkedIds(removed))).toEqual(removed);
  });
});
