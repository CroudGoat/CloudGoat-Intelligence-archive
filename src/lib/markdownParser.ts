import type {
  ArticleCategory,
  ArticleLocale,
  ArticleReference,
  ArticleSection,
  ContentBlock,
  DiagramId,
} from '../types/archive';

export interface ParsedMarkdownArticle {
  meta: {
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
  };
  locale: ArticleLocale;
}

const VALID_CATEGORIES = new Set<ArticleCategory>([
  'architecture',
  'optimization',
  'sequence-modeling',
  'information-theory',
]);

const VALID_DIAGRAMS = new Set<DiagramId>([
  'attention-flow',
  'multi-head-split',
  'model-merging',
  'ties-merging-steps',
  'h-net-pipeline',
  'h-net-routing-smoothing',
  'it-roadmap-flow',
  'it-entropy-venn-dpi',
  'it-kraft-arithmetic',
  'it-ctw-bitsback',
  'it-rate-distortion-curve',
  'it-channel-coding-packing',
  'it-variational-bounds',
]);

/**
 * Converts a light TeX expression to clean plain text for BM25 search indexing
 * and search result snippets.
 */
export function stripTexToPlain(tex: string): string {
  let out = tex
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\(?:quad|qquad|,|;|!|:)/g, ' ')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\top/g, 'ᵀ')
    .replace(/\\in\b/g, '∈')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\gg\b/g, '≫')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\sum\b/g, '∑')
    .replace(/\\odot\b/g, '⊙')
    .replace(/\\sim\b/g, '~')
    .replace(/\\partial\b/g, '∂')
    .replace(/\\parallel\b|\\\|/g, '‖')
    .replace(/\\alpha(?![a-zA-Z])/g, 'α')
    .replace(/\\beta(?![a-zA-Z])/g, 'β')
    .replace(/\\gamma(?![a-zA-Z])/g, 'γ')
    .replace(/\\delta(?![a-zA-Z])/g, 'δ')
    .replace(/\\(?:varepsilon|epsilon)(?![a-zA-Z])/g, 'ε')
    .replace(/\\theta(?![a-zA-Z])/g, 'θ')
    .replace(/\\lambda(?![a-zA-Z])/g, 'λ')
    .replace(/\\sigma(?![a-zA-Z])/g, 'σ')
    .replace(/\\tau(?![a-zA-Z])/g, 'τ')
    .replace(/\\omega(?![a-zA-Z])/g, 'ω')
    .replace(/\\Omega(?![a-zA-Z])/g, 'Ω')
    .replace(/\\begin\{[a-z*]+\}|\\end\{[a-z*]+\}/g, ' ')
    .replace(/\\\\/g, ' ');

  for (let pass = 0; pass < 3; pass++) {
    out = out
      .replace(/\\sqrt\{([^{}]*)\}/g, '√$1')
      .replace(/\\operatorname\{([^{}]*)\}/g, '$1')
      .replace(/\\(?:text|mathrm|mathbf|mathit|mathbb|mathcal|boldsymbol)\{([^{}]*)\}/g, '$1')
      .replace(/\\(?:hat|bar|tilde|vec|overline)\{([^{}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
  }

  return out
    .replace(/[&{}]/g, '')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips light inline markdown markers (**bold**, *italic*, `code`, $tex$)
 * so BM25 indexing and search snippets stay clean plain text.
 */
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\$([^$\n]+)\$/g, (_, expr: string) => stripTexToPlain(expr))
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\\\$/g, '$');
}

function unquote(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return trimmed;
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attrs;
}

function parseReferenceLine(line: string): ArticleReference | null {
  const parts = line.split('|').map((p) => p.trim());
  if (parts.length < 4) return null;
  const ref: ArticleReference = {
    authors: parts[0],
    year: parts[1],
    title: parts[2],
    venue: parts[3],
  };
  if (parts[4]) {
    ref.arxiv = parts[4];
  }
  return ref;
}

function parseInlineArray(raw: string): string[] {
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((s) => unquote(s))
      .filter(Boolean);
  }
  return trimmed
    .split(',')
    .map((s) => unquote(s))
    .filter(Boolean);
}

/**
 * Parses a minimal YAML-like frontmatter block delimited by `---`.
 * Supports scalar strings, inline `[a, b]` arrays, and indented `- item` lists.
 */
function parseFrontmatter(raw: string): {
  data: Record<string, string | string[]>;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, body: normalized };
  }

  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { data: {}, body: normalized };
  }

  const fmText = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).replace(/^\n+/, '');
  const data: Record<string, string | string[]> = {};

  const lines = fmText.split('\n');
  let activeListKey: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (trimmed.startsWith('- ') && activeListKey) {
      const existing = data[activeListKey];
      const item = unquote(trimmed.slice(2));
      if (Array.isArray(existing)) {
        existing.push(item);
      } else {
        data[activeListKey] = [item];
      }
      continue;
    }

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.slice(0, colonIdx).trim();
    const rawValue = line.slice(colonIdx + 1).trim();

    if (!rawValue) {
      data[key] = [];
      activeListKey = key;
    } else if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
      data[key] = parseInlineArray(rawValue);
      activeListKey = null;
    } else {
      data[key] = unquote(rawValue);
      activeListKey = null;
    }
  }

  return { data, body };
}

function slugifyHeading(heading: string, fallback: string): string {
  const cleaned = heading
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return cleaned || fallback;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const cells: string[] = [];
  let current = '';
  let inCode = false;
  let mathFence: 0 | 1 | 2 = 0;

  const pushCell = () => {
    cells.push(current.trim());
    current = '';
  };

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];

    if (ch === '\\' && i + 1 < trimmed.length) {
      const next = trimmed[i + 1];
      if (next === '|' && !inCode && mathFence === 0) {
        current += '|';
      } else {
        current += ch + next;
      }
      i++;
      continue;
    }

    if (ch === '`' && mathFence === 0) {
      inCode = !inCode;
      current += ch;
      continue;
    }

    if (ch === '$' && !inCode) {
      if (mathFence === 0) {
        mathFence = trimmed[i + 1] === '$' ? 2 : 1;
        current += ch;
        if (mathFence === 2) {
          current += '$';
          i++;
        }
      } else if (mathFence === 2 && trimmed[i + 1] === '$') {
        mathFence = 0;
        current += '$$';
        i++;
      } else {
        mathFence = 0;
        current += ch;
      }
      continue;
    }

    if (ch === '|' && mathFence === 0 && !inCode) {
      pushCell();
      continue;
    }

    current += ch;
  }
  pushCell();

  if (trimmed.startsWith('|') && cells[0] === '') cells.shift();
  if (trimmed.endsWith('|') && cells[cells.length - 1] === '') cells.pop();
  return cells;
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  return parseTableRow(trimmed).every((cell) => /^:?-+:?$/.test(cell));
}

function parseSectionHeading(line: string, index: number): {
  number: string;
  heading: string;
  id: string;
} {
  let raw = line.slice(3).trim();
  let explicitId: string | undefined;

  const idMatch = raw.match(/\{#([a-zA-Z0-9_-]+)\}\s*$/);
  if (idMatch) {
    explicitId = idMatch[1];
    raw = raw.slice(0, idMatch.index).trim();
  }

  let number = String(index + 1).padStart(2, '0');
  let heading = raw;

  const numMatch = raw.match(/^(\d{1,2})\.\s+(.*)$/);
  if (numMatch) {
    number = numMatch[1].padStart(2, '0');
    heading = numMatch[2].trim();
  }

  return {
    number,
    heading,
    id: explicitId ?? slugifyHeading(heading, `section-${number}`),
  };
}

function isBlockStart(line: string): boolean {
  const trimmed = line.trim();
  return (
    /^#{2,4}\s/.test(trimmed) ||
    trimmed.startsWith('```') ||
    trimmed.startsWith('$$') ||
    trimmed.startsWith(':::note') ||
    trimmed.startsWith(':::diagram') ||
    trimmed.startsWith('|') ||
    /^[-*]\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed)
  );
}

/**
 * Parses article Markdown body into structured sections and content blocks.
 * Never outputs raw HTML—every block maps directly to typed React components.
 */
function parseBody(body: string, sourceSlug: string): ArticleSection[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const sections: ArticleSection[] = [];
  let currentSection: ArticleSection | null = null;
  let i = 0;

  const ensureSection = (): ArticleSection => {
    if (!currentSection) {
      currentSection = {
        id: 'section-01',
        number: '01',
        heading: 'Overview',
        blocks: [],
      };
      sections.push(currentSection);
    }
    return currentSection;
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Section heading: `## 01. Heading {#custom-id}`
    if (trimmed.startsWith('## ')) {
      const { number, heading, id } = parseSectionHeading(trimmed, sections.length);
      currentSection = { id, number, heading, blocks: [] };
      sections.push(currentSection);
      i++;
      continue;
    }

    // Subheading: `### Subheading` or `#### Subheading`
    const subheadingMatch = trimmed.match(/^(#{3,4})\s+(.*)$/);
    if (subheadingMatch) {
      ensureSection().blocks.push({
        type: 'subheading',
        text: subheadingMatch[2].trim(),
        level: subheadingMatch[1].length === 4 ? 4 : 3,
      });
      i++;
      continue;
    }

    // Fenced code block: ```python caption="..."
    if (trimmed.startsWith('```')) {
      const rest = trimmed.slice(3).trim();
      const firstSpace = rest.indexOf(' ');
      const language = firstSpace === -1 ? rest || 'text' : rest.slice(0, firstSpace);
      const attrs = firstSpace === -1 ? {} : parseAttributes(rest.slice(firstSpace + 1));
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing ```
      ensureSection().blocks.push({
        type: 'code',
        language,
        caption: attrs.caption,
        code: codeLines.join('\n').replace(/\n+$/, ''),
      });
      continue;
    }

    // Equation block: $$ label="..." caption="..." ... $$ (or single-line $$ expr $$)
    if (trimmed.startsWith('$$')) {
      const rest = trimmed.slice(2).trim();
      const singleLineEnd = rest.endsWith('$$') && rest.length >= 2;

      let label: string | undefined;
      let caption: string | undefined;
      let formula = '';

      if (singleLineEnd) {
        formula = rest.slice(0, -2).trim();
        i++;
      } else {
        const attrs = parseAttributes(rest);
        label = attrs.label;
        caption = attrs.caption;
        const eqLines: string[] = [];
        i++;
        while (i < lines.length && lines[i].trim() !== '$$') {
          eqLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++; // skip closing $$
        formula = eqLines.join('\n').trim();
      }

      // Allow optional `caption: ...` line immediately following equation block
      if (!caption && i < lines.length && lines[i].trim().toLowerCase().startsWith('caption:')) {
        caption = lines[i].trim().slice(8).trim();
        i++;
      }

      ensureSection().blocks.push({
        type: 'equation',
        label,
        formula,
        caption,
      });
      continue;
    }

    // Note directive: :::note Title \n text \n :::
    if (trimmed.startsWith(':::note')) {
      const title = trimmed.slice(7).trim() || 'Note';
      const noteLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') {
        noteLines.push(lines[i].trim());
        i++;
      }
      if (i < lines.length) i++; // skip closing :::
      ensureSection().blocks.push({
        type: 'note',
        title,
        text: noteLines.filter(Boolean).join(' '),
      });
      continue;
    }

    // Diagram directive: :::diagram <diagram-id> \n Caption \n :::
    if (trimmed.startsWith(':::diagram')) {
      const rawId = trimmed.slice(10).trim() as DiagramId;
      const capLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') {
        capLines.push(lines[i].trim());
        i++;
      }
      if (i < lines.length) i++; // skip closing :::
      if (!VALID_DIAGRAMS.has(rawId)) {
        throw new Error(`Unknown diagram id "${rawId}" in ${sourceSlug}`);
      }
      ensureSection().blocks.push({
        type: 'diagram',
        diagramId: rawId,
        caption: capLines.filter(Boolean).join(' '),
      });
      continue;
    }

    // GFM Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(trimmed);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      let caption: string | undefined;
      if (i < lines.length && lines[i].trim().toLowerCase().startsWith('caption:')) {
        caption = lines[i].trim().slice(8).trim();
        i++;
      }
      ensureSection().blocks.push({
        type: 'table',
        caption,
        headers,
        rows,
      });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      ensureSection().blocks.push({
        type: 'list',
        ordered: false,
        items,
      });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      ensureSection().blocks.push({
        type: 'list',
        ordered: true,
        items,
      });
      continue;
    }

    // Paragraph (join contiguous non-empty, non-block lines)
    const paraLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      ensureSection().blocks.push({
        type: 'paragraph',
        text: paraLines.join(' '),
      });
    } else {
      // Preserve block-like lines that did not open a recognised block (e.g. a pipe-leading
      // line that is not a valid table) instead of silently dropping them.
      ensureSection().blocks.push({
        type: 'paragraph',
        text: trimmed,
      });
      i++;
    }
  }

  return sections;
}

export function parseArticleMarkdown(
  raw: string,
  fallbackSlug: string
): ParsedMarkdownArticle {
  const { data, body } = parseFrontmatter(raw);

  const str = (key: string, fallback = ''): string => {
    const val = data[key];
    return typeof val === 'string' ? val : fallback;
  };

  const strList = (key: string): string[] => {
    const val = data[key];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string' && val.trim()) {
      return parseInlineArray(val);
    }
    return [];
  };

  const rawCategory = str('category');
  if (!VALID_CATEGORIES.has(rawCategory as ArticleCategory)) {
    throw new Error(`Invalid or missing category "${rawCategory}" in ${fallbackSlug}`);
  }
  const category = rawCategory as ArticleCategory;

  const references = strList('references')
    .map(parseReferenceLine)
    .filter((r): r is ArticleReference => r !== null);

  const rawOrder = str('seriesOrder', '').trim();
  const parsedOrder = rawOrder !== '' ? Number(rawOrder) : NaN;
  const seriesOrder = Number.isFinite(parsedOrder) ? parsedOrder : undefined;

  return {
    meta: {
      id: str('id', fallbackSlug),
      slug: str('slug', fallbackSlug),
      category,
      publishedAt: str('publishedAt', ''),
      updatedAt: str('updatedAt', str('publishedAt', '')),
      paperRef: str('paperRef', ''),
      authors: str('authors', ''),
      seriesOrder,
      tags: strList('tags').map((t) => t.trim().toLowerCase()).filter(Boolean),
      buildsOn: strList('buildsOn').map((s) => s.trim()).filter(Boolean),
      related: strList('related').map((s) => s.trim()).filter(Boolean),
    },
    locale: {
      title: str('title', fallbackSlug),
      subtitle: str('subtitle', ''),
      summary: str('summary', ''),
      categoryLabel: str('categoryLabel', ''),
      readTime: str('readTime', ''),
      keywords: strList('keywords'),
      sections: parseBody(body, fallbackSlug),
      references,
    },
  };
}
