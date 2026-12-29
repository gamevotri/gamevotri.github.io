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
import {buildSitemapXml, collectSitemapEntries, groupGamesForSitemap} from './sitemap';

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

  const diskXmlPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  const diskXml = fs.readFileSync(diskXmlPath, 'utf8');
  assert.equal(diskXml, xml);
});
