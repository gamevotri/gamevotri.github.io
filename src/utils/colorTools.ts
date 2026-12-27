export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface PickedColorInfo {
  hex: string;
  rgb: RgbColor;
  hsl: HslColor;
  rgbText: string;
  hslText: string;
  textColor: '#000000' | '#FFFFFF';
}

export interface PaletteSwatch {
  hex: string;
  rgb: RgbColor;
  hsl: HslColor;
  ratio: number;
  percentage: number;
  textColor: '#000000' | '#FFFFFF';
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return null;
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = clampByte(r) / 255;
  const gn = clampByte(g) / 255;
  const bn = clampByte(b) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function getRelativeLuminance(rgb: RgbColor): number {
  const channel = (v: number) => {
    const s = clampByte(v) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function getContrastRatio(a: RgbColor, b: RgbColor): number {
  const la = getRelativeLuminance(a);
  const lb = getRelativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getAccessibleTextColor(bg: RgbColor): '#000000' | '#FFFFFF' {
  const blackContrast = getContrastRatio(bg, {r: 0, g: 0, b: 0});
  const whiteContrast = getContrastRatio(bg, {r: 255, g: 255, b: 255});
  return blackContrast >= whiteContrast ? '#000000' : '#FFFFFF';
}

export function buildPickedColorInfo(r: number, g: number, b: number): PickedColorInfo {
  const rgb = {r: clampByte(r), g: clampByte(g), b: clampByte(b)};
  const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return {
    hex,
    rgb,
    hsl,
    rgbText: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hslText: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    textColor: getAccessibleTextColor(rgb),
  };
}

function colorDistSq(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
}

/**
 * Deterministic dominant color palette extraction directly on device.
 * Samples pixels into quantized 5-bit buckets, then selects diverse centers
 * and runs quick weighted k-means refinement.
 */
export function extractDominantPalette(
  rgbaData: Uint8ClampedArray,
  width: number,
  height: number,
  count: number = 6,
): PaletteSwatch[] {
  const targetCount = Math.max(2, Math.min(12, Math.round(count)));
  const totalPixels = Math.max(0, Math.min(width * height, Math.floor(rgbaData.length / 4)));
  if (totalPixels === 0) return [];

  const stride = Math.max(1, Math.floor(totalPixels / 12000));
  const buckets = new Map<number, {rSum: number; gSum: number; bSum: number; weight: number}>();
  let sampledCount = 0;

  for (let i = 0; i < totalPixels; i += stride) {
    const offset = i * 4;
    const a = rgbaData[offset + 3];
    if (a < 128) continue;
    const r = rgbaData[offset];
    const g = rgbaData[offset + 1];
    const b = rgbaData[offset + 2];

    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const prev = buckets.get(key);
    if (prev) {
      prev.rSum += r;
      prev.gSum += g;
      prev.bSum += b;
      prev.weight += 1;
    } else {
      buckets.set(key, {rSum: r, gSum: g, bSum: b, weight: 1});
    }
    sampledCount += 1;
  }

  if (buckets.size === 0 || sampledCount === 0) return [];

  const points = Array.from(buckets.values()).map((entry) => ({
    r: entry.rSum / entry.weight,
    g: entry.gSum / entry.weight,
    b: entry.bSum / entry.weight,
    weight: entry.weight,
  }));
  points.sort((a, b) => b.weight - a.weight);

  if (points.length <= targetCount) {
    return points.map((p) => {
      const rgb = {r: clampByte(p.r), g: clampByte(p.g), b: clampByte(p.b)};
      const ratio = p.weight / sampledCount;
      return {
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        hsl: rgbToHsl(rgb.r, rgb.g, rgb.b),
        ratio,
        percentage: Math.max(1, Math.round(ratio * 100)),
        textColor: getAccessibleTextColor(rgb),
      };
    });
  }

  // Seed initial centers favoring high weight AND distinct color distance
  const centers: RgbColor[] = [{r: points[0].r, g: points[0].g, b: points[0].b}];
  while (centers.length < targetCount) {
    let bestPoint = points[0];
    let bestScore = -1;
    for (let i = 0; i < Math.min(points.length, 320); i++) {
      const pt = points[i];
      let minDist = Infinity;
      for (const c of centers) {
        const d = colorDistSq(pt, c);
        if (d < minDist) minDist = d;
      }
      const score = minDist * Math.pow(pt.weight, 0.35);
      if (score > bestScore) {
        bestScore = score;
        bestPoint = pt;
      }
    }
    centers.push({r: bestPoint.r, g: bestPoint.g, b: bestPoint.b});
  }

  const assignments = new Int32Array(points.length);
  for (let iter = 0; iter < 6; iter++) {
    const accum = centers.map(() => ({r: 0, g: 0, b: 0, w: 0}));
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      let nearest = 0;
      let nearestDist = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = colorDistSq(pt, centers[c]);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = c;
        }
      }
      assignments[i] = nearest;
      accum[nearest].r += pt.r * pt.weight;
      accum[nearest].g += pt.g * pt.weight;
      accum[nearest].b += pt.b * pt.weight;
      accum[nearest].w += pt.weight;
    }

    for (let c = 0; c < centers.length; c++) {
      if (accum[c].w > 0) {
        centers[c] = {
          r: accum[c].r / accum[c].w,
          g: accum[c].g / accum[c].w,
          b: accum[c].b / accum[c].w,
        };
      }
    }
  }

  const clusterWeights = new Array<number>(centers.length).fill(0);
  for (let i = 0; i < points.length; i++) {
    clusterWeights[assignments[i]] += points[i].weight;
  }

  const deduped = new Map<string, {rgb: RgbColor; weight: number}>();
  for (let c = 0; c < centers.length; c++) {
    if (clusterWeights[c] <= 0) continue;
    const rgb = {
      r: clampByte(centers[c].r),
      g: clampByte(centers[c].g),
      b: clampByte(centers[c].b),
    };
    const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
    const existing = deduped.get(hex);
    if (existing) {
      existing.weight += clusterWeights[c];
    } else {
      deduped.set(hex, {rgb, weight: clusterWeights[c]});
    }
  }

  return Array.from(deduped.entries())
    .sort((a, b) => b[1].weight - a[1].weight)
    .map(([hex, entry]) => {
      const ratio = entry.weight / sampledCount;
      return {
        hex,
        rgb: entry.rgb,
        hsl: rgbToHsl(entry.rgb.r, entry.rgb.g, entry.rgb.b),
        ratio,
        percentage: Math.max(1, Math.round(ratio * 100)),
        textColor: getAccessibleTextColor(entry.rgb),
      };
    });
}

export function formatPaletteExport(
  swatches: ReadonlyArray<PaletteSwatch>,
  format: 'hex' | 'css' | 'tailwind' | 'json',
): string {
  if (format === 'hex') {
    return swatches.map((s) => s.hex).join('\n');
  }
  if (format === 'css') {
    return `:root {\n${swatches
      .map((s, idx) => `  --palette-color-${idx + 1}: ${s.hex};`)
      .join('\n')}\n}`;
  }
  if (format === 'tailwind') {
    return `colors: {\n${swatches
      .map((s, idx) => `  'brand-${idx + 1}': '${s.hex}',`)
      .join('\n')}\n}`;
  }
  return JSON.stringify(
    swatches.map((s, idx) => ({
      index: idx + 1,
      hex: s.hex,
      rgb: `rgb(${s.rgb.r}, ${s.rgb.g}, ${s.rgb.b})`,
      hsl: `hsl(${s.hsl.h}, ${s.hsl.s}%, ${s.hsl.l}%)`,
      percentage: s.percentage,
    })),
    null,
    2,
  );
}
