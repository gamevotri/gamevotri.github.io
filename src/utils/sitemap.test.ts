import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from '../data/games';
import {
  APP_NAV_ROUTES,
  HIDDEN_GAME_LIST_PATH,
  SITE_CANONICAL_URL,
  SITE_ROUTES,
} from './siteRoutes';
import {
  SITEMAP_DOMAIN_PRESETS,
  SITEMAP_LASTMOD,
  buildSitemapXml,
  collectSitemapEntries,
  groupGamesForSitemap,
} from './sitemap';

test('groupGamesForSitemap groups every game across valid category buckets', () => {
  const groups = groupGamesForSitemap(GAMES);
  assert.ok(groups.length >= 6);
  const groupedCount = groups.reduce((sum, group) => sum + group.games.length, 0);
  assert.equal(groupedCount, GAMES.length);
});

test('buildSitemapXml covers all active routes and all catalog games without hidden/removed routes', () => {
  const entries = collectSitemapEntries(GAMES, SITE_CANONICAL_URL);
  const xml = buildSitemapXml(GAMES, SITE_CANONICAL_URL);
  const expectedCount = APP_NAV_ROUTES.length + SITE_ROUTES.length + GAMES.length;

  assert.equal(entries.length, expectedCount);
  assert.ok(entries.length <= 50000);
  assert.ok(Buffer.byteLength(xml, 'utf8') < 50 * 1024 * 1024);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  assert.ok(xml.trimEnd().endsWith('</urlset>'));

  for (const route of APP_NAV_ROUTES) {
    const suffix = route.path === '/' ? `${SITE_CANONICAL_URL}` : `${SITE_CANONICAL_URL.replace(/\/+$/, '')}${route.path}`;
    assert.ok(xml.includes(`<loc>${suffix}</loc>`), `Missing app route in XML: ${suffix}`);
  }

  for (const route of SITE_ROUTES) {
    const suffix = `${SITE_CANONICAL_URL.replace(/\/+$/, '')}${route.path}`;
    assert.ok(xml.includes(`<loc>${suffix}</loc>`), `Missing site route in XML: ${suffix}`);
  }

  for (const game of GAMES) {
    const url = `${SITE_CANONICAL_URL.replace(/\/+$/, '')}/${game.id}`;
    assert.ok(xml.includes(`<loc>${url}</loc>`), `Missing game URL in XML: ${url}`);
  }

  assert.equal(xml.includes(HIDDEN_GAME_LIST_PATH), false);
  assert.equal(xml.includes('/noi-bat</loc>'), false);
  assert.equal(xml.includes('/asmr</loc>'), false);
  assert.equal(xml.includes('/2-nguoi-choi</loc>'), false);
});

test('all Google Search Console domain sitemap XML files on disk are valid and in sync', () => {
  for (const preset of SITEMAP_DOMAIN_PRESETS) {
    const expectedXml = buildSitemapXml(GAMES, preset.origin);
    const diskXmlPath = path.resolve(process.cwd(), 'public', preset.fileName);
    const diskXml = fs.readFileSync(diskXmlPath, 'utf8');
    assert.equal(diskXml, expectedXml, `Out-of-sync sitemap file: ${preset.fileName}`);
    assert.ok(diskXml.includes(`<lastmod>${SITEMAP_LASTMOD}</lastmod>`));

    const locs = [...diskXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    assert.equal(locs.length, APP_NAV_ROUTES.length + SITE_ROUTES.length + GAMES.length);
    const normalizedOrigin = preset.origin.replace(/\/+$/, '');
    for (const loc of locs) {
      assert.ok(
        loc.startsWith(normalizedOrigin),
        `URL ${loc} in ${preset.fileName} must stay within property origin ${normalizedOrigin}`,
      );
      assert.doesNotThrow(() => new URL(loc));
    }
  }
});
