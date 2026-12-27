import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAlphaMaskToRgba,
  applyMaskBrush,
  computeAutoBackgroundMask,
  floodRemoveSeedRegion,
  sampleBorderColors,
} from './backgroundRemoval';

function makeSubjectOnBackdropImage(width = 20, height = 20): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const isSubject = x >= 6 && x <= 13 && y >= 6 && y <= 13;
      if (isSubject) {
        // Dark red foreground subject (with a white inner dot at center to test contiguous protection)
        if (x === 9 && y === 9) {
          rgba[idx] = 250;
          rgba[idx + 1] = 250;
          rgba[idx + 2] = 250;
        } else {
          rgba[idx] = 180;
          rgba[idx + 1] = 25;
          rgba[idx + 2] = 35;
        }
      } else {
        // Clean light gray background
        rgba[idx] = 248;
        rgba[idx + 1] = 248;
        rgba[idx + 2] = 248;
      }
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

test('sampleBorderColors detects outer backdrop color and computeAutoBackgroundMask removes background while protecting interior highlight', () => {
  const width = 20;
  const height = 20;
  const rgba = makeSubjectOnBackdropImage(width, height);

  const palette = sampleBorderColors(rgba, width, height);
  assert.equal(palette.length, 1);
  assert.equal(palette[0].r, 248);

  const mask = computeAutoBackgroundMask(rgba, width, height, {
    tolerance: 32,
    edgeSmooth: 0,
    contiguousOnly: true,
  });

  // Outer background corner must be transparent
  assert.equal(mask[0], 0);
  // Foreground subject pixel must remain opaque
  assert.equal(mask[10 * width + 10], 255);
  // White pixel sealed inside the subject must remain opaque in contiguousOnly mode
  assert.equal(mask[9 * width + 9], 255);

  const output = applyAlphaMaskToRgba(rgba, mask);
  assert.equal(output[3], 0);
  assert.equal(output[(10 * width + 10) * 4 + 3], 255);
});

test('floodRemoveSeedRegion and applyMaskBrush accurately refine the mask', () => {
  const width = 20;
  const height = 20;
  const rgba = makeSubjectOnBackdropImage(width, height);
  const fullMask = new Uint8ClampedArray(width * height).fill(255);

  // Clicking outer background (1,1) removes background, preserves subject
  const afterSeed = floodRemoveSeedRegion(rgba, fullMask, width, height, 1, 1, 30);
  assert.equal(afterSeed[1 * width + 1], 0);
  assert.equal(afterSeed[10 * width + 10], 255);

  // Restore brush restores erased corner pixel
  applyMaskBrush(afterSeed, fullMask, width, height, 1, 1, 2, 'restore');
  assert.equal(afterSeed[1 * width + 1], 255);
});
