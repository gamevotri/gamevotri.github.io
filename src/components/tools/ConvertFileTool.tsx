import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Layers,
  Lock,
  Smartphone,
  Sparkles,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {
  buildConvertedFileName,
  CATEGORY_LABELS,
  convertFileOnDevice,
  detectFileCategory,
  FORMAT_META,
  getFileExtension,
  getSupportedTargetFormats,
  inspectAndroidBundleBuffer,
  mergeImagesToPdf,
  parseSvgDimensions,
  resolveTargetDimensions,
  type AndroidBundleInfo,
  type ConvertedFileResult,
  type FileCategory,
  type SvgDimensions,
  type TargetFormat,
} from '../../utils/fileConverter';
import {formatBytes, saveTempToolFile} from '../../utils/toolsRetention';
import JSZip from 'jszip';

interface ConvertFileToolProps {
  onVaultUpdated: () => void;
}

const SVG_SIZE_PRESETS = [64, 128, 256, 512, 1024, 2048] as const;

function CategoryIcon({category}: {category: FileCategory}) {
  switch (category) {
    case 'apk-bundle':
      return <Smartphone className="w-5 h-5 text-accent" />;
    case 'svg':
    case 'image':
      return <FileImage className="w-5 h-5 text-accent" />;
    case 'audio':
      return <FileAudio className="w-5 h-5 text-accent" />;
    case 'video':
      return <FileVideo className="w-5 h-5 text-accent" />;
    case 'document':
      return <FileText className="w-5 h-5 text-accent" />;
    default:
      return <FileArchive className="w-5 h-5 text-accent" />;
  }
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function ConvertFileTool({onVaultUpdated}: ConvertFileToolProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('png');
  const [dragActive, setDragActive] = useState(false);

  // SVG / Image dimension options
  const [svgIntrinsic, setSvgIntrinsic] = useState<SvgDimensions | null>(null);
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string | null>(null);
  const [customWidth, setCustomWidth] = useState<string>('512');
  const [customHeight, setCustomHeight] = useState<string>('512');
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [imageBackground, setImageBackground] = useState<'transparent' | '#FFFFFF' | '#000000'>('transparent');
  const [imageQuality, setImageQuality] = useState<number>(92);

  // Android bundle inspection state
  const [bundleInfo, setBundleInfo] = useState<AndroidBundleInfo | null>(null);
  const [selectedApkEntry, setSelectedApkEntry] = useState<string>('');

  // Conversion execution state
  const [isConverting, setIsConverting] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressStage, setProgressStage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [results, setResults] = useState<ConvertedFileResult[]>([]);

  const primaryFile = selectedFiles[0] ?? null;
  const primaryCategory: FileCategory = primaryFile
    ? detectFileCategory(primaryFile.name, primaryFile.type)
    : 'unknown';

  const supportedTargets = useMemo(() => {
    if (!primaryFile) return [];
    return getSupportedTargetFormats(primaryFile.name, primaryFile.type);
  }, [primaryFile]);

  const allImagesOrSvg =
    selectedFiles.length > 1 &&
    selectedFiles.every((f) => {
      const cat = detectFileCategory(f.name, f.type);
      return cat === 'image' || cat === 'svg';
    });

  useEffect(() => {
    return () => {
      if (svgPreviewUrl) URL.revokeObjectURL(svgPreviewUrl);
    };
  }, [svgPreviewUrl]);

  const inspectLoadedFiles = async (files: File[]) => {
    setErrorMessage(null);
    setResults([]);
    setSelectedFiles(files);
    setBundleInfo(null);
    setSelectedApkEntry('');
    setSvgIntrinsic(null);

    if (svgPreviewUrl) {
      URL.revokeObjectURL(svgPreviewUrl);
      setSvgPreviewUrl(null);
    }

    const first = files[0];
    if (!first) return;

    const formats = getSupportedTargetFormats(first.name, first.type);
    setTargetFormat(formats[0] ?? 'zip');

    const cat = detectFileCategory(first.name, first.type);
    if (cat === 'svg') {
      try {
        const txt = await first.text();
        const dims = parseSvgDimensions(txt);
        setSvgIntrinsic(dims);
        setCustomWidth(String(dims.width));
        setCustomHeight(String(dims.height));
        setSvgPreviewUrl(URL.createObjectURL(first));
      } catch {
        setSvgIntrinsic({width: 512, height: 512, aspectRatio: 1});
      }
    } else if (cat === 'image') {
      const url = URL.createObjectURL(first);
      setSvgPreviewUrl(url);
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 512;
        setSvgIntrinsic({width: w, height: h, aspectRatio: w / h});
        setCustomWidth(String(w));
        setCustomHeight(String(h));
      };
      img.src = url;
    } else if (cat === 'apk-bundle' && getFileExtension(first.name) !== 'apk') {
      try {
        const info = await inspectAndroidBundleBuffer(await first.arrayBuffer(), first.name);
        setBundleInfo(info);
        setSelectedApkEntry(info.recommendedBaseApk ?? info.apkEntries[0]?.name ?? '');
      } catch {
        setErrorMessage('Không đọc được cấu trúc nén của tệp gói Android này.');
      }
    }
  };

  const handleWidthChange = (raw: string) => {
    setCustomWidth(raw);
    const num = parseInt(raw, 10);
    if (lockAspect && svgIntrinsic && Number.isFinite(num) && num > 0) {
      const nextH = Math.max(16, Math.min(8192, Math.round(num / svgIntrinsic.aspectRatio)));
      setCustomHeight(String(nextH));
    }
  };

  const handleHeightChange = (raw: string) => {
    setCustomHeight(raw);
    const num = parseInt(raw, 10);
    if (lockAspect && svgIntrinsic && Number.isFinite(num) && num > 0) {
      const nextW = Math.max(16, Math.min(8192, Math.round(num * svgIntrinsic.aspectRatio)));
      setCustomWidth(String(nextW));
    }
  };

  const applyPresetSize = (size: number) => {
    if (!svgIntrinsic) {
      setCustomWidth(String(size));
      setCustomHeight(String(size));
      return;
    }
    if (lockAspect) {
      const resolved = resolveTargetDimensions(svgIntrinsic, size, undefined, true);
      setCustomWidth(String(resolved.width));
      setCustomHeight(String(resolved.height));
    } else {
      setCustomWidth(String(size));
      setCustomHeight(String(size));
    }
  };

  const handleConvert = async () => {
    if (selectedFiles.length === 0 || isConverting) return;
    setIsConverting(true);
    setErrorMessage(null);
    setProgressPercent(5);
    setProgressStage('Đang chuẩn bị...');

    try {
      const parsedW = parseInt(customWidth, 10);
      const parsedH = parseInt(customHeight, 10);
      const nextResults: ConvertedFileResult[] = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const res = await convertFileOnDevice(file, {
          targetFormat,
          width: Number.isFinite(parsedW) && parsedW > 0 ? parsedW : undefined,
          height: Number.isFinite(parsedH) && parsedH > 0 ? parsedH : undefined,
          background: imageBackground,
          quality: imageQuality / 100,
          preferredApkEntry: selectedApkEntry || undefined,
          onProgress: (pct, stage) => {
            const overall = Math.round(((i + pct / 100) / selectedFiles.length) * 100);
            setProgressPercent(overall);
            setProgressStage(
              selectedFiles.length > 1
                ? `[${i + 1}/${selectedFiles.length}] ${stage}`
                : stage,
            );
          },
        });
        nextResults.push(res);

        await saveTempToolFile({
          fileName: res.fileName,
          mimeType: res.mimeType,
          blob: res.blob,
          tool: 'convert',
          summary: res.summary,
        });
      }

      setResults(nextResults);
      onVaultUpdated();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể chuyển đổi tệp này trên trình duyệt.',
      );
    } finally {
      setIsConverting(false);
    }
  };

  const handleMergeImagesPdf = async () => {
    if (selectedFiles.length < 2 || isConverting) return;
    setIsConverting(true);
    setErrorMessage(null);
    setProgressPercent(30);
    setProgressStage('Đang gộp nhiều ảnh thành tệp PDF...');
    try {
      const merged = await mergeImagesToPdf(selectedFiles);
      await saveTempToolFile({
        fileName: merged.fileName,
        mimeType: merged.mimeType,
        blob: merged.blob,
        tool: 'convert',
        summary: merged.summary,
      });
      setResults([merged]);
      onVaultUpdated();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gộp ảnh PDF thất bại.');
    } finally {
      setIsConverting(false);
      setProgressPercent(100);
    }
  };

  const handleExtractSpecificApkEntry = async (entryName: string) => {
    if (!primaryFile) return;
    try {
      const zip = await JSZip.loadAsync(await primaryFile.arrayBuffer());
      const entry = zip.file(entryName);
      if (!entry) return;
      const bytes = await entry.async('uint8array');
      const shortName = entryName.split('/').pop() || buildConvertedFileName(primaryFile.name, 'apk');
      const blob = new Blob([bytes.buffer as ArrayBuffer], {type: FORMAT_META.apk.mime});
      await saveTempToolFile({
        fileName: shortName,
        mimeType: FORMAT_META.apk.mime,
        blob,
        tool: 'convert',
        summary: `Trích xuất thành phần từ ${primaryFile.name}`,
      });
      onVaultUpdated();
      triggerBlobDownload(blob, shortName);
    } catch {
      setErrorMessage(`Không trích xuất được tệp ${entryName}.`);
    }
  };

  const loadSampleSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <rect width="256" height="256" rx="48" fill="#E04626"/>
  <circle cx="128" cy="116" r="56" fill="#FFFFFF"/>
  <circle cx="110" cy="108" r="9" fill="#1A1917"/>
  <circle cx="146" cy="108" r="9" fill="#1A1917"/>
  <path d="M104 134 Q128 152 152 134" stroke="#1A1917" stroke-width="8" fill="none" stroke-linecap="round"/>
  <text x="128" y="218" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="26" fill="#FFFFFF">VO TRI</text>
</svg>`;
    const file = new File([svg], 'vo-tri-logo.svg', {type: 'image/svg+xml'});
    void inspectLoadedFiles([file]);
  };

  return (
    <div className="space-y-6">
      {/* Priority Format Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-hairline bg-surface p-3.5 flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">XAPK / MAPK / APKS → APK</p>
            <p className="text-xs text-ink-muted mt-0.5">
              Tự đọc manifest, tách tệp APK cài đặt & liệt kê split APK bên trong.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-surface p-3.5 flex items-start gap-3">
          <FileImage className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">SVG → PNG tùy chỉnh cỡ</p>
            <p className="text-xs text-ink-muted mt-0.5">
              Chọn nhanh 64px–2048px hoặc nhập rộng × cao bất kỳ, hỗ trợ nền trong suốt.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-hairline bg-surface p-3.5 flex items-start gap-3">
          <FileSpreadsheet className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">Ảnh · Office · PDF · Nhạc · Video</p>
            <p className="text-xs text-ink-muted mt-0.5">
              Hỗ trợ Word (.docx), Excel (.xlsx), PowerPoint (.pptx), PDF, WAV, WebM/MP4.
            </p>
          </div>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = Array.from(e.dataTransfer.files);
          if (dropped.length > 0) void inspectLoadedFiles(dropped);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
          dragActive
            ? 'border-accent bg-accent/5'
            : 'border-hairline bg-surface hover:border-ink-muted/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          aria-label="Chọn tệp để chuyển đổi định dạng"
          onChange={(e) => {
            const list = e.target.files ? Array.from(e.target.files) : [];
            if (list.length > 0) void inspectLoadedFiles(list);
          }}
          className="sr-only"
        />

        <div className="max-w-lg mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-paper border border-hairline mx-auto flex items-center justify-center">
            <Upload className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
              Kéo thả hoặc chọn tệp từ thiết bị
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Hỗ trợ <strong className="text-ink">.xapk, .mapk, .apkm, .apks, .svg</strong>, ảnh (PNG/JPG/WebP), tài liệu (DOCX/XLSX/PPTX/PDF/CSV/JSON), nhạc (MP3/WAV) và video (MP4/WebM).
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Chọn tệp để đổi định dạng</span>
            </button>
            <button
              type="button"
              onClick={loadSampleSvg}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-ink text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Thử mẫu SVG</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active File Configuration Workspace */}
      {primaryFile && (
        <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-6 space-y-5">
          {/* Selected file(s) summary header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl border border-hairline bg-paper flex items-center justify-center shrink-0">
                <CategoryIcon category={primaryCategory} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-ink truncate">
                  {selectedFiles.length === 1
                    ? primaryFile.name
                    : `${selectedFiles.length} tệp đã chọn (đầu tiên: ${primaryFile.name})`}
                </p>
                <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                  {CATEGORY_LABELS[primaryCategory]} ·{' '}
                  {formatBytes(selectedFiles.reduce((s, f) => s + f.size, 0))}
                  {svgIntrinsic && ` · Gốc ${svgIntrinsic.width}×${svgIntrinsic.height} px`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedFiles([]);
                setResults([]);
                setBundleInfo(null);
                setErrorMessage(null);
              }}
              aria-label="Bỏ chọn tệp"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Chọn tệp khác</span>
            </button>
          </div>

          {/* Target Format Grid */}
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-2">
              Định dạng đầu ra
            </label>
            <div className="flex flex-wrap gap-2">
              {supportedTargets.map((fmt) => {
                const active = targetFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setTargetFormat(fmt)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-hairline bg-paper text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {FORMAT_META[fmt].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SVG / Image Sizing Controls */}
          {(primaryCategory === 'svg' || primaryCategory === 'image') &&
            (targetFormat === 'png' || targetFormat === 'jpg' || targetFormat === 'webp' || targetFormat === 'pdf') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-hairline">
                {svgPreviewUrl && (
                  <div className="lg:col-span-4">
                    <p className="text-xs font-semibold text-ink-muted mb-2">Xem trước tệp gốc</p>
                    <div
                      className="rounded-xl border border-hairline p-4 flex items-center justify-center min-h-[180px]"
                      style={{
                        backgroundImage:
                          imageBackground === 'transparent'
                            ? 'linear-gradient(45deg, #e5e5e5 25%, transparent 25%), linear-gradient(-45deg, #e5e5e5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e5e5 75%), linear-gradient(-45deg, transparent 75%, #e5e5e5 75%)'
                            : undefined,
                        backgroundSize: imageBackground === 'transparent' ? '16px 16px' : undefined,
                        backgroundPosition: imageBackground === 'transparent' ? '0 0, 0 8px, 8px -8px, -8px 0' : undefined,
                        backgroundColor: imageBackground === 'transparent' ? '#ffffff' : imageBackground,
                      }}
                    >
                      <img
                        src={svgPreviewUrl}
                        alt={primaryFile.name}
                        className="max-h-40 max-w-full object-contain"
                      />
                    </div>
                  </div>
                )}

                <div className={`${svgPreviewUrl ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-ink-muted">
                        Kích thước tệp {targetFormat.toUpperCase()} đầu ra (px)
                      </span>
                      <button
                        type="button"
                        onClick={() => setLockAspect((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                      >
                        {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        <span>{lockAspect ? 'Đang khóa tỉ lệ' : 'Tự do chiều rộng/cao'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {SVG_SIZE_PRESETS.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => applyPresetSize(size)}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                            customWidth === String(size)
                              ? 'border-accent bg-accent/10 text-accent font-bold'
                              : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                          }`}
                        >
                          {size}px
                        </button>
                      ))}
                      {svgIntrinsic && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomWidth(String(svgIntrinsic.width));
                            setCustomHeight(String(svgIntrinsic.height));
                          }}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-hairline bg-paper text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                        >
                          Gốc ({svgIntrinsic.width}×{svgIntrinsic.height})
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-ink-muted mb-1">Chiều rộng (px)</label>
                        <input
                          type="number"
                          min={16}
                          max={8192}
                          value={customWidth}
                          onChange={(e) => handleWidthChange(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-hairline bg-paper font-mono text-sm tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/35"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-ink-muted mb-1">Chiều cao (px)</label>
                        <input
                          type="number"
                          min={16}
                          max={8192}
                          value={customHeight}
                          onChange={(e) => handleHeightChange(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-hairline bg-paper font-mono text-sm tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/35"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {(targetFormat === 'png' || targetFormat === 'webp') && (
                      <div>
                        <span className="block text-[11px] text-ink-muted mb-1">Nền đầu ra</span>
                        <div className="flex items-center gap-1.5">
                          {[
                            {id: 'transparent' as const, label: 'Trong suốt'},
                            {id: '#FFFFFF' as const, label: 'Trắng'},
                            {id: '#000000' as const, label: 'Đen'},
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setImageBackground(opt.id)}
                              className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                                imageBackground === opt.id
                                  ? 'border-accent bg-accent/10 text-accent font-semibold'
                                  : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {(targetFormat === 'jpg' || targetFormat === 'webp') && (
                      <div className="flex-1 min-w-[180px]">
                        <div className="flex items-center justify-between text-[11px] text-ink-muted mb-1">
                          <span>Chất lượng nén</span>
                          <span className="font-mono tabular-nums text-ink font-semibold">{imageQuality}%</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={100}
                          value={imageQuality}
                          onChange={(e) => setImageQuality(Number(e.target.value))}
                          className="w-full accent-[var(--color-accent)] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

          {/* Android Bundle Inspector */}
          {bundleInfo && (
            <div className="rounded-xl border border-hairline bg-paper p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">
                    {bundleInfo.appName || bundleInfo.packageName || 'Gói ứng dụng Android'}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Định dạng {bundleInfo.archiveFormat}
                    {bundleInfo.packageName ? ` · ${bundleInfo.packageName}` : ''}
                    {bundleInfo.versionName ? ` · v${bundleInfo.versionName}` : ''}
                  </p>
                </div>
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  {bundleInfo.apkEntries.length} APK · {bundleInfo.obbEntries.length} OBB
                </span>
              </div>

              {bundleInfo.apkEntries.length > 0 && targetFormat === 'apk' && (
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Chọn tệp APK chính để trích xuất
                  </label>
                  <div className="space-y-1.5">
                    {bundleInfo.apkEntries.map((entry) => (
                      <div
                        key={entry.name}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-hairline bg-surface"
                      >
                        <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="radio"
                            name="apkEntry"
                            checked={selectedApkEntry === entry.name}
                            onChange={() => setSelectedApkEntry(entry.name)}
                            className="accent-[var(--color-accent)]"
                          />
                          <span className="text-xs font-mono text-ink truncate">{entry.name}</span>
                          {entry.isBase && (
                            <span className="text-[11px] font-semibold text-accent shrink-0">· Khuyên dùng</span>
                          )}
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono text-ink-muted tabular-nums">
                            {formatBytes(entry.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleExtractSpecificApkEntry(entry.name)}
                            className="text-xs font-semibold text-accent hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Tải lẻ
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isConverting}
              onClick={() => void handleConvert()}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isConverting
                  ? 'Đang xử lý trên thiết bị...'
                  : `Chuyển đổi sang ${targetFormat.toUpperCase()}`}
              </span>
            </button>

            {allImagesOrSvg && (
              <button
                type="button"
                disabled={isConverting}
                onClick={() => void handleMergeImagesPdf()}
                className="min-h-[48px] px-5 py-2.5 rounded-xl border border-hairline bg-paper hover:bg-surface-muted disabled:opacity-60 text-ink text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
              >
                <Layers className="w-4 h-4 text-accent" />
                <span>Gộp {selectedFiles.length} ảnh → 1 PDF</span>
              </button>
            )}
          </div>

          {/* Progress Bar */}
          {isConverting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{progressStage}</span>
                <span className="font-mono tabular-nums text-ink font-semibold">{progressPercent}%</span>
              </div>
              <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{width: `${progressPercent}%`}}
                />
              </div>
            </div>
          )}

          {/* Error Notice */}
          {errorMessage && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-2.5 text-sm text-ink">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* Results List */}
      {results.length > 0 && (
        <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            <span>Đã xử lý xong ({results.length} tệp) — đã lưu tạm 24 giờ trên thiết bị</span>
          </div>

          <div className="divide-y divide-hairline rounded-xl border border-hairline bg-paper overflow-hidden">
            {results.map((res, idx) => (
              <div key={`${res.fileName}-${idx}`} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-sm font-semibold text-ink truncate">{res.fileName}</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {res.summary} · {formatBytes(res.blob.size)}
                  </p>
                  {res.warnings.map((w, wIdx) => (
                    <p key={wIdx} className="text-xs text-[#D97706] dark:text-amber-300">
                      Lưu ý: {w}
                    </p>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(res.blob, res.fileName)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-ink hover:opacity-90 text-paper text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải xuống</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
