import {
  Brush,
  Download,
  Eraser,
  Eye,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {
  applyAlphaMaskToRgba,
  applyMaskBrush,
  computeAutoBackgroundMask,
  floodRemoveSeedRegion,
} from '../../utils/backgroundRemoval';
import {buildConvertedFileName} from '../../utils/fileConverter';
import {saveTempToolFile} from '../../utils/toolsRetention';
import {triggerBlobDownload} from './ConvertFileTool';

interface RemoveBgToolProps {
  onVaultUpdated: () => void;
}

type ToolMode = 'auto' | 'seed' | 'erase' | 'restore';
type PreviewBg = 'checker' | '#FFFFFF' | '#111827' | '#16A34A';

export function RemoveBgTool({onVaultUpdated}: RemoveBgToolProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const sourceRgbaRef = useRef<Uint8ClampedArray | null>(null);
  const origAlphaRef = useRef<Uint8ClampedArray | null>(null);
  const currentMaskRef = useRef<Uint8ClampedArray | null>(null);
  const historyRef = useRef<Uint8ClampedArray[]>([]);
  const fullResImgRef = useRef<HTMLImageElement | null>(null);

  const [fileName, setFileName] = useState<string>('');
  const [dims, setDims] = useState<{width: number; height: number} | null>(null);
  const [tolerance, setTolerance] = useState<number>(34);
  const [edgeSmooth, setEdgeSmooth] = useState<number>(2);
  const [contiguousOnly, setContiguousOnly] = useState<boolean>(true);
  const [toolMode, setToolMode] = useState<ToolMode>('auto');
  const [brushRadius, setBrushRadius] = useState<number>(18);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('checker');
  const [showOriginal, setShowOriginal] = useState<boolean>(false);
  const [hasEdits, setHasEdits] = useState<boolean>(false);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  const paintPreviewCanvas = (useOriginal: boolean = showOriginal) => {
    const canvas = canvasRef.current;
    const source = sourceRgbaRef.current;
    const mask = currentMaskRef.current;
    if (!canvas || !source || !mask) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const outBytes = useOriginal ? source : applyAlphaMaskToRgba(source, mask);
    const imgData = new ImageData(new Uint8ClampedArray(outBytes), canvas.width, canvas.height);
    ctx.putImageData(imgData, 0, 0);
  };

  const runAutoMask = (tol: number, smooth: number, contiguous: boolean) => {
    const canvas = canvasRef.current;
    const source = sourceRgbaRef.current;
    if (!canvas || !source) return;
    const nextMask = computeAutoBackgroundMask(source, canvas.width, canvas.height, {
      tolerance: tol,
      edgeSmooth: smooth,
      contiguousOnly: contiguous,
    });
    currentMaskRef.current = nextMask;
    historyRef.current = [];
    setHasEdits(false);
    paintPreviewCanvas(showOriginal);
  };

  useEffect(() => {
    paintPreviewCanvas(showOriginal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOriginal]);

  useEffect(() => {
    if (!sourceRgbaRef.current || hasEdits) return;
    runAutoMask(tolerance, edgeSmooth, contiguousOnly);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tolerance, edgeSmooth, contiguousOnly]);

  const loadImageElementIntoTool = (img: HTMLImageElement, name: string) => {
    fullResImgRef.current = img;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 600) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale));

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);

    sourceRgbaRef.current = new Uint8ClampedArray(imgData.data);
    const origAlpha = new Uint8ClampedArray(w * h);
    for (let i = 0; i < origAlpha.length; i++) {
      origAlpha[i] = imgData.data[i * 4 + 3];
    }
    origAlphaRef.current = origAlpha;
    setFileName(name);
    setDims({width: w, height: h});
    setShowOriginal(false);
    setHasEdits(false);
    runAutoMask(tolerance, edgeSmooth, contiguousOnly);
  };

  const handleUploadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadImageElementIntoTool(img, file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const loadDemoSubjectImage = () => {
    const c = document.createElement('canvas');
    c.width = 560;
    c.height = 420;
    const ctx = c.getContext('2d')!;
    // Clean studio gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 560, 420);
    bg.addColorStop(0, '#E8EEF5');
    bg.addColorStop(1, '#DCE4EE');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 560, 420);

    // Subject: stylized cute mascot / bottle card
    ctx.fillStyle = '#E04626';
    ctx.beginPath();
    ctx.roundRect(175, 85, 210, 250, 42);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(280, 185, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1A1917';
    ctx.beginPath();
    ctx.arc(264, 178, 7, 0, Math.PI * 2);
    ctx.arc(296, 178, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1A1917';
    ctx.beginPath();
    ctx.arc(280, 190, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    const img = new Image();
    img.onload = () => loadImageElementIntoTool(img, 'demo-vo-tri.png');
    img.src = c.toDataURL('image/png');
  };

  const pushHistorySnapshot = () => {
    if (!currentMaskRef.current) return;
    historyRef.current = [...historyRef.current.slice(-11), new Uint8ClampedArray(currentMaskRef.current)];
  };

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(canvas.width - 1, Math.round(((clientX - rect.left) / rect.width) * canvas.width))),
      y: Math.max(0, Math.min(canvas.height - 1, Math.round(((clientY - rect.top) / rect.height) * canvas.height))),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const canvas = canvasRef.current;
    const source = sourceRgbaRef.current;
    const mask = currentMaskRef.current;
    const origAlpha = origAlphaRef.current;
    if (!pt || !canvas || !source || !mask || !origAlpha) return;

    if (toolMode === 'seed') {
      pushHistorySnapshot();
      currentMaskRef.current = floodRemoveSeedRegion(
        source,
        mask,
        canvas.width,
        canvas.height,
        pt.x,
        pt.y,
        tolerance,
      );
      setHasEdits(true);
      paintPreviewCanvas(false);
      return;
    }

    if (toolMode === 'erase' || toolMode === 'restore') {
      pushHistorySnapshot();
      setIsDrawing(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
      applyMaskBrush(mask, origAlpha, canvas.width, canvas.height, pt.x, pt.y, brushRadius, toolMode);
      setHasEdits(true);
      paintPreviewCanvas(false);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || (toolMode !== 'erase' && toolMode !== 'restore')) return;
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const canvas = canvasRef.current;
    const mask = currentMaskRef.current;
    const origAlpha = origAlphaRef.current;
    if (!pt || !canvas || !mask || !origAlpha) return;
    applyMaskBrush(mask, origAlpha, canvas.width, canvas.height, pt.x, pt.y, brushRadius, toolMode);
    paintPreviewCanvas(false);
  };

  const handleUndo = () => {
    const prev = historyRef.current.pop();
    if (!prev) return;
    currentMaskRef.current = prev;
    paintPreviewCanvas(false);
  };

  const handleDownloadPng = async () => {
    const canvas = canvasRef.current;
    const source = sourceRgbaRef.current;
    const mask = currentMaskRef.current;
    if (!canvas || !source || !mask) return;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d')!;
    const outBytes = applyAlphaMaskToRgba(source, mask);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(outBytes), canvas.width, canvas.height), 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      exportCanvas.toBlob((b) => resolve(b), 'image/png'),
    );
    if (!blob) return;

    const outName = buildConvertedFileName(fileName || 'xoa-nen', 'png').replace(/\.png$/, '-no-bg.png');
    await saveTempToolFile({
      fileName: outName,
      mimeType: 'image/png',
      blob,
      tool: 'remove-bg',
      summary: `Ảnh tách nền PNG (${canvas.width}×${canvas.height} px)`,
    });
    onVaultUpdated();
    triggerBlobDownload(blob, outName);
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Đăng ảnh để xóa nền"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
        }}
        className="sr-only"
      />

      {/* Upload / Header Strip */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            Đăng ảnh và xóa nền tự động trên thiết bị
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
            {dims
              ? `${fileName} · ${dims.width}×${dims.height} px · Tự động nhận diện nền và giữ chủ thể`
              : 'Hoạt động tốt nhất với ảnh sản phẩm, chân dung, logo hoặc sticker nền đồng nhất.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>{dims ? 'Đổi ảnh khác' : 'Đăng ảnh xóa nền'}</span>
          </button>
          <button
            type="button"
            onClick={loadDemoSubjectImage}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-ink text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Dùng ảnh mẫu</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Preview Canvas */}
        <div className="lg:col-span-8 rounded-2xl border border-hairline bg-surface p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-ink-muted mr-1">Nền xem thử:</span>
              {[
                {id: 'checker' as const, label: 'Trong suốt'},
                {id: '#FFFFFF' as const, label: 'Trắng'},
                {id: '#111827' as const, label: 'Tối'},
                {id: '#16A34A' as const, label: 'Xanh lá'},
              ].map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setPreviewBg(bg.id)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                    previewBg === bg.id
                      ? 'border-accent bg-accent/10 text-accent font-semibold'
                      : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            {dims && (
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  showOriginal
                    ? 'border-accent bg-accent text-white'
                    : 'border-hairline bg-paper text-ink hover:bg-surface-muted'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showOriginal ? 'Đang xem ảnh gốc' : 'So sánh ảnh gốc'}</span>
              </button>
            )}
          </div>

          <div
            className="relative flex items-center justify-center rounded-xl border border-hairline min-h-[280px] sm:min-h-[420px] overflow-hidden"
            style={{
              backgroundImage:
                previewBg === 'checker'
                  ? 'linear-gradient(45deg, #d8d4cb 25%, transparent 25%), linear-gradient(-45deg, #d8d4cb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d8d4cb 75%), linear-gradient(-45deg, transparent 75%, #d8d4cb 75%)'
                  : undefined,
              backgroundSize: previewBg === 'checker' ? '18px 18px' : undefined,
              backgroundPosition: previewBg === 'checker' ? '0 0, 0 9px, 9px -9px, -9px 0' : undefined,
              backgroundColor: previewBg === 'checker' ? '#f6f4ef' : previewBg,
            }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={() => setIsDrawing(false)}
              onPointerCancel={() => setIsDrawing(false)}
              className={`max-w-full max-h-[480px] object-contain touch-none ${
                toolMode === 'auto' ? 'cursor-default' : 'cursor-crosshair'
              } ${dims ? 'block' : 'hidden'}`}
            />

            {!dims && (
              <div className="p-8 text-center space-y-3 bg-surface/90 rounded-2xl border border-hairline max-w-sm mx-4">
                <Wand2 className="w-9 h-9 text-accent mx-auto" />
                <p className="text-sm font-bold text-ink">Chưa có ảnh để tách nền</p>
                <p className="text-xs text-ink-muted">
                  Đăng ảnh lên hoặc bấm &ldquo;Dùng ảnh mẫu&rdquo; — trình tách nền tự động sẽ chạy ngay lập tức.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Refinement Controls */}
        <div className="lg:col-span-4 rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-5">
          <div>
            <h3 className="font-display text-base font-bold text-ink mb-3">
              Tinh chỉnh xóa nền
            </h3>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink-muted">Độ nhạy tách nền</span>
                  <span className="font-mono font-bold text-ink tabular-nums">{tolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={85}
                  value={tolerance}
                  onChange={(e) => {
                    setHasEdits(false);
                    setTolerance(Number(e.target.value));
                  }}
                  className="w-full accent-[var(--color-accent)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-ink-muted">Làm mượt viền</span>
                  <span className="font-mono font-bold text-ink tabular-nums">{edgeSmooth} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={edgeSmooth}
                  onChange={(e) => {
                    setHasEdits(false);
                    setEdgeSmooth(Number(e.target.value));
                  }}
                  className="w-full accent-[var(--color-accent)] cursor-pointer"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={contiguousOnly}
                  onChange={(e) => {
                    setHasEdits(false);
                    setContiguousOnly(e.target.checked);
                  }}
                  className="mt-0.5 accent-[var(--color-accent)]"
                />
                <span>
                  <strong className="block font-semibold">Bảo vệ chi tiết bên trong chủ thể</strong>
                  <span className="text-ink-muted">
                    Chỉ xóa vùng nền nối với mép ảnh, tránh làm thủng áo hoặc chữ màu trắng.
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-hairline space-y-3">
            <span className="block text-xs font-semibold text-ink-muted">
              Chế độ chỉnh tay nhanh
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                {id: 'auto' as const, label: 'Tự động', icon: Wand2},
                {id: 'seed' as const, label: 'Chạm xóa vùng', icon: Sparkles},
                {id: 'erase' as const, label: 'Cọ xóa thêm', icon: Eraser},
                {id: 'restore' as const, label: 'Cọ khôi phục', icon: Brush},
              ].map((m) => {
                const Icon = m.icon;
                const active = toolMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setToolMode(m.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-hairline bg-paper text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {(toolMode === 'erase' || toolMode === 'restore') && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-ink-muted">Kích thước cọ</span>
                  <span className="font-mono font-bold text-ink tabular-nums">{brushRadius} px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={60}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(Number(e.target.value))}
                  className="w-full accent-[var(--color-accent)] cursor-pointer"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={!dims || historyRef.current.length === 0}
                onClick={handleUndo}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted disabled:opacity-45 text-xs font-semibold text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Hoàn tác</span>
              </button>
              <button
                type="button"
                disabled={!dims}
                onClick={() => runAutoMask(tolerance, edgeSmooth, contiguousOnly)}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted disabled:opacity-45 text-xs font-semibold text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Chạy lại tự động</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={!dims}
            onClick={() => void handleDownloadPng()}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-ink hover:opacity-90 disabled:opacity-45 text-paper text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>Tải ảnh PNG nền trong suốt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
