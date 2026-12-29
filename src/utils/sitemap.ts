import type {GameCategory, GameMeta} from '../types';
import {
  APP_NAV_ROUTES,
  SITE_CANONICAL_URL,
  SITE_ROUTES,
} from './siteRoutes';

export const SITEMAP_LASTMOD = '2026-12-29';

export interface SitemapDomainPreset {
  id: 'gh-subpath' | 'workers' | 'gh-root';
  label: string;
  origin: string;
  fileName: string;
  pathHint: string;
}

export const SITEMAP_DOMAIN_PRESETS: ReadonlyArray<SitemapDomainPreset> = [
  {
    id: 'gh-subpath',
    label: 'GitHub Pages (/GameVoTri/)',
    origin: 'https://gamevotri.github.io/GameVoTri/',
    fileName: 'sitemap.xml',
    pathHint: 'sitemap.xml',
  },
  {
    id: 'workers',
    label: 'Cloudflare Workers (play.gamevotrivn.workers.dev)',
    origin: 'https://play.gamevotrivn.workers.dev/',
    fileName: 'sitemap-workers.xml',
    pathHint: 'sitemap-workers.xml',
  },
  {
    id: 'gh-root',
    label: 'GitHub Pages (gamevotri.github.io)',
    origin: 'https://gamevotri.github.io/',
    fileName: 'sitemap-root.xml',
    pathHint: 'sitemap-root.xml',
  },
];

export const SITEMAP_CATEGORY_ORDER: ReadonlyArray<{
  category: GameCategory;
  label: string;
}> = [
  {category: 'vo-tri', label: 'Vô tri'},
  {category: 'asmr', label: 'ASMR'},
  {category: 'phan-xa', label: 'Phản xạ'},
  {category: 'xep-hinh', label: 'Trí tuệ'},
  {category: 'may-rui', label: 'May rủi'},
  {category: 'hai-nguoi', label: '2 người'},
  {category: 'lop-hoc', label: 'Cho lớp học'},
];

export interface SitemapCategoryGroup {
  category: GameCategory;
  label: string;
  games: GameMeta[];
}

export function groupGamesForSitemap(games: readonly GameMeta[]): SitemapCategoryGroup[] {
  const buckets = new Map<GameCategory, GameMeta[]>();
  for (const item of SITEMAP_CATEGORY_ORDER) {
    buckets.set(item.category, []);
  }
  for (const game of games) {
    const bucket = buckets.get(game.category);
    if (bucket) {
      bucket.push(game);
    } else {
      buckets.set(game.category, [game]);
    }
  }
  return SITEMAP_CATEGORY_ORDER.map(({category, label}) => ({
    category,
    label,
    games: buckets.get(category) ?? [],
  })).filter((group) => group.games.length > 0);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeSiteOrigin(siteOrigin: string): string {
  const trimmed = siteOrigin.trim();
  if (!trimmed) return SITE_CANONICAL_URL.replace(/\/+$/, '');
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProto.replace(/\/+$/, '');
}

function joinCanonicalUrl(siteOrigin: string, routePath: string): string {
  const normalizedBase = normalizeSiteOrigin(siteOrigin);
  const cleanRoute = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return cleanRoute === '/' ? `${normalizedBase}/` : `${normalizedBase}${cleanRoute}`;
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export function collectSitemapEntries(
  games: readonly GameMeta[],
  siteOrigin: string = SITE_CANONICAL_URL,
  lastmod: string = SITEMAP_LASTMOD,
): SitemapUrlEntry[] {
  const entries: SitemapUrlEntry[] = [];
  const seen = new Set<string>();
  const safeLastmod = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : SITEMAP_LASTMOD;

  const pushEntry = (
    routePath: string,
    changefreq: SitemapUrlEntry['changefreq'],
    priority: string,
  ) => {
    const loc = joinCanonicalUrl(siteOrigin, routePath);
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({loc, lastmod: safeLastmod, changefreq, priority});
  };

  for (const route of APP_NAV_ROUTES) {
    pushEntry(
      route.path,
      route.id === 'home' ? 'daily' : 'weekly',
      route.id === 'home' ? '1.0' : '0.8',
    );
  }

  for (const route of SITE_ROUTES) {
    pushEntry(
      route.path,
      route.id === 'sitemap' ? 'weekly' : 'monthly',
      route.id === 'sitemap' ? '0.6' : '0.5',
    );
  }

  for (const game of games) {
    if (!game.id) continue;
    pushEntry(`/${game.id}`, 'monthly', game.featured ? '0.8' : '0.7');
  }

  return entries;
}

export function buildSitemapXml(
  games: readonly GameMeta[],
  siteOrigin: string = SITE_CANONICAL_URL,
  lastmod: string = SITEMAP_LASTMOD,
): string {
  const entries = collectSitemapEntries(games, siteOrigin, lastmod);
  const lines = entries.map(
    (entry) =>
      `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...lines,
    '</urlset>',
    '',
  ].join('\n');
}
