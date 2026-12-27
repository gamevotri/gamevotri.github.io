import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXTERNAL_EMBED_BLOCKED_MESSAGE,
  isFrameAncestorsViolationForUrl,
  resolveExternalEmbedInitialStatus,
  shouldBlockFromProbeFailure,
} from './externalEmbedStatus';

test('exact blocked message matches required Vietnamese copy', () => {
  assert.equal(
    EXTERNAL_EMBED_BLOCKED_MESSAGE,
    'Trò chơi này tạm thời chưa thể chơi được ở khu vực của bạn! Hãy thử lại sau nhé',
  );
});

test('resolveExternalEmbedInitialStatus blocks immediately when offline and loads otherwise', () => {
  assert.equal(resolveExternalEmbedInitialStatus(false), 'blocked');
  assert.equal(resolveExternalEmbedInitialStatus(true), 'loading');
  assert.equal(resolveExternalEmbedInitialStatus(undefined), 'loading');
});

test('shouldBlockFromProbeFailure blocks on real network errors but spares timeout when iframe already loaded', () => {
  assert.equal(
    shouldBlockFromProbeFailure({isAbortError: false, iframeLoaded: false, online: true}),
    true,
  );
  assert.equal(
    shouldBlockFromProbeFailure({isAbortError: false, iframeLoaded: true, online: true}),
    true,
  );
  assert.equal(
    shouldBlockFromProbeFailure({isAbortError: true, iframeLoaded: false, online: true}),
    true,
  );
  assert.equal(
    shouldBlockFromProbeFailure({isAbortError: true, iframeLoaded: true, online: true}),
    false,
  );
  assert.equal(
    shouldBlockFromProbeFailure({isAbortError: true, iframeLoaded: true, online: false}),
    true,
  );
});

test('isFrameAncestorsViolationForUrl detects matching enforced frame-ancestors violations only', () => {
  const target = 'https://www.example.com/embed/game';

  assert.equal(
    isFrameAncestorsViolationForUrl(
      {
        type: 'csp-violation',
        url: 'https://example.com/embed/game',
        body: {
          disposition: 'enforce',
          effectiveDirective: 'frame-ancestors',
          blockedURL: 'https://example.com/',
        },
      },
      target,
    ),
    true,
  );

  // Report-only violation must not block
  assert.equal(
    isFrameAncestorsViolationForUrl(
      {
        type: 'csp-violation',
        url: target,
        body: {
          disposition: 'report',
          effectiveDirective: 'frame-ancestors',
          blockedURL: target,
        },
      },
      target,
    ),
    false,
  );

  // Unrelated third-party ad subframe violation must not block parent game
  assert.equal(
    isFrameAncestorsViolationForUrl(
      {
        type: 'csp-violation',
        url: 'https://ads.unrelated-network.test/frame',
        body: {
          disposition: 'enforce',
          effectiveDirective: 'frame-ancestors',
          blockedURL: 'https://ads.unrelated-network.test/frame',
        },
      },
      target,
    ),
    false,
  );
});
