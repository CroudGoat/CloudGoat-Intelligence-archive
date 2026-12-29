# Intelligence archive

A client-only, bilingual (English / Japanese) archive of AI, ML and LLM technical articles, built with React, Vite and Tailwind CSS. Search runs locally with BM25; there is no backend.

## Requirements

- [Bun](https://bun.sh/) 1.5.0. The version is pinned in `package.json` (`packageManager`), and `bun.lock` uses lockfile format v2.

## Development

```sh
bun install
bun run dev
```

The dev server listens on port 3000. Other scripts:

- `bun run lint` — TypeScript check
- `bun run test` — Bun test suite
- `bun run build` — production build in `dist/`

CI (`.github/workflows/ci.yml`) runs the type-check, tests and production build for pushes and pull requests.

## Production build

`VITE_SITE_URL` defaults to `https://intelligence-archive.cld.f5.si`, so canonical, Open Graph, X Card, JSON-LD, `robots.txt`, and `sitemap.xml` URLs are always emitted as absolute URLs. Override it when deploying to a different origin (including any base path, without a trailing slash):

```sh
VITE_SITE_URL=https://example.com bun run build
```

The build also emits `dist/robots.txt` and `dist/sitemap.xml` from the article frontmatter. The app then updates per-page metadata and `TechArticle` JSON-LD at runtime. Views are encoded in the query string (`?view=recent`, `?view=bookmarks`, `?q=...`, `?article=<slug>`), so hosts need no SPA rewrite rules.

Article Markdown lives in `src/content/articles/<slug>/{en,ja}.md`. The authoring format is documented in [article-guide.md](article-guide.md).
