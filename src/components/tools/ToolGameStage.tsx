import {Clock, Download, Eraser, FileCog, Pipette, ShieldCheck, Trash2} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  clearAllTempToolFiles,
  deleteTempToolFile,
  formatBytes,
  formatRemainingTime,
  listActiveTempToolFiles,
  type TempToolFileRecord,
  type ToolKind,
} from '../../utils/toolsRetention';
import {ConvertFileTool, triggerBlobDownload} from './ConvertFileTool';
import {PickColorTool} from './PickColorTool';
import {RemoveBgTool} from './RemoveBgTool';

const TOOL_GAME_CONFIG: Record<
  ToolKind,
  {
    label: string;
    subtitle: string;
    unitLabel: string;
    icon: typeof FileCog;
  }
> = {
  convert: {
    label: 'Convert File Studio',
    subtitle: 'XAPK/MAPK → APK · SVG → PNG · Ảnh · Tài liệu · Nhạc · Video',
    unitLabel: 'tệp đã chuyển',
    icon: FileCog,
  },
  'pick-color': {
    label: 'Pick Color Studio',
    subtitle: 'Chấm HEX / RGB / HSL · Khay màu · Xuất Color Palette PNG',
    unitLabel: 'lượt xuất bảng màu',
    icon: Pipette,
  },
  'remove-bg': {
    label: 'Remove Background Studio',
    subtitle: 'Tách nền tự động · Chấm vùng · Cọ tẩy/khôi phục PNG trong suốt',
    unitLabel: 'ảnh đã tách nền',
    icon: Eraser,
  },
};

interface ToolGameStageProps {
  tool: ToolKind;
  onScoreOutput?: (sessionCount: number) => void;
}

export function ToolGameStage({tool, onScoreOutput}: ToolGameStageProps) {
  const [vaultFiles, setVaultFiles] = useState<TempToolFileRecord[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [sessionCount, setSessionCount] = useState(0);

  const meta = TOOL_GAME_CONFIG[tool];
  const ToolIcon = meta.icon;

  const refreshVault = useCallback(async () => {
    const active = await listActiveTempToolFiles(Date.now());
    setVaultFiles(active);
  }, []);

  useEffect(() => {
    setSessionCount(0);
    void refreshVault();
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
      void refreshVault();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [tool, refreshVault]);

  const handleVaultUpdated = useCallback(() => {
    void refreshVault();
    setSessionCount((prev) => {
      const next = prev + 1;
      onScoreOutput?.(next);
      return next;
    });
  }, [refreshVault, onScoreOutput]);

  const toolVaultFiles = useMemo(
    () => vaultFiles.filter((item) => item.tool === tool),
    [vaultFiles, tool],
  );

  return (
    <div className="w-full space-y-5">
      {/* Dedicated Tool Game HUD strip matching GameStage style */}
      <div className="rounded-xl border border-hairline bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-paper border border-hairline flex items-center justify-center text-accent shrink-0">
            <ToolIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-ink truncate">{meta.label}</p>
            <p className="text-xs text-ink-muted truncate">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-accent">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>100% trên thiết bị</span>
          </span>
          <span aria-hidden="true" className="text-hairline">|</span>
          <span className="font-mono tabular-nums text-ink">
            Phiên này: <strong className="text-accent">{sessionCount}</strong> {meta.unitLabel}
          </span>
        </div>
      </div>

      {/* Focused Single-Tool Interactive Workspace */}
      <div>
        {tool === 'convert' && <ConvertFileTool onVaultUpdated={handleVaultUpdated} />}
        {tool === 'pick-color' && <PickColorTool onVaultUpdated={handleVaultUpdated} />}
        {tool === 'remove-bg' && <RemoveBgTool onVaultUpdated={handleVaultUpdated} />}
      </div>

      {/* Tool-specific 24h Local Temporary Vault */}
      <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-sm font-bold text-ink">
                Tệp vừa xử lý gần đây ({toolVaultFiles.length})
              </h3>
              <p className="text-xs text-ink-muted">
                Lưu tạm cục bộ trên trình duyệt và tự xóa sau 24 giờ.
              </p>
            </div>
          </div>

          {toolVaultFiles.length > 0 && (
            <button
              type="button"
              onClick={() => {
                void clearAllTempToolFiles().then(() => void refreshVault());
              }}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa lịch sử tạm</span>
            </button>
          )}
        </div>

        {toolVaultFiles.length === 0 ? (
          <p className="text-xs text-ink-muted pt-2 border-t border-hairline">
            Chưa có tệp nào được xuất trong công cụ này. Kết quả bạn xử lý sẽ xuất hiện ở đây để tải lại nhanh trong 24 giờ.
          </p>
        ) : (
          <div className="divide-y divide-hairline rounded-xl border border-hairline bg-paper overflow-hidden">
            {toolVaultFiles.map((item) => (
              <div
                key={item.id}
                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-ink truncate">
                    {item.fileName}
                  </p>
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    {formatBytes(item.size)} · {formatRemainingTime(item.expiresAt, nowTick)}
                    {item.summary ? ` · ${item.summary}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.blob, item.fileName)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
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
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
