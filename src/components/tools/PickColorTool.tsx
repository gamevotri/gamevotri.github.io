import {
  Check,
  Copy,
  Download,
  Pipette,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {
  buildPickedColorInfo,
  extractDominantPalette,
  formatPaletteExport,
  type PaletteSwatch,
  type PickedColorInfo,
} from '../../utils/colorTools';
import {saveTempToolFile} from '../../utils/toolsRetention';
import {triggerBlobDownload} from './ConvertFileTool';

interface PickColorToolProps {
  onVaultUpdated: () => void;
}

export function PickColorTool({onVaultUpdated}: PickColorToolProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImageDataRef = useRef<ImageData | null>(null);

  const [imageTitle, setImageTitle] = useState<string>('');
  const [imageDims, setImageDims] = useState<{width: number; height: number} | null>(null);
  const [pickedColor, setPickedColor] = useState<PickedColorInfo>(() =>
    buildPickedColorInfo(224, 70, 38),
  );
  const [pickedCoords, setPickedCoords] = useState<{x: number; y: number} | null>(null);
  const [savedTray, setSavedTray] = useState<PickedColorInfo[]>([]);
  const [paletteCount, setPaletteCount] = useState<number>(6);
  const [palette, setPalette] = useState<PaletteSwatch[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const flashCopied = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const renderImageToCanvas = (img: HTMLImageElement, title: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Fit processing canvas smoothly up to 1400px max dimension for snappy picking & palette extraction
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 640) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 480) * scale));

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    sourceImageDataRef.current = data;

    setImageTitle(title);
    setImageDims({width: img.naturalWidth || w, height: img.naturalHeight || h});

    // Pick center pixel initially
    const cx = Math.floor(w / 2);
    const cy = Math.floor(h / 2);
    const off = (cy * w + cx) * 4;
    setPickedColor(
      buildPickedColorInfo(data.data[off], data.data[off + 1], data.data[off + 2]),
    );
    setPickedCoords({x: cx, y: cy});

    const extracted = extractDominantPalette(data.data, w, h, paletteCount);
    setPalette(extracted);
  };

  useEffect(() => {
    const data = sourceImageDataRef.current;
    if (!data) return;
    setPalette(extractDominantPalette(data.data, data.width, data.height, paletteCount));
  }, [paletteCount]);

  const loadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      renderImageToCanvas(img, file.name);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const loadDemoPaletteImage = () => {
    const demoCanvas = document.createElement('canvas');
    demoCanvas.width = 640;
    demoCanvas.height = 400;
    const ctx = demoCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 640, 400);
    grad.addColorStop(0, '#FF6B4A');
    grad.addColorStop(0.5, '#F4A236');
    grad.addColorStop(1, '#2D6A54');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 400);

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(200, 210, 105, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FDF6EF';
    ctx.beginPath();
    ctx.arc(440, 175, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1464D6';
    ctx.fillRect(360, 270, 190, 75);

    const img = new Image();
    img.onload = () => renderImageToCanvas(img, 'mau-bang-mau.png');
    img.src = demoCanvas.toDataURL('image/png');
  };

  const pickPixelAtPointer = (clientX: number, clientY: number, addToTray: boolean) => {
    const canvas = canvasRef.current;
    const data = sourceImageDataRef.current;
    if (!canvas || !data) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(((clientX - rect.left) / rect.width) * canvas.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(((clientY - rect.top) / rect.height) * canvas.height)));
    const off = (y * canvas.width + x) * 4;
    const info = buildPickedColorInfo(data.data[off], data.data[off + 1], data.data[off + 2]);
    setPickedColor(info);
    setPickedCoords({x, y});

    if (addToTray) {
      setSavedTray((prev) => {
        if (prev.some((c) => c.hex === info.hex)) return prev;
        return [info, ...prev].slice(0, 16);
      });
    }
  };

  const handleExportPalettePng = async () => {
    if (palette.length === 0) return;
    const cardW = 1200;
    const cardH = 520;
    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = cardW;
    cardCanvas.height = cardH;
    const ctx = cardCanvas.getContext('2d')!;

    ctx.fillStyle = '#F6F4EF';
    ctx.fillRect(0, 0, cardW, cardH);

    ctx.fillStyle = '#1A1917';
    ctx.font = '700 32px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`Bảng màu từ ${imageTitle || 'ảnh tải lên'}`, 48, 66);

    ctx.fillStyle = '#5D5952';
    ctx.font = '500 20px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`${palette.length} màu chủ đạo · Tools Vô Tri`, 48, 102);

    const padX = 48;
    const gap = 16;
    const availW = cardW - padX * 2 - gap * (palette.length - 1);
    const colW = availW / palette.length;

    palette.forEach((swatch, idx) => {
      const x = padX + idx * (colW + gap);
      const y = 140;
      const h = 290;
      ctx.fillStyle = swatch.hex;
      ctx.beginPath();
      ctx.roundRect(x, y, colW, h, 18);
      ctx.fill();

      ctx.fillStyle = '#1A1917';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText(swatch.hex, x, y + h + 36);

      ctx.fillStyle = '#5D5952';
      ctx.font = '500 16px ui-monospace, monospace';
      ctx.fillText(`${swatch.percentage}%`, x, y + h + 64);
    });

    const blob = await new Promise<Blob | null>((resolve) =>
      cardCanvas.toBlob((b) => resolve(b), 'image/png'),
    );
    if (!blob) return;

    const fileName = `palette-${(imageTitle || 'image').replace(/\.[^.]+$/, '')}.png`;
    await saveTempToolFile({
      fileName,
      mimeType: 'image/png',
      blob,
      tool: 'pick-color',
      summary: `Thẻ bảng màu ${palette.length} màu`,
    });
    onVaultUpdated();
    triggerBlobDownload(blob, fileName);
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Tải ảnh lên để lấy màu"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadFile(f);
        }}
        className="sr-only"
      />

      {/* Empty Upload Bar / Top Controls */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            Chạm vào ảnh để lấy mã màu & trích xuất Color Palette
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
            {imageDims
              ? `${imageTitle} · ${imageDims.width}×${imageDims.height} px · Nhấn hoặc kéo trên ảnh để chọn màu chính xác`
              : 'Tải lên bất kỳ ảnh PNG, JPG, WebP hoặc SVG nào — xử lý ngay trên máy.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>{imageDims ? 'Đổi ảnh khác' : 'Tải ảnh lên'}</span>
          </button>
          <button
            type="button"
            onClick={loadDemoPaletteImage}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-ink text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Dùng ảnh mẫu</span>
          </button>
        </div>
      </div>

      {/* Main Eyedropper & Color Readout Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-hairline bg-surface p-3 sm:p-4">
          <div className="relative flex items-center justify-center rounded-xl border border-hairline bg-paper min-h-[260px] sm:min-h-[380px] overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                setIsDragging(true);
                e.currentTarget.setPointerCapture?.(e.pointerId);
                pickPixelAtPointer(e.clientX, e.clientY, true);
              }}
              onPointerMove={(e) => {
                if (isDragging) pickPixelAtPointer(e.clientX, e.clientY, false);
              }}
              onPointerUp={() => setIsDragging(false)}
              onPointerCancel={() => setIsDragging(false)}
              className={`max-w-full max-h-[460px] object-contain touch-none cursor-crosshair ${
                imageDims ? 'block' : 'hidden'
              }`}
            />

            {!imageDims && (
              <div className="p-8 text-center space-y-3">
                <Pipette className="w-9 h-9 text-ink-muted/60 mx-auto" />
                <p className="text-sm font-medium text-ink">Chưa có ảnh được tải lên</p>
                <p className="text-xs text-ink-muted max-w-xs mx-auto">
                  Nhấn &ldquo;Tải ảnh lên&rdquo; hoặc &ldquo;Dùng ảnh mẫu&rdquo; ở trên để bắt đầu chấm màu và tạo bảng màu.
                </p>
              </div>
            )}

            {imageDims && pickedCoords && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.85)]"
                style={{
                  left: `${(pickedCoords.x / (canvasRef.current?.width || 1)) * 100}%`,
                  top: `${(pickedCoords.y / (canvasRef.current?.height || 1)) * 100}%`,
                  backgroundColor: pickedColor.hex,
                }}
              />
            )}
          </div>
        </div>

        {/* Active Picked Color Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-ink">Màu đang chọn</h3>
            <button
              type="button"
              onClick={() =>
                setSavedTray((prev) =>
                  prev.some((c) => c.hex === pickedColor.hex)
                    ? prev
                    : [pickedColor, ...prev].slice(0, 16),
                )
              }
              className="min-h-[36px] px-3 py-1 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-accent" />
              <span>Lưu màu</span>
            </button>
          </div>

          <div
            className="h-24 rounded-xl border border-hairline flex items-end justify-between p-3.5 transition-colors"
            style={{backgroundColor: pickedColor.hex, color: pickedColor.textColor}}
          >
            <span className="font-mono text-xl font-bold tracking-tight tabular-nums">
              {pickedColor.hex}
            </span>
            {pickedCoords && (
              <span className="font-mono text-xs opacity-85 tabular-nums">
                x:{pickedCoords.x} · y:{pickedCoords.y}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {[
              {id: 'hex', label: 'HEX', value: pickedColor.hex},
              {id: 'rgb', label: 'RGB', value: pickedColor.rgbText},
              {id: 'hsl', label: 'HSL', value: pickedColor.hslText},
              {id: 'css', label: 'CSS', value: `--color-accent: ${pickedColor.hex};`},
            ].map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-hairline bg-paper"
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-ink-muted block">{row.label}</span>
                  <code className="font-mono text-xs sm:text-sm text-ink truncate block tabular-nums">
                    {row.value}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => flashCopied(row.id, row.value)}
                  className="min-h-[36px] min-w-[76px] px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === row.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span>Đã copy</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-ink-muted" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* Saved Tray */}
          {savedTray.length > 0 && (
            <div className="pt-2 border-t border-hairline">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-muted">
                  Khay màu đã chấm ({savedTray.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSavedTray([])}
                  className="text-xs text-ink-muted hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa khay</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedTray.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    onClick={() => {
                      setPickedColor(item);
                      flashCopied(`tray-${item.hex}`, item.hex);
                    }}
                    title={`Nhấn để chọn và copy ${item.hex}`}
                    className="group flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-lg border border-hairline bg-paper hover:border-accent/50 cursor-pointer"
                  >
                    <span
                      className="w-4 h-4 rounded-sm border border-black/15"
                      style={{backgroundColor: item.hex}}
                    />
                    <span className="font-mono text-xs text-ink tabular-nums">{item.hex}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Extracted Color Palette Section */}
      {palette.length > 0 && (
        <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Bảng màu chủ đạo từ ảnh (Color Palette)
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Nhấn vào bất kỳ ô màu nào để sao chép mã HEX, hoặc xuất toàn bộ bảng màu.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-muted">Số màu:</span>
              {[5, 6, 8, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPaletteCount(num)}
                  className={`min-h-[36px] min-w-[36px] px-2.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                    paletteCount === num
                      ? 'border-accent bg-accent text-white'
                      : 'border-hairline bg-paper text-ink hover:bg-surface-muted'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Proportional strip */}
          <div className="h-5 rounded-xl overflow-hidden flex border border-hairline">
            {palette.map((s) => (
              <div
                key={s.hex}
                style={{backgroundColor: s.hex, width: `${Math.max(4, s.ratio * 100)}%`}}
                title={`${s.hex} (${s.percentage}%)`}
              />
            ))}
          </div>

          {/* Swatch Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
            {palette.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => {
                  setPickedColor(
                    buildPickedColorInfo(swatch.rgb.r, swatch.rgb.g, swatch.rgb.b),
                  );
                  flashCopied(`swatch-${swatch.hex}`, swatch.hex);
                }}
                className="group text-left rounded-xl border border-hairline bg-paper hover:border-accent/60 overflow-hidden transition-colors cursor-pointer"
              >
                <div
                  className="h-20 p-2.5 flex items-end justify-between"
                  style={{backgroundColor: swatch.hex, color: swatch.textColor}}
                >
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {copiedKey === `swatch-${swatch.hex}` ? 'Đã copy!' : swatch.hex}
                  </span>
                  <span className="font-mono text-[11px] opacity-85 tabular-nums">
                    {swatch.percentage}%
                  </span>
                </div>
                <div className="px-2.5 py-2 text-[11px] font-mono text-ink-muted truncate tabular-nums">
                  {swatch.rgb.r}, {swatch.rgb.g}, {swatch.rgb.b}
                </div>
              </button>
            ))}
          </div>

          {/* Export / Copy Palette Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
            {[
              {id: 'copy-hex', label: 'Copy tất cả HEX', fmt: 'hex' as const},
              {id: 'copy-css', label: 'Copy CSS Variables', fmt: 'css' as const},
              {id: 'copy-tw', label: 'Copy Tailwind', fmt: 'tailwind' as const},
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => flashCopied(btn.id, formatPaletteExport(palette, btn.fmt))}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === btn.id ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-ink-muted" />
                )}
                <span>{copiedKey === btn.id ? 'Đã sao chép!' : btn.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                const json = formatPaletteExport(palette, 'json');
                triggerBlobDownload(
                  new Blob([json], {type: 'application/json;charset=utf-8'}),
                  `palette-${(imageTitle || 'colors').replace(/\.[^.]+$/, '')}.json`,
                );
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-ink-muted" />
              <span>Tải JSON</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportPalettePng()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-ink hover:opacity-90 text-paper text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải thẻ Palette PNG</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
