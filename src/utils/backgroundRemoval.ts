export interface RgbSample {
  r: number;
  g: number;
  b: number;
}

export interface AutoRemoveBgOptions {
  /** 1..100 sensitivity (higher = removes broader background shades) */
  tolerance: number;
  /** 0..5 edge smoothness feathering radius */
  edgeSmooth: number;
  /** True = flood-fill from outer border edges (protects interior subject); False = global color match */
  contiguousOnly: boolean;
}

export function perceptualColorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const weightR = 2 + rMean / 256;
  const weightG = 4;
  const weightB = 2 + (255 - rMean) / 256;
  return Math.sqrt(weightR * dr * dr + weightG * dg * dg + weightB * db * db);
}

/**
 * Sample dominant background colors around the outer border of the image.
 * Clusters border pixels into up to 4 representative backdrop shades so slight gradients/shadows are captured.
 */
export function sampleBorderColors(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): RgbSample[] {
  if (width <= 0 || height <= 0) return [];
  const samples: RgbSample[] = [];
  const stepX = Math.max(1, Math.floor(width / 48));
  const stepY = Math.max(1, Math.floor(height / 48));

  const pushPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (rgba[idx + 3] < 32) return;
    samples.push({r: rgba[idx], g: rgba[idx + 1], b: rgba[idx + 2]});
  };

  for (let x = 0; x < width; x += stepX) {
    pushPixel(x, 0);
    if (height > 1) pushPixel(x, height - 1);
  }
  for (let y = stepY; y < height - 1; y += stepY) {
    pushPixel(0, y);
    if (width > 1) pushPixel(width - 1, y);
  }

  if (samples.length === 0) return [];

  const clusters: Array<{rSum: number; gSum: number; bSum: number; count: number}> = [];
  for (const s of samples) {
    let matched = false;
    for (const c of clusters) {
      const cr = c.rSum / c.count;
      const cg = c.gSum / c.count;
      const cb = c.bSum / c.count;
      if (perceptualColorDistance(s.r, s.g, s.b, cr, cg, cb) < 42) {
        c.rSum += s.r;
        c.gSum += s.g;
        c.bSum += s.b;
        c.count += 1;
        matched = true;
        break;
      }
    }
    if (!matched && clusters.length < 6) {
      clusters.push({rSum: s.r, gSum: s.g, bSum: s.b, count: 1});
    }
  }

  clusters.sort((a, b) => b.count - a.count);
  return clusters.slice(0, 4).map((c) => ({
    r: Math.round(c.rSum / c.count),
    g: Math.round(c.gSum / c.count),
    b: Math.round(c.bSum / c.count),
  }));
}

function minDistanceToPalette(
  r: number,
  g: number,
  b: number,
  palette: ReadonlyArray<RgbSample>,
): number {
  let min = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const p = palette[i];
    const d = perceptualColorDistance(r, g, b, p.r, p.g, p.b);
    if (d < min) min = d;
  }
  return min;
}

/**
 * Generates an alpha mask (0 = removed background, 255 = foreground subject)
 * using edge-seeded BFS or global similarity + soft edge transition.
 */
export function computeAutoBackgroundMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: AutoRemoveBgOptions,
): Uint8ClampedArray {
  const total = width * height;
  const alpha = new Uint8ClampedArray(total);
  for (let i = 0; i < total; i++) {
    alpha[i] = rgba[i * 4 + 3];
  }

  if (total === 0) return alpha;

  const palette = sampleBorderColors(rgba, width, height);
  if (palette.length === 0) return alpha;

  // Map 1..100 slider to perceptual distance threshold (~18 .. ~215)
  const clampedTol = Math.max(1, Math.min(100, options.tolerance));
  const hardThreshold = 14 + clampedTol * 1.95;
  const softSpan = Math.max(8, options.edgeSmooth * 9 + 10);
  const softThreshold = hardThreshold + softSpan;

  if (!options.contiguousOnly) {
    for (let i = 0; i < total; i++) {
      const origA = alpha[i];
      if (origA === 0) continue;
      const off = i * 4;
      const d = minDistanceToPalette(rgba[off], rgba[off + 1], rgba[off + 2], palette);
      if (d <= hardThreshold) {
        alpha[i] = 0;
      } else if (d < softThreshold) {
        const factor = (d - hardThreshold) / (softThreshold - hardThreshold);
        alpha[i] = Math.round(origA * factor);
      }
    }
    return featherMaskEdges(alpha, width, height, options.edgeSmooth);
  }

  // Contiguous edge-seeded flood fill
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    const off = idx * 4;
    if (rgba[off + 3] < 24) {
      alpha[idx] = 0;
      queue[tail++] = idx;
      return;
    }
    const d = minDistanceToPalette(rgba[off], rgba[off + 1], rgba[off + 2], palette);
    if (d <= softThreshold) {
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x);
    if (height > 1) trySeed((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(y * width);
    if (width > 1) trySeed(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const off = idx * 4;
    const origA = rgba[off + 3];
    if (origA < 24) {
      alpha[idx] = 0;
    } else {
      const d = minDistanceToPalette(rgba[off], rgba[off + 1], rgba[off + 2], palette);
      if (d <= hardThreshold) {
        alpha[idx] = 0;
      } else if (d < softThreshold) {
        const factor = (d - hardThreshold) / (softThreshold - hardThreshold);
        alpha[idx] = Math.min(alpha[idx], Math.round(origA * factor));
      } else {
        continue;
      }
    }

    const x = idx % width;
    const y = (idx - x) / width;

    const checkNeighbor = (nIdx: number) => {
      if (visited[nIdx]) return;
      visited[nIdx] = 1;
      const nOff = nIdx * 4;
      if (rgba[nOff + 3] < 24) {
        alpha[nIdx] = 0;
        queue[tail++] = nIdx;
        return;
      }
      const nd = minDistanceToPalette(rgba[nOff], rgba[nOff + 1], rgba[nOff + 2], palette);
      if (nd <= softThreshold) {
        queue[tail++] = nIdx;
      }
    };

    if (x > 0) checkNeighbor(idx - 1);
    if (x + 1 < width) checkNeighbor(idx + 1);
    if (y > 0) checkNeighbor(idx - width);
    if (y + 1 < height) checkNeighbor(idx + width);
  }

  return featherMaskEdges(alpha, width, height, options.edgeSmooth);
}

/**
 * Removes a contiguous region starting from a clicked seed coordinate (x, y).
 */
export function floodRemoveSeedRegion(
  rgba: Uint8ClampedArray,
  alphaMask: Uint8ClampedArray,
  width: number,
  height: number,
  seedX: number,
  seedY: number,
  tolerance: number,
): Uint8ClampedArray {
  const next = new Uint8ClampedArray(alphaMask);
  const sx = Math.max(0, Math.min(width - 1, Math.round(seedX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(seedY)));
  const startIdx = sy * width + sx;
  const startOff = startIdx * 4;
  const target: RgbSample = {
    r: rgba[startOff],
    g: rgba[startOff + 1],
    b: rgba[startOff + 2],
  };

  const threshold = 14 + Math.max(1, Math.min(100, tolerance)) * 1.9;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const idx = queue[head++];
    const off = idx * 4;
    const d = perceptualColorDistance(rgba[off], rgba[off + 1], rgba[off + 2], target.r, target.g, target.b);
    if (d <= threshold) {
      next[idx] = 0;
    } else {
      continue;
    }

    const x = idx % width;
    const y = (idx - x) / width;

    const pushIfReady = (nIdx: number) => {
      if (visited[nIdx]) return;
      visited[nIdx] = 1;
      const nOff = nIdx * 4;
      const nd = perceptualColorDistance(rgba[nOff], rgba[nOff + 1], rgba[nOff + 2], target.r, target.g, target.b);
      if (nd <= threshold) {
        queue[tail++] = nIdx;
      }
    };

    if (x > 0) pushIfReady(idx - 1);
    if (x + 1 < width) pushIfReady(idx + 1);
    if (y > 0) pushIfReady(idx - width);
    if (y + 1 < height) pushIfReady(idx + width);
  }

  return next;
}

export function featherMaskEdges(
  alphaMask: Uint8ClampedArray,
  width: number,
  height: number,
  passes: number,
): Uint8ClampedArray {
  const count = Math.max(0, Math.min(5, Math.round(passes)));
  if (count === 0 || width < 3 || height < 3) return alphaMask;

  let current = new Uint8ClampedArray(alphaMask);
  for (let p = 0; p < count; p++) {
    const next = new Uint8ClampedArray(current);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const a = current[idx];
        const minN = Math.min(
          current[idx - 1],
          current[idx + 1],
          current[idx - width],
          current[idx + width],
        );
        const maxN = Math.max(
          current[idx - 1],
          current[idx + 1],
          current[idx - width],
          current[idx + width],
        );
        // Only smooth pixels along the boundary (between opaque and transparent)
        if (minN !== maxN) {
          const avg = Math.round(
            (a * 4 +
              current[idx - 1] +
              current[idx + 1] +
              current[idx - width] +
              current[idx + width]) /
              8,
          );
          next[idx] = avg;
        }
      }
    }
    current = next;
  }
  return current;
}

export function applyMaskBrush(
  alphaMask: Uint8ClampedArray,
  originalAlpha: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  mode: 'erase' | 'restore',
): void {
  const r = Math.max(1, Math.round(radius));
  const rSq = r * r;
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= rSq) {
        const idx = y * width + x;
        alphaMask[idx] = mode === 'erase' ? 0 : originalAlpha[idx];
      }
    }
  }
}

export function applyAlphaMaskToRgba(
  sourceRgba: Uint8ClampedArray,
  alphaMask: Uint8ClampedArray,
): Uint8ClampedArray {
  const output = new Uint8ClampedArray(sourceRgba);
  const total = Math.min(alphaMask.length, Math.floor(output.length / 4));
  for (let i = 0; i < total; i++) {
    output[i * 4 + 3] = alphaMask[i];
  }
  return output;
}
