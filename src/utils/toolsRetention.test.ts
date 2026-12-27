import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExpiryTimestamp,
  clearAllTempToolFiles,
  deleteTempToolFile,
  formatBytes,
  formatRemainingTime,
  isRecordExpired,
  listActiveTempToolFiles,
  purgeExpiredRecords,
  saveTempToolFile,
  TOOL_RETENTION_MS,
} from './toolsRetention';

test('24-hour retention expiry helpers detect and purge expired entries accurately', () => {
  const start = 1_700_000_000_000;
  const expiresAt = buildExpiryTimestamp(start);
  assert.equal(expiresAt - start, TOOL_RETENTION_MS);
  assert.equal(isRecordExpired(expiresAt, start + TOOL_RETENTION_MS - 1), false);
  assert.equal(isRecordExpired(expiresAt, start + TOOL_RETENTION_MS), true);

  const records = [
    {id: 'old', expiresAt: start - 1000, createdAt: start - TOOL_RETENTION_MS - 1000},
    {id: 'newer', expiresAt: start + 5000, createdAt: start + 100},
    {id: 'newest', expiresAt: start + 8000, createdAt: start + 200},
  ];
  const {active, expired} = purgeExpiredRecords(records, start);
  assert.deepEqual(
    active.map((r) => r.id),
    ['newest', 'newer'],
  );
  assert.deepEqual(
    expired.map((r) => r.id),
    ['old'],
  );
});

test('formatBytes and formatRemainingTime return crisp human-readable labels', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');

  const now = 1_700_000_000_000;
  assert.equal(formatRemainingTime(now + 24 * 60 * 60 * 1000, now), '24g 00p còn lại');
  assert.equal(formatRemainingTime(now + (2 * 60 + 5) * 60 * 1000, now), '2g 05p còn lại');
  assert.equal(formatRemainingTime(now + 12 * 60 * 1000, now), '12 phút còn lại');
  assert.equal(formatRemainingTime(now - 1, now), 'Đã hết hạn');
});

test('saveTempToolFile, listActiveTempToolFiles, and deleteTempToolFile manage fallback vault across 24h boundary', async () => {
  await clearAllTempToolFiles();
  const t0 = 1_700_000_000_000;
  const saved = await saveTempToolFile({
    fileName: 'icon-512.png',
    mimeType: 'image/png',
    blob: new Blob(['hello'], {type: 'image/png'}),
    tool: 'convert',
    now: t0,
  });

  const activeNow = await listActiveTempToolFiles(t0 + 1000);
  assert.equal(activeNow.length, 1);
  assert.equal(activeNow[0].fileName, 'icon-512.png');

  // After 24 hours, item auto-purges
  const after24h = await listActiveTempToolFiles(t0 + TOOL_RETENTION_MS + 1000);
  assert.equal(after24h.length, 0);

  // Save another and delete manually
  const second = await saveTempToolFile({
    fileName: 'app.apk',
    mimeType: 'application/vnd.android.package-archive',
    blob: new Blob(['apk'], {type: 'application/vnd.android.package-archive'}),
    tool: 'convert',
    now: t0,
  });
  await deleteTempToolFile(saved.id);
  const remaining = await listActiveTempToolFiles(t0 + 5000);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, second.id);
  await clearAllTempToolFiles();
});
