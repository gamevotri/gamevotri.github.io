import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_NAV_ROUTES,
  HIDDEN_GAME_LIST_PATH,
  SITE_ROUTES,
  buildAppUrl,
  getDocumentTitleForGame,
  isHiddenGameListRoute,
  resolveAppPageFromLocation,
  resolveGameIdFromLocation,
  resolveRuntimeBaseUrl,
  resolveSitePageFromLocation,
  stripBasePath,
} from './siteRoutes';

test('APP_NAV_ROUTES defines the 5 top-level pages with unique paths', () => {
  assert.equal(APP_NAV_ROUTES.length, 5);
  const labels = APP_NAV_ROUTES.map((r) => r.label);
  assert.deepEqual(labels, [
    'Trang chủ',
    'Cho lớp học',
    'Yêu thích',
    'Giải đấu',
    'Tools Vô Tri',
  ]);
  assert.equal(new Set(APP_NAV_ROUTES.map((r) => r.path)).size, 5);
});

test('stripBasePath, buildAppUrl, and resolveRuntimeBaseUrl support /GameVoTri/ accurately', () => {
  assert.equal(stripBasePath('/tools', '/'), '/tools');
  assert.equal(stripBasePath('/GameVoTri', '/GameVoTri/'), '/');
  assert.equal(stripBasePath('/GameVoTri/', '/GameVoTri/'), '/');
  assert.equal(stripBasePath('/GameVoTri/tools/', '/GameVoTri/'), '/tools');
  assert.equal(buildAppUrl('/', '/GameVoTri/'), '/GameVoTri/');
  assert.equal(buildAppUrl('/cho-lop-hoc', '/GameVoTri/'), '/GameVoTri/cho-lop-hoc');
  assert.equal(buildAppUrl('/tools', '/GameVoTri/'), '/GameVoTri/tools');
  assert.equal(buildAppUrl('/gioi-thieu', '/GameVoTri/'), '/GameVoTri/gioi-thieu');
  assert.equal(buildAppUrl('/giai-dau', '/'), '/giai-dau');
  assert.equal(resolveRuntimeBaseUrl('/', '/GameVoTri/'), '/GameVoTri/');
  assert.equal(resolveRuntimeBaseUrl('/GameVoTri/', '/GameVoTri/tools'), '/GameVoTri/');
  assert.equal(resolveRuntimeBaseUrl('/', '/tools'), '/');
});

test('resolveAppPageFromLocation resolves active routes and falls back removed routes to home', () => {
  assert.equal(resolveAppPageFromLocation('/', ''), 'home');
  assert.equal(resolveAppPageFromLocation('/noi-bat', ''), 'home');
  assert.equal(resolveAppPageFromLocation('/asmr', ''), 'home');
  assert.equal(resolveAppPageFromLocation('/2-nguoi-choi', ''), 'home');
  assert.equal(resolveAppPageFromLocation('/cho-lop-hoc', ''), 'classroom');
  assert.equal(resolveAppPageFromLocation('/yeu-thich', ''), 'favorites');
  assert.equal(resolveAppPageFromLocation('/giai-dau', ''), 'tournament');
  assert.equal(resolveAppPageFromLocation('/tools', ''), 'tools');
  assert.equal(resolveAppPageFromLocation('/GameVoTri', '', '/GameVoTri/'), 'home');
  assert.equal(resolveAppPageFromLocation('/GameVoTri/2-nguoi-choi', '', '/GameVoTri/'), 'home');
  assert.equal(resolveAppPageFromLocation('/GameVoTri/tools', '', '/GameVoTri/'), 'tools');
  assert.equal(resolveAppPageFromLocation('/GameVoTri/', '#/cho-lop-hoc', '/GameVoTri/'), 'classroom');
  assert.equal(resolveSitePageFromLocation('/GameVoTri/gioi-thieu', '', '/GameVoTri/'), 'about');
  assert.equal(resolveSitePageFromLocation('/cau-hoi-thuong-gap', '', '/'), 'faq');
  assert.equal(resolveSitePageFromLocation('/GameVoTri/cau-hoi-thuong-gap', '', '/GameVoTri/'), 'faq');
  assert.equal(resolveSitePageFromLocation('/so-do-trang', '', '/'), 'sitemap');
  assert.equal(resolveSitePageFromLocation('/sitemap', '', '/'), 'sitemap');
  assert.equal(resolveSitePageFromLocation('/GameVoTri/so-do-trang', '', '/GameVoTri/'), 'sitemap');
});

test('resolveGameIdFromLocation resolves dedicated game URLs without colliding with site routes', () => {
  const valid = new Set(['bam-nut-vo-tri', 'ran-san-moi', 'cls-duck-race']);
  assert.equal(resolveGameIdFromLocation('/bam-nut-vo-tri', '', '/', valid), 'bam-nut-vo-tri');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/ran-san-moi', '', '/GameVoTri/', valid), 'ran-san-moi');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/', '#/cls-duck-race', '/GameVoTri/', valid), 'cls-duck-race');
  assert.equal(resolveGameIdFromLocation('/GameVoTri/tools', '', '/GameVoTri/', valid), null);
  assert.equal(resolveGameIdFromLocation('/GameVoTri/gioi-thieu', '', '/GameVoTri/', valid), null);
  assert.equal(resolveGameIdFromLocation('/GameVoTri/cau-hoi-thuong-gap', '', '/GameVoTri/', valid), null);
  assert.equal(resolveGameIdFromLocation('/GameVoTri/khong-ton-tai', '', '/GameVoTri/', valid), null);
  assert.equal(getDocumentTitleForGame('Rắn Săn Mồi'), 'Rắn Săn Mồi — Game Vô Tri');
});

test('isHiddenGameListRoute resolves /gioi-thieu/danh-sach-game while staying excluded from public menus', () => {
  assert.equal(isHiddenGameListRoute('/gioi-thieu/danh-sach-game', ''), true);
  assert.equal(isHiddenGameListRoute('/gioi-thieu/danh-sach-game/', ''), true);
  assert.equal(isHiddenGameListRoute('/GameVoTri/gioi-thieu/danh-sach-game', '', '/GameVoTri/'), true);
  assert.equal(isHiddenGameListRoute('/GameVoTri/', '#/gioi-thieu/danh-sach-game', '/GameVoTri/'), true);
  assert.equal(isHiddenGameListRoute('/GIOI-THIEU/DANH-SACH-GAME', ''), true);
  assert.equal(isHiddenGameListRoute('/gioi-thieu', ''), false);
  assert.equal(isHiddenGameListRoute('/', ''), false);
  assert.equal(
    APP_NAV_ROUTES.some((r) => r.path === HIDDEN_GAME_LIST_PATH),
    false,
  );
  assert.equal(
    SITE_ROUTES.some((r) => r.path === HIDDEN_GAME_LIST_PATH),
    false,
  );
});
