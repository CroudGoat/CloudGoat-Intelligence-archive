import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { parseArticleMarkdown } from '../src/lib/markdownParser';

const articlesRoot = path.join(process.cwd(), 'src/content/articles');

describe('article corpus', () => {
  test('every table row has the same number of cells as its header', () => {
    const mismatches: string[] = [];

    for (const entry of fs.readdirSync(articlesRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      for (const language of ['en', 'ja'] as const) {
        const filePath = path.join(articlesRoot, entry.name, `${language}.md`);
        if (!fs.existsSync(filePath)) continue;
        const parsed = parseArticleMarkdown(fs.readFileSync(filePath, 'utf8'), entry.name);
        for (const section of parsed.locale.sections) {
          for (const block of section.blocks) {
            if (block.type !== 'table') continue;
            for (const row of block.rows) {
              if (row.length !== block.headers.length) {
                mismatches.push(
                  `${entry.name}/${language}.md: expected ${block.headers.length} cells, got ${row.length}`
                );
              }
            }
          }
        }
      }
    }

    expect(mismatches).toEqual([]);
  });
});
