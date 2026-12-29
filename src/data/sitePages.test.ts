import test from 'node:test';
import assert from 'node:assert/strict';
import {DMCA_CONTACT_EMAIL, getSitePageDefinition} from './sitePages';
import {getDocumentTitleForPage, SITE_ROUTES} from '../utils/siteRoutes';

test('DMCA page includes external game copyright disclaimer and content takedown mechanism', () => {
  const stats = {totalGames: 984, localGames: 480, externalGames: 504};
  const dmcaPage = getSitePageDefinition('dmca', stats);

  assert.match(dmcaPage.title, /Miễn trừ bản quyền/);
  assert.ok(dmcaPage.dmcaTemplate && dmcaPage.dmcaTemplate.includes('gỡ bỏ nội dung'));

  const disclaimerSection = dmcaPage.sections.find(
    (s) => s.id === 'mien-tru-trach-nhiem-ban-quyen',
  );
  assert.ok(disclaimerSection, 'Missing copyright disclaimer section');
  const joinedDisclaimer = disclaimerSection.paragraphs.join(' ');
  assert.match(joinedDisclaimer, /miễn trừ trách nhiệm/i);
  assert.match(joinedDisclaimer, /gỡ bỏ/i);

  const takedownSection = dmcaPage.sections.find(
    (s) => s.id === 'quy-trinh-gui-yeu-cau-dmca',
  );
  assert.ok(takedownSection, 'Missing DMCA takedown request section');
  assert.ok(takedownSection.paragraphs.join(' ').includes(DMCA_CONTACT_EMAIL));

  const dmcaRoute = SITE_ROUTES.find((r) => r.id === 'dmca');
  assert.equal(dmcaRoute?.path, '/ban-quyen-dmca');
  assert.match(getDocumentTitleForPage('dmca'), /Miễn trừ bản quyền/);
});

test('Terms page mentions third-party copyright disclaimer and removal process', () => {
  const termsPage = getSitePageDefinition('terms', {
    totalGames: 984,
    localGames: 480,
    externalGames: 504,
  });
  const thirdPartySection = termsPage.sections.find((s) => s.id === 'tro-choi-ben-thu-ba');
  assert.ok(thirdPartySection);
  const text = thirdPartySection.paragraphs.join(' ');
  assert.match(text, /miễn trừ trách nhiệm/i);
  assert.match(text, /gỡ bỏ/i);
});
