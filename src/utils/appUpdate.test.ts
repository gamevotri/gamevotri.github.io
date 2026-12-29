import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVersionCheckUrl,
  fetchLatestBuildVersion,
  parseRemoteVersion,
  shouldNotifyAppUpdate,
} from './appUpdate';

test('buildVersionCheckUrl normalizes base paths and adds cache-busting timestamp', () => {
  assert.equal(buildVersionCheckUrl('/', 12345), '/version.json?t=12345');
  assert.equal(buildVersionCheckUrl('/GameVoTri/', 999), '/GameVoTri/version.json?t=999');
  assert.equal(buildVersionCheckUrl('/GameVoTri', 999), '/GameVoTri/version.json?t=999');
});

test('parseRemoteVersion extracts trimmed version strings safely', () => {
  assert.equal(parseRemoteVersion({version: 'abc-123'}), 'abc-123');
  assert.equal(parseRemoteVersion({version: '  v2  '}), 'v2');
  assert.equal(parseRemoteVersion({version: ''}), null);
  assert.equal(parseRemoteVersion(null), null);
  assert.equal(parseRemoteVersion({version: 123}), null);
});

test('shouldNotifyAppUpdate triggers only on genuinely new non-dismissed versions', () => {
  assert.equal(shouldNotifyAppUpdate('v1', 'v1', null), false);
  assert.equal(shouldNotifyAppUpdate('v1', 'v2', null), true);
  assert.equal(shouldNotifyAppUpdate('v1', 'v2', 'v2'), false);
  assert.equal(shouldNotifyAppUpdate('v1', 'v3', 'v2'), true);
  assert.equal(shouldNotifyAppUpdate('', 'v2', null), false);
  assert.equal(shouldNotifyAppUpdate('v1', null, null), false);
});

test('fetchLatestBuildVersion handles ok and error HTTP responses gracefully', async () => {
  const okFetch = (async () =>
    ({
      ok: true,
      json: async () => ({version: 'build-42'}),
    }) as Response) as typeof fetch;
  assert.equal(await fetchLatestBuildVersion('/GameVoTri/', okFetch), 'build-42');

  const failFetch = (async () => ({ok: false}) as Response) as typeof fetch;
  assert.equal(await fetchLatestBuildVersion('/', failFetch), null);

  const throwFetch = (async () => {
    throw new Error('network down');
  }) as unknown as typeof fetch;
  assert.equal(await fetchLatestBuildVersion('/', throwFetch), null);
});
