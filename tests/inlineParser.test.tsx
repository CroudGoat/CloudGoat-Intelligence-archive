import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { findInlineMathEnd, parseInlineNodes } from '../src/components/ArticleReaderView';

const render = (text: string) =>
  renderToStaticMarkup(<>{parseInlineNodes(text, 'test')}</>);

describe('inline math boundaries', () => {
  test('recognises genuine inline math', () => {
    expect(findInlineMathEnd('use $x$ here', 4)).toBe(6);
  });

  test('leaves currency ranges as text', () => {
    expect(findInlineMathEnd('$5-$10', 0)).toBe(-1);
    expect(findInlineMathEnd('$5 and $10', 0)).toBe(-1);
    expect(render('$5-$10')).toContain('$5-$10');
  });
});

describe('inline links and images', () => {
  test('renders external links safely', () => {
    const html = render('[Read the paper](https://example.com/paper)');

    expect(html).toContain('href="https://example.com/paper"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer noopener"');
    expect(html).toContain('Read the paper</a>');
  });

  test('renders images with alt text and lazy loading', () => {
    const html = render('![Diagram](https://example.com/diagram.png)');

    expect(html).toContain('<img');
    expect(html).toContain('src="https://example.com/diagram.png"');
    expect(html).toContain('alt="Diagram"');
    expect(html).toContain('loading="lazy"');
  });

  test('does not turn javascript URLs into links', () => {
    const html = render('[click](javascript:alert(1))');

    expect(html).not.toContain('<a');
    expect(html).toContain('javascript:alert(1)');
  });
});
