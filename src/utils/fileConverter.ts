import JSZip from 'jszip';
import {PDFDocument} from 'pdf-lib';

export type FileCategory =
  | 'apk-bundle'
  | 'svg'
  | 'image'
  | 'document'
  | 'audio'
  | 'video'
  | 'unknown';

export type TargetFormat =
  | 'apk'
  | 'zip'
  | 'png'
  | 'jpg'
  | 'webp'
  | 'svg'
  | 'pdf'
  | 'txt'
  | 'html'
  | 'csv'
  | 'json'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'wav'
  | 'webm'
  | 'mp4';

export interface SvgDimensions {
  width: number;
  height: number;
  aspectRatio: number;
}

export interface AndroidBundleInfo {
  archiveFormat: string;
  packageName: string | null;
  appName: string | null;
  versionName: string | null;
  apkEntries: Array<{
    name: string;
    size: number;
    isBase: boolean;
  }>;
  obbEntries: string[];
  recommendedBaseApk: string | null;
}

export interface ConversionOptions {
  targetFormat: TargetFormat;
  /** PNG / JPG / WebP target width (for SVG or raster resize) */
  width?: number;
  /** PNG / JPG / WebP target height (for SVG or raster resize) */
  height?: number;
  /** 'transparent' or hex color like '#FFFFFF' */
  background?: 'transparent' | string;
  /** Image compression quality 0.1..1 */
  quality?: number;
  /** Specific APK entry name inside bundle when converting xapk/apkm/mapk/apks -> apk */
  preferredApkEntry?: string;
  /** Progress callback 0..100 */
  onProgress?: (percent: number, stage: string) => void;
}

export interface ConvertedFileResult {
  blob: Blob;
  fileName: string;
  mimeType: string;
  summary: string;
  warnings: string[];
  bundleInfo?: AndroidBundleInfo;
}

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  'apk-bundle': 'Gói ứng dụng Android (XAPK / MAPK / APK)',
  svg: 'Đồ họa Vector SVG',
  image: 'Hình ảnh',
  document: 'Tài liệu (Word / Excel / PowerPoint / PDF / Văn bản)',
  audio: 'Âm thanh / Nhạc',
  video: 'Video',
  unknown: 'Định dạng khác',
};

export const FORMAT_META: Record<TargetFormat, {label: string; ext: string; mime: string}> = {
  apk: {label: 'APK (Cài đặt Android)', ext: 'apk', mime: 'application/vnd.android.package-archive'},
  zip: {label: 'ZIP (Gói giải nén)', ext: 'zip', mime: 'application/zip'},
  png: {label: 'PNG (Nền trong suốt)', ext: 'png', mime: 'image/png'},
  jpg: {label: 'JPG / JPEG', ext: 'jpg', mime: 'image/jpeg'},
  webp: {label: 'WebP (Nhẹ)', ext: 'webp', mime: 'image/webp'},
  svg: {label: 'SVG', ext: 'svg', mime: 'image/svg+xml'},
  pdf: {label: 'PDF', ext: 'pdf', mime: 'application/pdf'},
  txt: {label: 'TXT (Văn bản thuần)', ext: 'txt', mime: 'text/plain;charset=utf-8'},
  html: {label: 'HTML (Trang web)', ext: 'html', mime: 'text/html;charset=utf-8'},
  csv: {label: 'CSV (Bảng tính)', ext: 'csv', mime: 'text/csv;charset=utf-8'},
  json: {label: 'JSON (Dữ liệu)', ext: 'json', mime: 'application/json;charset=utf-8'},
  docx: {label: 'Word (.docx)', ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'},
  xlsx: {label: 'Excel (.xlsx)', ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},
  pptx: {label: 'PowerPoint (.pptx)', ext: 'pptx', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'},
  wav: {label: 'WAV (Âm thanh chuẩn)', ext: 'wav', mime: 'audio/wav'},
  webm: {label: 'WebM', ext: 'webm', mime: 'video/webm'},
  mp4: {label: 'MP4', ext: 'mp4', mime: 'video/mp4'},
};

export function getFileExtension(fileName: string): string {
  const clean = fileName.trim().split('?')[0].split('#')[0];
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1).toLowerCase();
}

export function buildConvertedFileName(originalName: string, targetExt: string): string {
  const clean = originalName.trim() || 'converted-file';
  const dot = clean.lastIndexOf('.');
  const stem = dot > 0 ? clean.slice(0, dot) : clean;
  return `${stem}.${targetExt.replace(/^\./, '').toLowerCase()}`;
}

export function detectFileCategory(fileName: string, mimeType: string = ''): FileCategory {
  const ext = getFileExtension(fileName);
  const mime = mimeType.toLowerCase();

  if (['xapk', 'apkm', 'mapk', 'apks', 'apk'].includes(ext) || mime.includes('android.package')) {
    return 'apk-bundle';
  }
  if (ext === 'svg' || mime === 'image/svg+xml') {
    return 'svg';
  }
  if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'ico', 'avif'].includes(ext) || mime.startsWith('image/')) {
    return 'image';
  }
  if (
    ['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'md', 'html', 'htm', 'csv', 'json', 'xml'].includes(ext) ||
    mime.includes('pdf') ||
    mime.includes('wordprocessingml') ||
    mime.includes('spreadsheetml') ||
    mime.includes('presentationml') ||
    mime.startsWith('text/') ||
    mime === 'application/json'
  ) {
    return 'document';
  }
  if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'opus'].includes(ext) || mime.startsWith('audio/')) {
    return 'audio';
  }
  if (['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'].includes(ext) || mime.startsWith('video/')) {
    return 'video';
  }
  return 'unknown';
}

export function getSupportedTargetFormats(
  fileName: string,
  mimeType: string = '',
): TargetFormat[] {
  const ext = getFileExtension(fileName);
  const cat = detectFileCategory(fileName, mimeType);

  switch (cat) {
    case 'apk-bundle':
      if (ext === 'apk') return ['zip'];
      return ['apk', 'zip'];
    case 'svg':
      return ['png', 'jpg', 'webp', 'pdf'];
    case 'image':
      return ['png', 'jpg', 'webp', 'pdf', 'svg'];
    case 'document': {
      if (ext === 'xlsx' || ext === 'csv') return ['pdf', 'csv', 'xlsx', 'json', 'txt', 'html'];
      if (ext === 'json') return ['csv', 'xlsx', 'txt', 'html', 'pdf'];
      if (ext === 'pptx') return ['pdf', 'txt', 'html', 'pptx'];
      if (ext === 'pdf') return ['txt', 'pdf'];
      if (ext === 'docx') return ['pdf', 'txt', 'html', 'docx'];
      return ['pdf', 'docx', 'txt', 'html', 'pptx', 'json'];
    }
    case 'audio':
      return ['wav', 'webm'];
    case 'video':
      return ['webm', 'mp4', 'wav', 'png'];
    default:
      return ['zip'];
  }
}

function parseLengthAttr(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.endsWith('%')) return null;
  const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)(px|pt|pc|mm|cm|in|em|rem)?$/);
  if (!match) return null;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const unit = match[2] || 'px';
  const mult: Record<string, number> = {
    px: 1,
    pt: 96 / 72,
    pc: 16,
    in: 96,
    cm: 96 / 2.54,
    mm: 96 / 25.4,
    em: 16,
    rem: 16,
  };
  return Math.round(num * (mult[unit] ?? 1));
}

export function parseSvgDimensions(svgText: string): SvgDimensions {
  const openTagMatch = svgText.match(/<svg\b([^>]*)>/i);
  const attrs = openTagMatch ? openTagMatch[1] : '';

  const widthMatch = attrs.match(/\bwidth\s*=\s*["']([^"']+)["']/i);
  const heightMatch = attrs.match(/\bheight\s*=\s*["']([^"']+)["']/i);
  const viewBoxMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);

  let vbWidth: number | null = null;
  let vbHeight: number | null = null;
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map((v) => parseFloat(v));
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      vbWidth = parts[2];
      vbHeight = parts[3];
    }
  }

  let w = parseLengthAttr(widthMatch?.[1]) ?? (vbWidth ? Math.round(vbWidth) : null);
  let h = parseLengthAttr(heightMatch?.[1]) ?? (vbHeight ? Math.round(vbHeight) : null);

  if (w && !h && vbWidth && vbHeight) {
    h = Math.max(1, Math.round((w * vbHeight) / vbWidth));
  } else if (!w && h && vbWidth && vbHeight) {
    w = Math.max(1, Math.round((h * vbWidth) / vbHeight));
  }

  const finalW = Math.max(16, Math.min(8192, w ?? 512));
  const finalH = Math.max(16, Math.min(8192, h ?? 512));
  return {
    width: finalW,
    height: finalH,
    aspectRatio: finalW / finalH,
  };
}

export function resolveTargetDimensions(
  intrinsic: SvgDimensions,
  requestedWidth?: number,
  requestedHeight?: number,
  lockAspect: boolean = true,
): {width: number; height: number} {
  const clampDim = (n: number) => Math.max(16, Math.min(8192, Math.round(n)));
  const wValid = typeof requestedWidth === 'number' && Number.isFinite(requestedWidth) && requestedWidth > 0;
  const hValid = typeof requestedHeight === 'number' && Number.isFinite(requestedHeight) && requestedHeight > 0;

  if (wValid && hValid) {
    return {width: clampDim(requestedWidth!), height: clampDim(requestedHeight!)};
  }
  if (wValid) {
    const w = clampDim(requestedWidth!);
    const h = lockAspect ? clampDim(w / intrinsic.aspectRatio) : intrinsic.height;
    return {width: w, height: h};
  }
  if (hValid) {
    const h = clampDim(requestedHeight!);
    const w = lockAspect ? clampDim(h * intrinsic.aspectRatio) : intrinsic.width;
    return {width: w, height: h};
  }
  return {width: intrinsic.width, height: intrinsic.height};
}

export function prepareSvgMarkupForSize(
  svgText: string,
  targetWidth: number,
  targetHeight: number,
): string {
  const intrinsic = parseSvgDimensions(svgText);
  return svgText.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    let cleaned = attrs
      .replace(/\s*\bwidth\s*=\s*["'][^"']*["']/gi, '')
      .replace(/\s*\bheight\s*=\s*["'][^"']*["']/gi, '');
    if (!/\bxmlns\s*=/i.test(cleaned)) {
      cleaned += ' xmlns="http://www.w3.org/2000/svg"';
    }
    if (!/\bviewBox\s*=/i.test(cleaned)) {
      cleaned += ` viewBox="0 0 ${intrinsic.width} ${intrinsic.height}"`;
    }
    return `<svg${cleaned} width="${Math.round(targetWidth)}" height="${Math.round(targetHeight)}">`;
  });
}

function getZipEntryUncompressedSize(entry: JSZip.JSZipObject): number {
  const data = (entry as unknown as {_data?: {uncompressedSize?: number}})._data;
  return typeof data?.uncompressedSize === 'number' ? data.uncompressedSize : 0;
}

function scoreApkEntryName(name: string, packageName: string | null): number {
  const lower = name.toLowerCase();
  const baseName = lower.split('/').pop() || lower;
  let score = 0;
  if (baseName === 'base.apk') score += 1000;
  if (packageName && baseName === `${packageName.toLowerCase()}.apk`) score += 900;
  if (!baseName.startsWith('config.') && !baseName.startsWith('split_')) score += 400;
  if (baseName.includes('arm64')) score += 40;
  if (baseName.startsWith('config.')) score -= 300;
  if (baseName.startsWith('split_')) score -= 200;
  return score;
}

export async function inspectAndroidBundleBuffer(
  buffer: ArrayBuffer | Uint8Array,
  archiveFileName: string,
): Promise<AndroidBundleInfo> {
  const zip = await JSZip.loadAsync(buffer);
  let packageName: string | null = null;
  let appName: string | null = null;
  let versionName: string | null = null;

  const manifestObj = zip.file(/^manifest\.json$/i)[0];
  if (manifestObj) {
    try {
      const parsed = JSON.parse(await manifestObj.async('string')) as Record<string, unknown>;
      if (typeof parsed.package_name === 'string') packageName = parsed.package_name;
      if (typeof parsed.name === 'string') appName = parsed.name;
      if (typeof parsed.version_name === 'string') versionName = parsed.version_name;
    } catch {
      // Ignore malformed manifest.json
    }
  }

  const infoObj = zip.file(/^info\.json$/i)[0];
  if (infoObj && (!packageName || !appName)) {
    try {
      const parsed = JSON.parse(await infoObj.async('string')) as Record<string, unknown>;
      if (!packageName && typeof parsed.pname === 'string') packageName = parsed.pname;
      if (!appName && typeof parsed.app_name === 'string') appName = parsed.app_name;
      if (!versionName && typeof parsed.release_version === 'string') versionName = parsed.release_version;
    } catch {
      // Ignore malformed info.json
    }
  }

  const apkFiles: Array<{name: string; size: number; score: number}> = [];
  const obbEntries: string[] = [];

  zip.forEach((relPath, entry) => {
    if (entry.dir) return;
    const lower = relPath.toLowerCase();
    if (lower.endsWith('.apk')) {
      apkFiles.push({
        name: relPath,
        size: getZipEntryUncompressedSize(entry),
        score: scoreApkEntryName(relPath, packageName),
      });
    } else if (lower.endsWith('.obb')) {
      obbEntries.push(relPath);
    }
  });

  apkFiles.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.size - a.size;
  });

  const recommendedBaseApk = apkFiles[0]?.name ?? null;
  return {
    archiveFormat: getFileExtension(archiveFileName).toUpperCase() || 'XAPK',
    packageName,
    appName,
    versionName,
    apkEntries: apkFiles.map((f) => ({
      name: f.name,
      size: f.size,
      isBase: f.name === recommendedBaseApk,
    })),
    obbEntries,
    recommendedBaseApk,
  };
}

export async function extractApkFromBundleBuffer(
  buffer: ArrayBuffer | Uint8Array,
  archiveFileName: string,
  preferredEntryName?: string,
): Promise<{
  apkBytes: Uint8Array;
  apkEntryName: string;
  bundleInfo: AndroidBundleInfo;
}> {
  const zip = await JSZip.loadAsync(buffer);
  const bundleInfo = await inspectAndroidBundleBuffer(buffer, archiveFileName);

  const chosenName =
    preferredEntryName && zip.file(preferredEntryName)
      ? preferredEntryName
      : bundleInfo.recommendedBaseApk;

  if (!chosenName) {
    throw new Error('Không tìm thấy tệp .apk bên trong gói này.');
  }

  const entry = zip.file(chosenName);
  if (!entry) {
    throw new Error(`Không tìm thấy tệp ${chosenName} trong gói.`);
  }

  const apkBytes = await entry.async('uint8array');
  return {apkBytes, apkEntryName: chosenName, bundleInfo};
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function extractTextFromDocxBuffer(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const docXml = await zip.file('word/document.xml')?.async('string');
  if (!docXml) {
    throw new Error('Tệp .docx không có nội dung word/document.xml hợp lệ.');
  }
  const paragraphs = docXml.split(/<\/w:p>/i);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const runs = Array.from(para.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/gi)).map((m) =>
      decodeXmlEntities(m[1]),
    );
    const joined = runs.join('');
    if (joined.trim()) {
      lines.push(joined);
    }
  }
  return lines.join('\n\n') || '(Tài liệu Word trống)';
}

function parseColumnIndex(cellRef: string): number {
  const letters = cellRef.replace(/[0-9]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

export async function extractRowsFromXlsxBuffer(
  buffer: ArrayBuffer | Uint8Array,
): Promise<{sheetName: string; rows: string[][]}[]> {
  const zip = await JSZip.loadAsync(buffer);
  const sharedStrings: string[] = [];
  const sharedXml = await zip.file('xl/sharedStrings.xml')?.async('string');
  if (sharedXml) {
    const siMatches = sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/gi);
    for (const si of siMatches) {
      const textParts = Array.from(si[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/gi)).map((m) =>
        decodeXmlEntities(m[1]),
      );
      sharedStrings.push(textParts.join(''));
    }
  }

  const sheetFiles = Object.keys(zip.files)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));

  if (sheetFiles.length === 0) {
    throw new Error('Không tìm thấy worksheet nào trong tệp .xlsx.');
  }

  const sheets: {sheetName: string; rows: string[][]}[] = [];
  for (let idx = 0; idx < sheetFiles.length; idx++) {
    const xml = await zip.file(sheetFiles[idx])!.async('string');
    const rows: string[][] = [];
    for (const rowMatch of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)) {
      const cells: string[] = [];
      for (const cellMatch of rowMatch[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/gi)) {
        const attrs = cellMatch[1];
        const body = cellMatch[2];
        const refMatch = attrs.match(/\br="([A-Z]+\d+)"/i);
        const typeMatch = attrs.match(/\bt="([^"]+)"/i);
        const cellType = typeMatch?.[1] || '';
        const colIdx = refMatch ? parseColumnIndex(refMatch[1]) : cells.length;

        let val = '';
        if (cellType === 's') {
          const vMatch = body.match(/<v>([\s\S]*?)<\/v>/i);
          const sIdx = vMatch ? parseInt(vMatch[1], 10) : -1;
          val = sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : '';
        } else if (cellType === 'inlineStr') {
          val = Array.from(body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/gi))
            .map((m) => decodeXmlEntities(m[1]))
            .join('');
        } else {
          const vMatch = body.match(/<v>([\s\S]*?)<\/v>/i);
          val = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        }

        while (cells.length <= colIdx) cells.push('');
        cells[colIdx] = val;
      }
      if (cells.some((c) => c !== '')) rows.push(cells);
    }
    sheets.push({sheetName: `Sheet ${idx + 1}`, rows});
  }

  return sheets;
}

export async function extractSlidesFromPptxBuffer(
  buffer: ArrayBuffer | Uint8Array,
): Promise<{slideNumber: number; lines: string[]}[]> {
  const zip = await JSZip.loadAsync(buffer);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));

  if (slideFiles.length === 0) {
    throw new Error('Không tìm thấy slide nào trong tệp .pptx.');
  }

  const slides: {slideNumber: number; lines: string[]}[] = [];
  for (let idx = 0; idx < slideFiles.length; idx++) {
    const xml = await zip.file(slideFiles[idx])!.async('string');
    const lines: string[] = [];
    for (const paraMatch of xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/gi)) {
      const text = Array.from(paraMatch[1].matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/gi))
        .map((m) => decodeXmlEntities(m[1]))
        .join('')
        .trim();
      if (text) lines.push(text);
    }
    slides.push({slideNumber: idx + 1, lines});
  }
  return slides;
}

export async function createSimpleDocxBuffer(text: string): Promise<Uint8Array> {
  const zip = new JSZip();
  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`)
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${paragraphs}<w:sectPr/></w:body>
</w:document>`,
  );

  return zip.generateAsync({type: 'uint8array'});
}

function colIndexToName(idx: number): string {
  let n = idx + 1;
  let name = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

export async function createSimpleXlsxBuffer(rows: string[][]): Promise<Uint8Array> {
  const zip = new JSZip();
  const safeRows = rows.length > 0 ? rows : [['']];
  const rowXml = safeRows
    .map((row, rIdx) => {
      const cellsXml = row
        .map((val, cIdx) => {
          const ref = `${colIndexToName(cIdx)}${rIdx + 1}`;
          const numVal = Number(val);
          if (val !== '' && Number.isFinite(numVal) && /^-?\d+(\.\d+)?$/.test(val.trim())) {
            return `<c r="${ref}"><v>${val.trim()}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`,
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXml}</sheetData>
</worksheet>`,
  );

  return zip.generateAsync({type: 'uint8array'});
}

export async function createSimplePptxBuffer(slideTexts: string[]): Promise<Uint8Array> {
  const zip = new JSZip();
  const slides = slideTexts.length > 0 ? slideTexts : ['Slide trống'];

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
  );

  const slideOverrides = slides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
    )
    .join('\n');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  ${slideOverrides}
</Types>`,
  );

  const presRels = slides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
    )
    .join('\n');
  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${presRels}
</Relationships>`,
  );

  const sldIdList = slides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`)
    .join('');
  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>${sldIdList}</p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
  );

  slides.forEach((content, i) => {
    const paras = content
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .map(
        (line) =>
          `<a:p><a:r><a:rPr lang="vi-VN" sz="2000"/><a:t>${escapeXml(line)}</a:t></a:r></a:p>`,
      )
      .join('');
    zip.file(
      `ppt/slides/slide${i + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="TextBox"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="8229600" cy="5943600"/></a:xfrm></p:spPr>
        <p:txBody><a:bodyPr/><a:lstStyle/>${paras || '<a:p><a:endParaRPr/></a:p>'}</p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
</p:sld>`,
    );
  });

  return zip.generateAsync({type: 'uint8array'});
}

/**
 * Encodes multi-channel float32 PCM samples into a standard RIFF/WAVE 16-bit PCM Uint8Array.
 */
export function encodeWavBuffer(
  channels: ReadonlyArray<Float32Array>,
  sampleRate: number,
): Uint8Array {
  const numChannels = Math.max(1, channels.length);
  const frameCount = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const dataByteLength = frameCount * numChannels * bytesPerSample;
  const totalBytes = 44 + dataByteLength;

  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, Math.round(sampleRate), true);
  view.setUint32(28, Math.round(sampleRate) * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Uint8Array(buffer);
}

export function parseCsvText(csv: string): string[][] {
  const lines = csv.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const rows: string[][] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current);
    rows.push(cells);
  }
  return rows;
}

export function rowsToCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(','),
    )
    .join('\n');
}

export function extractPlainTextFromPdfBytes(pdfBytes: Uint8Array): string {
  const text = new TextDecoder('latin1').decode(pdfBytes);
  const chunks: string[] = [];
  for (const match of text.matchAll(/\(([^()\\]{1,200})\)\s*Tj/g)) {
    const val = match[1].trim();
    if (val) chunks.push(val);
  }
  for (const match of text.matchAll(/\[([^\]]{1,400})\]\s*TJ/g)) {
    const inner = Array.from(match[1].matchAll(/\(([^()\\]*)\)/g))
      .map((m) => m[1])
      .join('');
    if (inner.trim()) chunks.push(inner.trim());
  }
  return chunks.join(' ');
}

function loadImageElement(srcUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể giải mã hình ảnh này trên trình duyệt.'));
    img.src = srcUrl;
  });
}

async function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Không thể tạo tệp ảnh đầu ra.'));
        else resolve(blob);
      },
      mime,
      quality,
    );
  });
}

async function createPdfFromTextPages(text: string, title: string): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();
  const pageWidth = 1240;
  const pageHeight = 1754; // A4 @ ~150dpi
  const marginX = 96;
  const marginTop = 120;
  const lineHeight = 38;
  const maxContentWidth = pageWidth - marginX * 2;
  const maxLinesPerPage = Math.floor((pageHeight - marginTop - 100) / lineHeight);

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d')!;
  measureCtx.font = '24px "Be Vietnam Pro", system-ui, sans-serif';

  const wrappedLines: string[] = [];
  const rawLines = (text || '(Trống)').split(/\r?\n/);
  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      wrappedLines.push('');
      continue;
    }
    const words = rawLine.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureCtx.measureText(candidate).width <= maxContentWidth) {
        current = candidate;
      } else {
        if (current) wrappedLines.push(current);
        current = word;
      }
    }
    if (current) wrappedLines.push(current);
  }

  for (let start = 0; start < wrappedLines.length; start += maxLinesPerPage) {
    const slice = wrappedLines.slice(start, start + maxLinesPerPage);
    const canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidth, pageHeight);

    ctx.fillStyle = '#5D5952';
    ctx.font = '600 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(title, marginX, 64);

    ctx.fillStyle = '#E2DFD7';
    ctx.fillRect(marginX, 82, maxContentWidth, 2);

    ctx.fillStyle = '#1A1917';
    ctx.font = '24px "Be Vietnam Pro", system-ui, sans-serif';
    slice.forEach((line, idx) => {
      ctx.fillText(line, marginX, marginTop + idx * lineHeight);
    });

    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const page = pdfDoc.addPage([595.28, 841.89]);
    page.drawImage(embedded, {x: 0, y: 0, width: 595.28, height: 841.89});
  }

  const outBytes = await pdfDoc.save();
  return new Blob([outBytes.buffer as ArrayBuffer], {type: 'application/pdf'});
}

async function createPdfFromPngOrJpgCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();
  const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  const embedded = await pdfDoc.embedPng(pngBytes);
  const page = pdfDoc.addPage([canvas.width, canvas.height]);
  page.drawImage(embedded, {x: 0, y: 0, width: canvas.width, height: canvas.height});
  const outBytes = await pdfDoc.save();
  return new Blob([outBytes.buffer as ArrayBuffer], {type: 'application/pdf'});
}

export async function mergeImagesToPdf(files: ReadonlyArray<File>): Promise<ConvertedFileResult> {
  if (files.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 tệp ảnh.');
  }
  const pdfDoc = await PDFDocument.create();

  for (const file of files) {
    const ext = getFileExtension(file.name);
    let canvas: HTMLCanvasElement;
    if (ext === 'svg') {
      const svgText = await file.text();
      const dims = parseSvgDimensions(svgText);
      const normalizedSvg = prepareSvgMarkupForSize(svgText, dims.width, dims.height);
      const url = URL.createObjectURL(new Blob([normalizedSvg], {type: 'image/svg+xml;charset=utf-8'}));
      try {
        const img = await loadImageElement(url);
        canvas = document.createElement('canvas');
        canvas.width = dims.width;
        canvas.height = dims.height;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      } finally {
        URL.revokeObjectURL(url);
      }
    } else {
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImageElement(url);
        canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
    const embedded = await pdfDoc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
    const page = pdfDoc.addPage([canvas.width, canvas.height]);
    page.drawImage(embedded, {x: 0, y: 0, width: canvas.width, height: canvas.height});
  }

  const outBytes = await pdfDoc.save();
  const blob = new Blob([outBytes.buffer as ArrayBuffer], {type: 'application/pdf'});
  return {
    blob,
    fileName: files.length === 1 ? buildConvertedFileName(files[0].name, 'pdf') : `ghep-${files.length}-anh.pdf`,
    mimeType: 'application/pdf',
    summary: `Đã ghép ${files.length} ảnh thành PDF (${pdfDoc.getPageCount()} trang)`,
    warnings: [],
  };
}

function readCanvasAsDataUrl(canvas: HTMLCanvasElement, mime: string, quality: number): string {
  return canvas.toDataURL(mime, quality);
}

async function decodeAudioBlobToWav(file: File): Promise<Blob> {
  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Trình duyệt không hỗ trợ Web Audio API.');
  }
  const ctx = new AudioCtx();
  try {
    const arrayBuf = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
    const channels: Float32Array[] = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      channels.push(audioBuffer.getChannelData(i));
    }
    const wavBytes = encodeWavBuffer(channels, audioBuffer.sampleRate);
    return new Blob([wavBytes.buffer as ArrayBuffer], {type: 'audio/wav'});
  } finally {
    await ctx.close();
  }
}

async function transcodeVideoOnDevice(
  file: File,
  targetFormat: 'webm' | 'mp4' | 'png' | 'wav',
  onProgress?: (percent: number, stage: string) => void,
): Promise<ConvertedFileResult> {
  if (targetFormat === 'wav') {
    onProgress?.(35, 'Đang tách âm thanh từ video...');
    const wavBlob = await decodeAudioBlobToWav(file);
    onProgress?.(100, 'Hoàn tất');
    return {
      blob: wavBlob,
      fileName: buildConvertedFileName(file.name, 'wav'),
      mimeType: 'audio/wav',
      summary: 'Đã tách âm thanh WAV từ video trên thiết bị',
      warnings: [],
    };
  }

  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.src = url;
    video.muted = false;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Trình duyệt không giải mã được định dạng video này.'));
    });

    if (targetFormat === 'png') {
      onProgress?.(50, 'Đang chụp khung hình...');
      video.currentTime = Math.min(0.5, (video.duration || 0) * 0.1);
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
        setTimeout(resolve, 400);
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
      canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToBlob(canvas, 'image/png', 1);
      onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'png'),
        mimeType: 'image/png',
        summary: `Đã chụp khung hình ${canvas.width}×${canvas.height} px`,
        warnings: [],
      };
    }

    const mimeCandidates =
      targetFormat === 'mp4'
        ? ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
        : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    const supportedMime = mimeCandidates.find(
      (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m),
    );
    if (!supportedMime) {
      throw new Error('Trình duyệt hiện tại không hỗ trợ ghi video đầu ra.');
    }

    const actualExt = supportedMime.includes('mp4') ? 'mp4' : 'webm';
    const warnings: string[] = [];
    if (targetFormat === 'mp4' && actualExt !== 'mp4') {
      warnings.push('Trình duyệt chưa hỗ trợ xuất trực tiếp MP4 qua MediaRecorder nên đã lưu ở định dạng WebM.');
    }

    const streamFn = (video as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    });
    const stream = streamFn.captureStream?.() ?? streamFn.mozCaptureStream?.();
    if (!stream) {
      throw new Error('Trình duyệt không hỗ trợ captureStream để chuyển đổi video.');
    }

    const recorder = new MediaRecorder(stream, {mimeType: supportedMime});
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const duration = Math.max(0.1, video.duration || 1);
    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, {type: supportedMime}));
    });

    video.muted = true;
    recorder.start(250);
    onProgress?.(10, 'Đang chuyển đổi video trên thiết bị...');
    await video.play();

    await new Promise<void>((resolve) => {
      const tick = () => {
        const pct = Math.min(95, Math.round((video.currentTime / duration) * 90) + 5);
        onProgress?.(pct, 'Đang mã hóa video...');
        if (!video.ended && !video.paused) {
          requestAnimationFrame(tick);
        }
      };
      video.onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
        resolve();
      };
      requestAnimationFrame(tick);
    });

    const outBlob = await donePromise;
    onProgress?.(100, 'Hoàn tất');
    return {
      blob: outBlob,
      fileName: buildConvertedFileName(file.name, actualExt),
      mimeType: supportedMime,
      summary: `Đã chuyển đổi video sang ${actualExt.toUpperCase()}`,
      warnings,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function convertFileOnDevice(
  file: File,
  options: ConversionOptions,
): Promise<ConvertedFileResult> {
  const ext = getFileExtension(file.name);
  const category = detectFileCategory(file.name, file.type);
  const warnings: string[] = [];
  options.onProgress?.(15, 'Đang đọc tệp trên thiết bị...');

  // 1. Android APK Bundles (XAPK / APKM / MAPK / APKS -> APK or ZIP)
  if (category === 'apk-bundle') {
    const buffer = await file.arrayBuffer();
    if (options.targetFormat === 'zip') {
      const outBlob = new Blob([buffer], {type: 'application/zip'});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob: outBlob,
        fileName: buildConvertedFileName(file.name, 'zip'),
        mimeType: 'application/zip',
        summary: `Đã chuyển gói ${ext.toUpperCase()} sang .zip để giải nén trực tiếp`,
        warnings,
      };
    }

    options.onProgress?.(55, 'Đang giải nén và trích xuất .apk...');
    const {apkBytes, apkEntryName, bundleInfo} = await extractApkFromBundleBuffer(
      buffer,
      file.name,
      options.preferredApkEntry,
    );

    if (bundleInfo.apkEntries.length > 1) {
      warnings.push(
        `Gói gốc chứa ${bundleInfo.apkEntries.length} tệp split APK. Đã trích xuất tệp chính "${apkEntryName}". Nếu app yêu cầu split khác, hãy tải thêm trong danh sách thành phần bên dưới.`,
      );
    }
    if (bundleInfo.obbEntries.length > 0) {
      warnings.push(
        `Gói có ${bundleInfo.obbEntries.length} tệp dữ liệu .obb kèm theo (cần chép vào Android/obb nếu game yêu cầu).`,
      );
    }

    const apkName = buildConvertedFileName(file.name, 'apk');
    const outBlob = new Blob([apkBytes.buffer as ArrayBuffer], {
      type: FORMAT_META.apk.mime,
    });
    options.onProgress?.(100, 'Hoàn tất');
    return {
      blob: outBlob,
      fileName: apkName,
      mimeType: FORMAT_META.apk.mime,
      summary: `Đã trích xuất "${apkEntryName}" → ${apkName}`,
      warnings,
      bundleInfo,
    };
  }

  // 2. SVG -> PNG / JPG / WebP / PDF with custom W x H
  if (category === 'svg') {
    const svgText = await file.text();
    const intrinsic = parseSvgDimensions(svgText);
    const {width, height} = resolveTargetDimensions(
      intrinsic,
      options.width,
      options.height,
      true,
    );
    options.onProgress?.(45, `Đang render SVG (${width}×${height} px)...`);

    const preparedSvg = prepareSvgMarkupForSize(svgText, width, height);
    const svgUrl = URL.createObjectURL(
      new Blob([preparedSvg], {type: 'image/svg+xml;charset=utf-8'}),
    );

    try {
      const img = await loadImageElement(svgUrl);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      const bg = options.background;
      if (options.targetFormat === 'jpg' || options.targetFormat === 'pdf') {
        ctx.fillStyle = bg && bg !== 'transparent' ? bg : '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      } else if (bg && bg !== 'transparent') {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      if (options.targetFormat === 'pdf') {
        const pdfBlob = await createPdfFromPngOrJpgCanvas(canvas);
        options.onProgress?.(100, 'Hoàn tất');
        return {
          blob: pdfBlob,
          fileName: buildConvertedFileName(file.name, 'pdf'),
          mimeType: FORMAT_META.pdf.mime,
          summary: `Đã chuyển SVG sang PDF (${width}×${height} px)`,
          warnings,
        };
      }

      const targetMime =
        options.targetFormat === 'jpg'
          ? 'image/jpeg'
          : options.targetFormat === 'webp'
            ? 'image/webp'
            : 'image/png';
      const outBlob = await canvasToBlob(canvas, targetMime, options.quality ?? 0.92);
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob: outBlob,
        fileName: buildConvertedFileName(file.name, options.targetFormat),
        mimeType: targetMime,
        summary: `Đã xuất ${options.targetFormat.toUpperCase()} kích thước ${width}×${height} px`,
        warnings,
      };
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  // 3. Raster Images -> PNG / JPG / WebP / PDF / SVG
  if (category === 'image') {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(imgUrl);
      const naturalW = img.naturalWidth || 512;
      const naturalH = img.naturalHeight || 512;
      const {width, height} = resolveTargetDimensions(
        {width: naturalW, height: naturalH, aspectRatio: naturalW / naturalH},
        options.width,
        options.height,
        true,
      );

      options.onProgress?.(55, `Đang xử lý ảnh (${width}×${height} px)...`);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      if (options.targetFormat === 'jpg' || options.targetFormat === 'pdf') {
        ctx.fillStyle =
          options.background && options.background !== 'transparent'
            ? options.background
            : '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      } else if (options.background && options.background !== 'transparent') {
        ctx.fillStyle = options.background;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      if (options.targetFormat === 'pdf') {
        const pdfBlob = await createPdfFromPngOrJpgCanvas(canvas);
        options.onProgress?.(100, 'Hoàn tất');
        return {
          blob: pdfBlob,
          fileName: buildConvertedFileName(file.name, 'pdf'),
          mimeType: FORMAT_META.pdf.mime,
          summary: `Đã chuyển ảnh sang PDF (${width}×${height} px)`,
          warnings,
        };
      }

      if (options.targetFormat === 'svg') {
        const pngDataUrl = readCanvasAsDataUrl(canvas, 'image/png', 1);
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n  <image href="${pngDataUrl}" width="${width}" height="${height}" />\n</svg>`;
        const blob = new Blob([svgContent], {type: 'image/svg+xml;charset=utf-8'});
        options.onProgress?.(100, 'Hoàn tất');
        return {
          blob,
          fileName: buildConvertedFileName(file.name, 'svg'),
          mimeType: 'image/svg+xml',
          summary: `Đã đóng gói ảnh vào SVG (${width}×${height} px)`,
          warnings,
        };
      }

      const targetMime =
        options.targetFormat === 'jpg'
          ? 'image/jpeg'
          : options.targetFormat === 'webp'
            ? 'image/webp'
            : 'image/png';
      const outBlob = await canvasToBlob(canvas, targetMime, options.quality ?? 0.92);
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob: outBlob,
        fileName: buildConvertedFileName(file.name, options.targetFormat),
        mimeType: targetMime,
        summary: `Đã chuyển sang ${options.targetFormat.toUpperCase()} (${width}×${height} px)`,
        warnings,
      };
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  // 4. Documents (DOCX / XLSX / PPTX / PDF / TXT / MD / CSV / JSON / HTML)
  if (category === 'document') {
    options.onProgress?.(40, 'Đang phân tích nội dung tài liệu...');
    let plainText = '';
    let tableRows: string[][] | null = null;
    let slidesText: string[] | null = null;

    if (ext === 'docx') {
      plainText = await extractTextFromDocxBuffer(await file.arrayBuffer());
    } else if (ext === 'xlsx') {
      const sheets = await extractRowsFromXlsxBuffer(await file.arrayBuffer());
      tableRows = sheets[0]?.rows ?? [];
      plainText = sheets
        .map((s) => `=== ${s.sheetName} ===\n${rowsToCsvText(s.rows)}`)
        .join('\n\n');
    } else if (ext === 'pptx') {
      const slides = await extractSlidesFromPptxBuffer(await file.arrayBuffer());
      slidesText = slides.map((s) => s.lines.join('\n'));
      plainText = slides
        .map((s) => `[Slide ${s.slideNumber}]\n${s.lines.join('\n') || '(Trống)'}`)
        .join('\n\n');
    } else if (ext === 'pdf') {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      if (options.targetFormat === 'pdf') {
        const pdfDoc = await PDFDocument.load(rawBytes, {ignoreEncryption: true});
        const cleanDoc = await PDFDocument.create();
        const copied = await cleanDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
        copied.forEach((p) => cleanDoc.addPage(p));
        const saved = await cleanDoc.save();
        options.onProgress?.(100, 'Hoàn tất');
        return {
          blob: new Blob([saved.buffer as ArrayBuffer], {type: 'application/pdf'}),
          fileName: buildConvertedFileName(file.name, 'pdf'),
          mimeType: 'application/pdf',
          summary: `Đã đóng gói lại PDF (${cleanDoc.getPageCount()} trang)`,
          warnings,
        };
      }
      plainText = extractPlainTextFromPdfBytes(rawBytes);
      if (!plainText.trim()) {
        plainText = '(Tệp PDF này sử dụng trang ảnh scan hoặc stream nén phông chữ phức tạp nên không trích xuất trực tiếp được văn bản thuần.)';
        warnings.push('PDF dạng ảnh scan không thể tách chữ trực tiếp ở chế độ ngoại tuyến.');
      }
    } else {
      const rawText = await file.text();
      if (ext === 'csv') {
        tableRows = parseCsvText(rawText);
        plainText = rawText;
      } else if (ext === 'json') {
        plainText = rawText;
        try {
          const parsed = JSON.parse(rawText);
          if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null) {
            const keys = Array.from(
              new Set(parsed.flatMap((row) => Object.keys(row as Record<string, unknown>))),
            );
            tableRows = [
              keys,
              ...parsed.map((row) =>
                keys.map((k) => {
                  const v = (row as Record<string, unknown>)[k];
                  return v === null || v === undefined ? '' : String(v);
                }),
              ),
            ];
          }
        } catch {
          // Keep as plain text
        }
      } else if (ext === 'html' || ext === 'htm') {
        const doc = new DOMParser().parseFromString(rawText, 'text/html');
        plainText = doc.body?.textContent?.replace(/\n{3,}/g, '\n\n').trim() || rawText;
      } else {
        plainText = rawText;
      }
    }

    if (!tableRows) {
      tableRows = plainText
        .split(/\r?\n/)
        .filter((l) => l.length > 0)
        .map((line) => line.split(/[,;\t]/));
    }

    options.onProgress?.(75, `Đang xuất ${options.targetFormat.toUpperCase()}...`);

    if (options.targetFormat === 'txt') {
      const blob = new Blob([plainText], {type: FORMAT_META.txt.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'txt'),
        mimeType: FORMAT_META.txt.mime,
        summary: `Đã chuyển sang văn bản thuần (${plainText.length.toLocaleString('vi-VN')} ký tự)`,
        warnings,
      };
    }

    if (options.targetFormat === 'csv') {
      const csv = rowsToCsvText(tableRows);
      const blob = new Blob(['\uFEFF' + csv], {type: FORMAT_META.csv.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'csv'),
        mimeType: FORMAT_META.csv.mime,
        summary: `Đã xuất bảng CSV (${tableRows.length} dòng)`,
        warnings,
      };
    }

    if (options.targetFormat === 'json') {
      let jsonOut = '';
      if (tableRows.length >= 2) {
        const headers = tableRows[0].map((h, i) => h || `col_${i + 1}`);
        const objs = tableRows.slice(1).map((row) => {
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            obj[h] = row[i] ?? '';
          });
          return obj;
        });
        jsonOut = JSON.stringify(objs, null, 2);
      } else {
        jsonOut = JSON.stringify({fileName: file.name, lines: plainText.split(/\r?\n/)}, null, 2);
      }
      const blob = new Blob([jsonOut], {type: FORMAT_META.json.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'json'),
        mimeType: FORMAT_META.json.mime,
        summary: 'Đã chuyển dữ liệu sang JSON',
        warnings,
      };
    }

    if (options.targetFormat === 'html') {
      const escaped = escapeXml(plainText).replace(/\n/g, '<br/>\n');
      const html = `<!doctype html>\n<html lang="vi">\n<head><meta charset="utf-8"/><title>${escapeXml(file.name)}</title><style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.65;color:#1a1917}</style></head>\n<body>\n<h1>${escapeXml(file.name)}</h1>\n<p>${escaped}</p>\n</body>\n</html>`;
      const blob = new Blob([html], {type: FORMAT_META.html.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'html'),
        mimeType: FORMAT_META.html.mime,
        summary: 'Đã xuất trang HTML sạch',
        warnings,
      };
    }

    if (options.targetFormat === 'docx') {
      const docxBytes = await createSimpleDocxBuffer(plainText);
      const blob = new Blob([docxBytes.buffer as ArrayBuffer], {type: FORMAT_META.docx.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'docx'),
        mimeType: FORMAT_META.docx.mime,
        summary: 'Đã đóng gói tài liệu Word (.docx)',
        warnings,
      };
    }

    if (options.targetFormat === 'xlsx') {
      const xlsxBytes = await createSimpleXlsxBuffer(tableRows);
      const blob = new Blob([xlsxBytes.buffer as ArrayBuffer], {type: FORMAT_META.xlsx.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'xlsx'),
        mimeType: FORMAT_META.xlsx.mime,
        summary: `Đã tạo bảng tính Excel (${tableRows.length} dòng)`,
        warnings,
      };
    }

    if (options.targetFormat === 'pptx') {
      const sections = slidesText && slidesText.length > 0
        ? slidesText
        : plainText
            .split(/\n{2,}/)
            .map((s) => s.trim())
            .filter(Boolean);
      const pptxBytes = await createSimplePptxBuffer(sections);
      const blob = new Blob([pptxBytes.buffer as ArrayBuffer], {type: FORMAT_META.pptx.mime});
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob,
        fileName: buildConvertedFileName(file.name, 'pptx'),
        mimeType: FORMAT_META.pptx.mime,
        summary: `Đã tạo bản trình chiếu PowerPoint (${Math.max(1, sections.length)} slide)`,
        warnings,
      };
    }

    if (options.targetFormat === 'pdf') {
      const pdfBlob = await createPdfFromTextPages(plainText, file.name);
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob: pdfBlob,
        fileName: buildConvertedFileName(file.name, 'pdf'),
        mimeType: FORMAT_META.pdf.mime,
        summary: 'Đã tạo tệp PDF hỗ trợ đầy đủ tiếng Việt',
        warnings,
      };
    }
  }

  // 5. Audio -> WAV / WebM
  if (category === 'audio') {
    if (options.targetFormat === 'wav') {
      options.onProgress?.(45, 'Đang giải mã âm thanh sang PCM WAV...');
      const wavBlob = await decodeAudioBlobToWav(file);
      options.onProgress?.(100, 'Hoàn tất');
      return {
        blob: wavBlob,
        fileName: buildConvertedFileName(file.name, 'wav'),
        mimeType: 'audio/wav',
        summary: 'Đã chuyển đổi sang âm thanh WAV 16-bit PCM',
        warnings,
      };
    }
    if (options.targetFormat === 'webm') {
      const audioUrl = URL.createObjectURL(file);
      try {
        const audio = new Audio(audioUrl);
        await new Promise<void>((resolve, reject) => {
          audio.onloadedmetadata = () => resolve();
          audio.onerror = () => reject(new Error('Không thể phát tệp âm thanh này.'));
        });
        const cap = audio as HTMLAudioElement & {captureStream?: () => MediaStream};
        const stream = cap.captureStream?.();
        if (!stream || typeof MediaRecorder === 'undefined') {
          throw new Error('Trình duyệt không hỗ trợ ghi lại luồng âm thanh WebM.');
        }
        const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm';
        const recorder = new MediaRecorder(stream, {mimeType: mime});
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        const done = new Promise<Blob>((resolve) => {
          recorder.onstop = () => resolve(new Blob(chunks, {type: mime}));
        });
        recorder.start(250);
        await audio.play();
        await new Promise<void>((resolve) => {
          audio.onended = () => {
            if (recorder.state !== 'inactive') recorder.stop();
            resolve();
          };
        });
        const outBlob = await done;
        options.onProgress?.(100, 'Hoàn tất');
        return {
          blob: outBlob,
          fileName: buildConvertedFileName(file.name, 'webm'),
          mimeType: mime,
          summary: 'Đã xuất âm thanh WebM Opus',
          warnings,
        };
      } finally {
        URL.revokeObjectURL(audioUrl);
      }
    }
  }

  // 6. Video -> WebM / MP4 / WAV / PNG
  if (category === 'video') {
    if (
      options.targetFormat === 'webm' ||
      options.targetFormat === 'mp4' ||
      options.targetFormat === 'wav' ||
      options.targetFormat === 'png'
    ) {
      return transcodeVideoOnDevice(file, options.targetFormat, options.onProgress);
    }
  }

  // Fallback ZIP packaging
  const zip = new JSZip();
  zip.file(file.name, await file.arrayBuffer());
  const zipBytes = await zip.generateAsync({type: 'uint8array'});
  options.onProgress?.(100, 'Hoàn tất');
  return {
    blob: new Blob([zipBytes.buffer as ArrayBuffer], {type: 'application/zip'}),
    fileName: buildConvertedFileName(file.name, 'zip'),
    mimeType: 'application/zip',
    summary: 'Đã nén tệp vào gói ZIP trên thiết bị',
    warnings,
  };
}
