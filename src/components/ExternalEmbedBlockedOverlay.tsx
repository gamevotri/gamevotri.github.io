import {ArrowLeft, GlobeLock, RefreshCw, Shuffle} from 'lucide-react';
import {EXTERNAL_EMBED_BLOCKED_MESSAGE} from '../utils/externalEmbedStatus';

interface ExternalEmbedBlockedOverlayProps {
  gameTitle: string;
  onRetry: () => void;
  onPickAnother?: () => void;
  onClose: () => void;
  zIndexClass?: string;
}

export function ExternalEmbedBlockedOverlay({
  gameTitle,
  onRetry,
  onPickAnother,
  onClose,
  zIndexClass = 'z-40',
}: ExternalEmbedBlockedOverlayProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="external-embed-blocked-overlay"
      className={`absolute inset-0 ${zIndexClass} flex items-center justify-center p-4 sm:p-8 bg-paper/95 backdrop-blur-md`}
    >
      <div className="w-full max-w-lg rounded-2xl border border-hairline bg-surface p-6 sm:p-8 text-center shadow-lg space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl border border-hairline bg-surface-muted flex items-center justify-center text-accent">
          <GlobeLock className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted truncate">
            {gameTitle}
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
            {EXTERNAL_EMBED_BLOCKED_MESSAGE}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Kết nối tới máy chủ trò chơi đang bị gián đoạn hoặc bị chặn từ mạng hiện tại.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Thử lại</span>
          </button>

          {onPickAnother && (
            <button
              type="button"
              onClick={onPickAnother}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4 shrink-0" />
              <span>Đổi trò khác</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink-muted hover:text-ink text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại danh sách</span>
          </button>
        </div>
      </div>
    </div>
  );
}
