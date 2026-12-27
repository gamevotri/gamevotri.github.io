import {
  Clock,
  Download,
  Eraser,
  FileCog,
  Pipette,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {
  clearAllTempToolFiles,
  deleteTempToolFile,
  formatBytes,
  formatRemainingTime,
  listActiveTempToolFiles,
  type TempToolFileRecord,
  type ToolKind,
} from '../utils/toolsRetention';
import {ConvertFileTool, triggerBlobDownload} from './tools/ConvertFileTool';
import {PickColorTool} from './tools/PickColorTool';
import {RemoveBgTool} from './tools/RemoveBgTool';

const TOOL_TABS: Array<{
  id: ToolKind;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof FileCog;
}> = [
  {
    id: 'convert',
    label: 'Convert file',
    shortLabel: 'Convert file',
    description: 'XAPK/MAPK → APK, SVG → PNG chọn cỡ, Ảnh, Word, Excel, PowerPoint, PDF, Nhạc, Video',
    icon: FileCog,
  },
  {
    id: 'pick-color',
    label: 'Pick color',
    shortLabel: 'Pick color',
    description: 'Chấm màu từ ảnh (HEX/RGB/HSL) & tạo Color Palette',
    icon: Pipette,
  },
  {
    id: 'remove-bg',
    label: 'Remove background',
    shortLabel: 'Xóa nền ảnh',
    description: 'Đăng ảnh & xóa nền trong suốt ngay trên thiết bị',
    icon: Eraser,
  },
];

interface ToolsHubPageProps {
  embedded?: boolean;
  onToolActivity?: (didProcessFile?: boolean) => void;
}

export function ToolsHubPage({embedded = false, onToolActivity}: ToolsHubPageProps) {
  const [activeTool, setActiveTool] = useState<ToolKind>('convert');
  const [vaultFiles, setVaultFiles] = useState<TempToolFileRecord[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [processedCount, setProcessedCount] = useState(0);

  const refreshVault = useCallback(async () => {
    const active = await listActiveTempToolFiles(Date.now());
    setVaultFiles(active);
  }, []);

  const handleVaultUpdated = useCallback(() => {
    void refreshVault();
    setProcessedCount((c) => c + 1);
    onToolActivity?.(true);
  }, [refreshVault, onToolActivity]);

  useEffect(() => {
    void refreshVault();
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
      void refreshVault();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [refreshVault]);

  return (
    <section
      className={
        embedded
          ? 'w-full space-y-5'
          : 'max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-16 sm:pb-24 space-y-6 sm:space-y-8'
      }
    >
      {/* Header Banner (standalone page only; GameStage shows title/header when embedded) */}
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-xs text-ink-muted">
          <p className="inline-flex items-center gap-1.5 font-semibold text-accent">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Xử lý 100% trực tiếp trên thiết bị · Tự động xóa sau 24 giờ</span>
          </p>
          <span className="font-mono tabular-nums text-ink">
            3 công cụ · Đã xử lý phiên này: <strong className="text-accent">{processedCount}</strong>
          </span>
        </div>
      ) : (
        <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
            <ShieldCheck className="w-4 h-4" />
            <span>Xử lý 100% trực tiếp trên thiết bị · Tự động xóa sau 24 giờ</span>
          </p>
          <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(1.75rem,4.5vw,3rem)]">
            Tools Vô Tri
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            Bộ tiện ích xử lý tệp nhanh gọn ngay trong trình duyệt: chuyển đổi định dạng tệp, chấm mã màu & trích xuất bảng màu từ ảnh, và xóa nền ảnh. Không tải tệp lên máy chủ.
          </p>
        </div>

        <dl className="flex flex-wrap gap-6 text-sm shrink-0">
          <div>
            <dt className="text-xs text-ink-muted">Công cụ sẵn sàng</dt>
            <dd className="font-mono text-2xl font-semibold text-ink tabular-nums">3</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Lưu tạm trên máy</dt>
            <dd className="font-mono text-2xl font-semibold text-accent tabular-nums">24 giờ</dd>
          </div>
        </dl>
        </div>
      )}

      {/* 3-Tab Tool Selector */}
      <div
        role="tablist"
        aria-label="Danh sách công cụ Tools Vô Tri"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      >
        {TOOL_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTool(tab.id);
                onToolActivity?.(false);
              }}
              className={`text-left min-h-[60px] rounded-2xl border p-4 transition-colors cursor-pointer flex items-start gap-3 ${
                active
                  ? 'border-accent bg-surface ring-2 ring-accent/20'
                  : 'border-hairline bg-surface hover:bg-surface-muted/60'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-accent text-white' : 'bg-paper border border-hairline text-accent'
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="font-display text-sm sm:text-base font-bold text-ink block">
                  {tab.label}
                </span>
                <span className="text-xs text-ink-muted line-clamp-2 mt-0.5 block">
                  {tab.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tool Panel */}
      <div>
        {activeTool === 'convert' && <ConvertFileTool onVaultUpdated={handleVaultUpdated} />}
        {activeTool === 'pick-color' && <PickColorTool onVaultUpdated={handleVaultUpdated} />}
        {activeTool === 'remove-bg' && <RemoveBgTool onVaultUpdated={handleVaultUpdated} />}
      </div>

      {/* 24-Hour Local Temporary Vault */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                Tệp tạm lưu trên thiết bị ({vaultFiles.length})
              </h2>
              <p className="text-xs text-ink-muted">
                Mọi tệp đã xử lý được giữ tạm trong bộ nhớ trình duyệt để bạn tải lại và tự động xóa vĩnh viễn sau 24 giờ.
              </p>
            </div>
          </div>

          {vaultFiles.length > 0 && (
            <button
              type="button"
              onClick={() => {
                void clearAllTempToolFiles().then(() => void refreshVault());
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa tất cả ngay</span>
            </button>
          )}
        </div>

        {vaultFiles.length === 0 ? (
          <p className="text-xs text-ink-muted py-3 border-t border-hairline">
            Chưa có tệp tạm nào. Khi bạn chuyển đổi tệp, tải bảng màu PNG hoặc ảnh xóa nền, tệp sẽ xuất hiện ở đây trong tối đa 24 giờ.
          </p>
        ) : (
          <div className="divide-y divide-hairline rounded-xl border border-hairline bg-paper overflow-hidden">
            {vaultFiles.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs sm:text-sm font-semibold text-ink truncate">
                    {item.fileName}
                  </p>
                  <p className="text-[11px] sm:text-xs text-ink-muted tabular-nums">
                    {formatBytes(item.size)} · {formatRemainingTime(item.expiresAt, nowTick)}
                    {item.summary ? ` · ${item.summary}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.blob, item.fileName)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-accent" />
                    <span>Tải lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteTempToolFile(item.id).then(() => void refreshVault());
                    }}
                    aria-label={`Xóa ${item.fileName}`}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
