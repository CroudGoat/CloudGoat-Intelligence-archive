import { describe, expect, test } from 'bun:test';
import { parseArticleMarkdown } from '../src/lib/markdownParser';
import { articleMarkdown } from './helpers';

const parse = (body: string) => parseArticleMarkdown(articleMarkdown({ body }), 'fixture');

describe('content parsing', () => {
  test('parses H4 headings as level-4 subheadings', () => {
    const parsed = parse('## 01. Intro\n\n### Details\n\n#### Deeper detail\n\nText.');
    const blocks = parsed.locale.sections[0].blocks;

    expect(blocks[0]).toEqual({ type: 'subheading', text: 'Details', level: 3 });
    expect(blocks[1]).toEqual({ type: 'subheading', text: 'Deeper detail', level: 4 });
  });

  test('keeps pipes inside inline math and unescapes pipes outside math', () => {
    const parsed = parse(
      '## 01. Intro\n\n| Expression | Value |\n| --- | --- |\n| $|x|$ | 2 |\n| a \\| b | 3 |'
    );
    const table = parsed.locale.sections[0].blocks[0];

    expect(table.type).toBe('table');
    if (table.type !== 'table') return;
    expect(table.headers).toEqual(['Expression', 'Value']);
    expect(table.rows).toEqual([
      ['$|x|$', '2'],
      ['a | b', '3'],
    ]);
  });

  test('accepts a one-hyphen table separator', () => {
    const parsed = parse('## 01. Intro\n\n| A | B |\n| - | - |\n| 1 | 2 |');
    const table = parsed.locale.sections[0].blocks[0];

    expect(table.type).toBe('table');
  });

  test('preserves pipe-leading content that is not a valid table', () => {
    const parsed = parse('## 01. Intro\n\n| orphan line\n\nAfter.');
    const blocks = parsed.locale.sections[0].blocks;

    expect(
      blocks.some((block) => block.type === 'paragraph' && block.text === '| orphan line')
    ).toBe(true);
  });

  test('rejects invalid categories and unknown diagrams', () => {
    expect(() =>
      parseArticleMarkdown(articleMarkdown({ category: 'not-a-category' }), 'fixture')
    ).toThrow(/Invalid or missing category/);

    expect(() =>
      parse('## 01. Intro\n\n:::diagram not-a-diagram\nCaption\n:::')
    ).toThrow(/Unknown diagram id/);
  });
});
