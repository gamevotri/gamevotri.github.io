import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildConvertedFileName,
  createSimpleDocxBuffer,
  createSimplePptxBuffer,
  createSimpleXlsxBuffer,
  detectFileCategory,
  encodeWavBuffer,
  extractApkFromBundleBuffer,
  extractRowsFromXlsxBuffer,
  extractSlidesFromPptxBuffer,
  extractTextFromDocxBuffer,
  getFileExtension,
  getSupportedTargetFormats,
  parseSvgDimensions,
  prepareSvgMarkupForSize,
  resolveTargetDimensions,
} from './fileConverter';

test('detectFileCategory and getSupportedTargetFormats prioritize XAPK/MAPK->APK and SVG->PNG', () => {
  assert.equal(getFileExtension('Game.V2.XAPK'), 'xapk');
  assert.equal(detectFileCategory('my_game.xapk'), 'apk-bundle');
  assert.equal(detectFileCategory('app_bundle.mapk'), 'apk-bundle');
  assert.equal(detectFileCategory('split_pack.apkm'), 'apk-bundle');
  assert.equal(getSupportedTargetFormats('my_game.xapk')[0], 'apk');

  assert.equal(detectFileCategory('logo.svg'), 'svg');
  assert.equal(getSupportedTargetFormats('logo.svg')[0], 'png');

  assert.equal(detectFileCategory('report.docx'), 'document');
  assert.equal(detectFileCategory('sheet.xlsx'), 'document');
  assert.equal(detectFileCategory('deck.pptx'), 'document');
  assert.equal(detectFileCategory('song.mp3'), 'audio');
  assert.equal(detectFileCategory('clip.mp4'), 'video');
  assert.equal(buildConvertedFileName('avatar.svg', 'png'), 'avatar.png');
});

test('parseSvgDimensions, resolveTargetDimensions, and prepareSvgMarkupForSize handle custom PNG sizing cleanly', () => {
  const svg = '<svg viewBox="0 0 200 100"><circle cx="100" cy="50" r="40"/></svg>';
  const dims = parseSvgDimensions(svg);
  assert.equal(dims.width, 200);
  assert.equal(dims.height, 100);
  assert.equal(dims.aspectRatio, 2);

  const scaled = resolveTargetDimensions(dims, 1024, undefined, true);
  assert.deepEqual(scaled, {width: 1024, height: 512});

  const prepared = prepareSvgMarkupForSize(svg, 1024, 512);
  assert.match(prepared, /width="1024"/);
  assert.match(prepared, /height="512"/);
  assert.match(prepared, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
});

test('extractApkFromBundleBuffer extracts base APK and metadata from synthetic XAPK / MAPK archives', async () => {
  const zip = new JSZip();
  zip.file(
    'manifest.json',
    JSON.stringify({
      package_name: 'com.votri.game',
      name: 'Game Vô Tri Demo',
      version_name: '1.2.3',
    }),
  );
  const fakeBaseApk = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 10, 20, 30, 40]);
  const fakeConfigApk = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2]);
  zip.file('com.votri.game.apk', fakeBaseApk);
  zip.file('config.arm64_v8a.apk', fakeConfigApk);
  zip.file('Android/obb/com.votri.game/main.1.com.votri.game.obb', new Uint8Array([1, 2, 3]));

  const xapkBytes = await zip.generateAsync({type: 'uint8array'});
  const extracted = await extractApkFromBundleBuffer(xapkBytes, 'demo_game.mapk');

  assert.equal(extracted.bundleInfo.archiveFormat, 'MAPK');
  assert.equal(extracted.bundleInfo.packageName, 'com.votri.game');
  assert.equal(extracted.bundleInfo.appName, 'Game Vô Tri Demo');
  assert.equal(extracted.bundleInfo.apkEntries.length, 2);
  assert.equal(extracted.bundleInfo.obbEntries.length, 1);
  assert.equal(extracted.apkEntryName, 'com.votri.game.apk');
  assert.deepEqual(Array.from(extracted.apkBytes), Array.from(fakeBaseApk));
});

test('DOCX, XLSX, and PPTX builders produce valid archives that round-trip cleanly', async () => {
  const docxBytes = await createSimpleDocxBuffer('Xin chào Việt Nam\nDòng thứ hai');
  const docxText = await extractTextFromDocxBuffer(docxBytes);
  assert.match(docxText, /Xin chào Việt Nam/);
  assert.match(docxText, /Dòng thứ hai/);

  const xlsxBytes = await createSimpleXlsxBuffer([
    ['Tên', 'Điểm'],
    ['An', '95'],
  ]);
  const sheets = await extractRowsFromXlsxBuffer(xlsxBytes);
  assert.equal(sheets[0].rows[0][0], 'Tên');
  assert.equal(sheets[0].rows[1][1], '95');

  const pptxBytes = await createSimplePptxBuffer(['Tiêu đề Slide 1\nNội dung', 'Slide 2']);
  const slides = await extractSlidesFromPptxBuffer(pptxBytes);
  assert.equal(slides.length, 2);
  assert.equal(slides[0].lines[0], 'Tiêu đề Slide 1');
  assert.equal(slides[1].lines[0], 'Slide 2');
});

test('encodeWavBuffer creates valid 16-bit RIFF/WAVE header and sample payload', () => {
  const mono = new Float32Array([0, 0.5, -0.5, 1]);
  const wav = encodeWavBuffer([mono], 44100);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
  assert.equal(wav.length, 44 + 4 * 2);
});
