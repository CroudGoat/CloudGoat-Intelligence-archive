import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const DEFAULT_SITE_URL = 'https://intelligence-archive.cld.f5.si';

function readArticleSitemapEntries(): Array<{slug: string; updatedAt: string}> {
  const articlesDir = path.resolve(__dirname, 'src/content/articles');
  if (!fs.existsSync(articlesDir)) {
    return [];
  }
  const entries: Array<{slug: string; updatedAt: string}> = [];
  for (const dir of fs.readdirSync(articlesDir).sort()) {
    const file = path.join(articlesDir, dir, 'en.md');
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) continue;
    const fm = fmMatch[1];
    const slugMatch = fm.match(/^slug:\s*["']?([^"'\r\n]+)["']?\s*$/m);
    const updatedMatch = fm.match(/^updatedAt:\s*["']?([^"'\r\n]+)["']?\s*$/m);
    if (slugMatch) {
      entries.push({
        slug: slugMatch[1].trim(),
        updatedAt: updatedMatch ? updatedMatch[1].trim() : new Date().toISOString().slice(0, 10),
      });
    }
  }
  return entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.slug.localeCompare(b.slug));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const rawSiteUrl = (process.env.VITE_SITE_URL || env.VITE_SITE_URL || DEFAULT_SITE_URL).trim();
  const siteUrl = rawSiteUrl.replace(/\/+$/, '');
  const siteDomain = (() => {
    try {
      return new URL(siteUrl).host;
    } catch {
      return 'intelligence-archive.cld.f5.si';
    }
  })();

  return {
    plugins: [
      {
        name: 'site-url',
        transformIndexHtml: {
          order: 'post',
          handler: (html) =>
            html
              .replace(/https:\/\/__SITE_URL__/g, siteUrl)
              .replace(/__SITE_DOMAIN__/g, siteDomain),
        },
      },
      {
        name: 'generate-seo-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          const robotsTxt = [
            'User-agent: *',
            'Allow: /',
            '',
            `Sitemap: ${siteUrl}/sitemap.xml`,
            '',
          ].join('\n');
          fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

          const articles = readArticleSitemapEntries();
          const latestDate = articles[0]?.updatedAt || new Date().toISOString().slice(0, 10);
          const urlNodes = [
            `  <url>\n    <loc>${escapeXml(`${siteUrl}/`)}</loc>\n    <lastmod>${escapeXml(latestDate)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
            `  <url>\n    <loc>${escapeXml(`${siteUrl}/?view=recent`)}</loc>\n    <lastmod>${escapeXml(latestDate)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
            ...articles.map(
              (a) =>
                `  <url>\n    <loc>${escapeXml(`${siteUrl}/?article=${encodeURIComponent(a.slug)}`)}</loc>\n    <lastmod>${escapeXml(a.updatedAt)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>`
            ),
          ];
          const sitemapXml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...urlNodes,
            '</urlset>',
            '',
          ].join('\n');
          fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
        },
      },
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
