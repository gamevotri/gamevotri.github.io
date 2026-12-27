import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPickedColorInfo,
  extractDominantPalette,
  formatPaletteExport,
  getAccessibleTextColor,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
} from './colorTools';

test('RGB <-> HEX <-> HSL conversions and contrast checks are accurate', () => {
  assert.equal(rgbToHex(224, 70, 38), '#E04626');
  assert.deepEqual(hexToRgb('#E04626'), {r: 224, g: 70, b: 38});
  assert.deepEqual(hexToRgb('#fff'), {r: 255, g: 255, b: 255});
  assert.deepEqual(rgbToHsl(255, 0, 0), {h: 0, s: 100, l: 50});
  assert.deepEqual(rgbToHsl(0, 255, 0), {h: 120, s: 100, l: 50});

  assert.equal(getAccessibleTextColor({r: 255, g: 255, b: 255}), '#000000');
  assert.equal(getAccessibleTextColor({r: 15, g: 23, b: 42}), '#FFFFFF');

  const info = buildPickedColorInfo(20, 100, 214);
  assert.equal(info.hex, '#1464D6');
  assert.equal(info.rgbText, 'rgb(20, 100, 214)');
  assert.match(info.hslText, /^hsl\(\d+, \d+%, \d+%\)$/);
});

test('extractDominantPalette extracts dominant distinct colors from an image buffer', () => {
  // Build 30x10 RGBA buffer: 50% red, 30% blue, 20% yellow
  const width = 30;
  const height = 10;
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (x < 15) {
        data[idx] = 220;
        data[idx + 1] = 30;
        data[idx + 2] = 30;
      } else if (x < 24) {
        data[idx] = 20;
        data[idx + 1] = 90;
        data[idx + 2] = 220;
      } else {
        data[idx] = 240;
        data[idx + 1] = 200;
        data[idx + 2] = 20;
      }
      data[idx + 3] = 255;
    }
  }

  const palette = extractDominantPalette(data, width, height, 4);
  assert.equal(palette.length, 3);
  assert.equal(palette[0].hex, '#DC1E1E');
  assert.equal(palette[1].hex, '#145ADC');
  assert.equal(palette[2].hex, '#F0C814');

  const css = formatPaletteExport(palette, 'css');
  assert.match(css, /--palette-color-1: #DC1E1E;/);
  const json = JSON.parse(formatPaletteExport(palette, 'json')) as Array<{hex: string}>;
  assert.equal(json.length, 3);
});
