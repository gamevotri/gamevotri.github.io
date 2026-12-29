import {RefreshCw} from 'lucide-react';

interface UpdateNoticeBannerProps {
  open: boolean;
  refreshing?: boolean;
  onRefresh: () => void;
  onDismiss: () => void;
}

export function UpdateNoticeBanner({
  open,
  refreshing = false,
  onRefresh,
  onDismiss,
}: UpdateNoticeBannerProps) {
  if (!open) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Thông báo cập nhật phiên bản mới"
      className="fixed bottom-[72px] inset-x-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[400px] z-40 rounded-xl border border-hairline bg-surface text-ink shadow-xl p-3.5 sm:p-4 transition-transform duration-200 motion-reduce:transition-none"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 text-accent shrink-0 mt-0.5"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </span>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-sm font-medium text-ink leading-snug">
            Game Vô Tri vừa có cập nhật mới, làm mới trang để xem ngay nhé!
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              disabled={refreshing}
              className="min-h-[38px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink-muted hover:text-ink text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[38px] sm:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
