import {useCallback, useEffect, useRef, useState} from 'react';
import {AlignCenter, ExternalLink, Maximize, RotateCcw, ZoomIn, ZoomOut} from 'lucide-react';
import type {GameMeta} from '../types';
import {
  DEFAULT_EMBED_FRAME_SETTINGS,
  EMBED_FRAME_PRESETS,
  computeEmbedFrameBox,
  resolveEmbedSettingsForStage,
  stepFrameScale,
  type EmbedFramePreset,
  type EmbedFrameSettings,
} from '../utils/embedFrame';
import {
  EXTERNAL_EMBED_LOAD_TIMEOUT_MS,
  EXTERNAL_EMBED_PROBE_TIMEOUT_MS,
  isFrameAncestorsViolationForUrl,
  resolveExternalEmbedInitialStatus,
  shouldBlockFromProbeFailure,
  type CspViolationReportLike,
  type ExternalEmbedStatus,
} from '../utils/externalEmbedStatus';

const EMBED_FRAME_STORAGE_KEY = 'game-vo-tri-embed-frame-v1';

function loadFrameSettings(gameId: string): EmbedFrameSettings {
  try {
    const raw = localStorage.getItem(EMBED_FRAME_STORAGE_KEY);
    if (!raw) return DEFAULT_EMBED_FRAME_SETTINGS;
    const map = JSON.parse(raw) as Record<string, Partial<EmbedFrameSettings>>;
    const saved = map?.[gameId];
    if (!saved) return DEFAULT_EMBED_FRAME_SETTINGS;
    return {
      preset: saved.preset ?? DEFAULT_EMBED_FRAME_SETTINGS.preset,
      scalePct: typeof saved.scalePct === 'number' ? saved.scalePct : DEFAULT_EMBED_FRAME_SETTINGS.scalePct,
      centered: typeof saved.centered === 'boolean' ? saved.centered : DEFAULT_EMBED_FRAME_SETTINGS.centered,
    };
  } catch {
    return DEFAULT_EMBED_FRAME_SETTINGS;
  }
}

function saveFrameSettings(gameId: string, settings: EmbedFrameSettings) {
  try {
    const raw = localStorage.getItem(EMBED_FRAME_STORAGE_KEY);
    const map: Record<string, EmbedFrameSettings> = raw ? JSON.parse(raw) : {};
    map[gameId] = settings;
    localStorage.setItem(EMBED_FRAME_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

interface ExternalEmbedStageProps {
  game: GameMeta;
  isFullscreen: boolean;
  onOpenExternal: () => void;
  retryNonce?: number;
  onBlockedChange?: (blocked: boolean) => void;
}

export function ExternalEmbedStage({
  game,
  isFullscreen,
  onOpenExternal,
  retryNonce = 0,
  onBlockedChange,
}: ExternalEmbedStageProps) {
  const [settings, setSettings] = useState<EmbedFrameSettings>(() => loadFrameSettings(game.id));
  const [containerSize, setContainerSize] = useState({width: 960, height: 540});
  const [embedStatus, setEmbedStatus] = useState<ExternalEmbedStatus>(() =>
    resolveExternalEmbedInitialStatus(typeof navigator !== 'undefined' ? navigator.onLine : true),
  );
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const iframeLoadedRef = useRef(false);

  const isBlocked = embedStatus === 'blocked';

  useEffect(() => {
    setSettings(loadFrameSettings(game.id));
  }, [game.id]);

  useEffect(() => {
    onBlockedChange?.(isBlocked);
  }, [isBlocked, onBlockedChange]);

  useEffect(() => {
    const externalUrl = game.externalUrl;
    if (!externalUrl) return;

    iframeLoadedRef.current = false;
    const initial = resolveExternalEmbedInitialStatus(
      typeof navigator !== 'undefined' ? navigator.onLine : true,
    );
    setEmbedStatus(initial);
    if (initial === 'blocked') {
      return;
    }

    let disposed = false;
    const probeController = new AbortController();
    let probeTimedOut = false;

    const markBlocked = () => {
      if (disposed) return;
      setEmbedStatus('blocked');
    };

    const loadTimeout = window.setTimeout(() => {
      if (!iframeLoadedRef.current) {
        markBlocked();
      }
    }, EXTERNAL_EMBED_LOAD_TIMEOUT_MS);

    const probeTimeout = window.setTimeout(() => {
      probeTimedOut = true;
      probeController.abort();
    }, EXTERNAL_EMBED_PROBE_TIMEOUT_MS);

    const handleOffline = () => {
      if (!iframeLoadedRef.current) {
        markBlocked();
      }
    };
    window.addEventListener('offline', handleOffline);

    let reportingObserver: ReportingObserver | null = null;
    if (typeof ReportingObserver !== 'undefined') {
      try {
        reportingObserver = new ReportingObserver(
          (reports) => {
            for (const report of reports) {
              if (isFrameAncestorsViolationForUrl(report as unknown as CspViolationReportLike, externalUrl)) {
                markBlocked();
                break;
              }
            }
          },
          {types: ['csp-violation'], buffered: false},
        );
        reportingObserver.observe();
      } catch {
        reportingObserver = null;
      }
    }

    void fetch(externalUrl, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: probeController.signal,
    })
      .then(() => {
        window.clearTimeout(probeTimeout);
      })
      .catch((err) => {
        window.clearTimeout(probeTimeout);
        if (disposed) return;
        const isAbort =
          probeTimedOut || (err instanceof DOMException && err.name === 'AbortError');
        const online = typeof navigator === 'undefined' ? true : navigator.onLine;
        if (
          shouldBlockFromProbeFailure({
            isAbortError: isAbort,
            iframeLoaded: iframeLoadedRef.current,
            online,
          })
        ) {
          markBlocked();
        }
      });

    return () => {
      disposed = true;
      window.clearTimeout(loadTimeout);
      window.clearTimeout(probeTimeout);
      probeController.abort();
      window.removeEventListener('offline', handleOffline);
      reportingObserver?.disconnect();
    };
  }, [game.externalUrl, game.id, retryNonce]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({width: rect.width, height: rect.height});
      }
    };

    updateSize();
    const raf = window.requestAnimationFrame(updateSize);
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);
    document.addEventListener('fullscreenchange', updateSize);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
      document.removeEventListener('fullscreenchange', updateSize);
    };
  }, [isFullscreen]);

  const updateSettings = useCallback(
    (updater: (prev: EmbedFrameSettings) => EmbedFrameSettings) => {
      setSettings((prev) => {
        const next = updater(prev);
        saveFrameSettings(game.id, next);
        return next;
      });
    },
    [game.id],
  );

  const handleSelectPreset = (preset: EmbedFramePreset) => {
    updateSettings((prev) => ({...prev, preset, centered: true}));
  };

  const handleStepScale = (delta: -1 | 1) => {
    updateSettings((prev) => ({...prev, scalePct: stepFrameScale(prev.scalePct, delta)}));
  };

  const handleCenterFrame = () => {
    updateSettings((prev) => ({
      ...prev,
      centered: true,
      preset: prev.preset === 'full' ? '16:9' : prev.preset,
    }));
    const el = viewportRef.current;
    if (el) {
      el.scrollTo({
        top: Math.max(0, (el.scrollHeight - el.clientHeight) / 2),
        left: Math.max(0, (el.scrollWidth - el.clientWidth) / 2),
        behavior: 'smooth',
      });
    }
  };

  const handleResetFrame = () => {
    updateSettings(() => DEFAULT_EMBED_FRAME_SETTINGS);
    const el = viewportRef.current;
    if (el) {
      el.scrollTo({top: 0, left: 0, behavior: 'smooth'});
    }
  };

  const effectiveSettings = resolveEmbedSettingsForStage(settings, isFullscreen);
  const frameBox = computeEmbedFrameBox(containerSize.width, containerSize.height, effectiveSettings);
  const zoomBoxFactor = effectiveSettings.scalePct > 100 ? effectiveSettings.scalePct / 100 : 1;
  const isModified =
    settings.preset !== DEFAULT_EMBED_FRAME_SETTINGS.preset ||
    settings.scalePct !== DEFAULT_EMBED_FRAME_SETTINGS.scalePct ||
    settings.centered !== DEFAULT_EMBED_FRAME_SETTINGS.centered;

  return (
    <div className={`w-full flex flex-col ${isFullscreen ? 'flex-1 h-full min-h-0 gap-0' : 'gap-2.5'}`}>
      {/* Frame alignment & aspect adjustment bar */}
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-hairline bg-surface text-xs">
          <div className="flex flex-wrap items-center gap-1">
            <span className="inline-flex items-center gap-1 text-ink-muted font-medium mr-1">
              <Maximize className="w-3.5 h-3.5" />
              Khung hình:
            </span>
            {EMBED_FRAME_PRESETS.map((item) => {
              const active = settings.preset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPreset(item.id)}
                  aria-pressed={active}
                  className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-ink text-paper'
                      : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCenterFrame}
              aria-pressed={settings.centered}
              title="Căn giữa khung game"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium border border-hairline transition-colors cursor-pointer whitespace-nowrap ${
                settings.centered
                  ? 'bg-[#fdece8] text-accent border-[#f3c5b8]'
                  : 'bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              <AlignCenter className="w-3.5 h-3.5" />
              Căn giữa
            </button>

            <div className="inline-flex items-center rounded-md border border-hairline bg-surface-muted overflow-hidden">
              <button
                type="button"
                onClick={() => handleStepScale(-1)}
                disabled={settings.scalePct <= 70}
                aria-label="Thu nhỏ khung game"
                title="Thu nhỏ khung game"
                className="px-2 py-1 text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 py-1 font-mono text-[11px] font-semibold text-ink tabular-nums select-none">
                {settings.scalePct}%
              </span>
              <button
                type="button"
                onClick={() => handleStepScale(1)}
                disabled={settings.scalePct >= 125}
                aria-label="Phóng to khung game"
                title="Phóng to khung game"
                className="px-2 py-1 text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {isModified && (
              <button
                type="button"
                onClick={handleResetFrame}
                aria-label="Đặt lại khung hình mặc định"
                title="Đặt lại mặc định"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-hairline bg-surface text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Mặc định
              </button>
            )}
          </div>
        </div>
      )}

      {/* Theater viewport */}
      <div
        ref={viewportRef}
        data-testid="embed-theater-viewport"
        className={`w-full relative flex bg-[#181715] ${
          isFullscreen
            ? `flex-1 h-full min-h-0 border-0 rounded-none ${
                effectiveSettings.scalePct > 100 ? 'overflow-auto' : 'overflow-hidden'
              }`
            : 'h-[74vh] min-h-[500px] rounded-xl overflow-auto border border-hairline'
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden ${effectiveSettings.centered ? 'm-auto' : ''}`}
          style={{
            width: `${Math.round(frameBox.width * zoomBoxFactor)}px`,
            height: `${Math.round(frameBox.height * zoomBoxFactor)}px`,
          }}
        >
          {!isBlocked && (
            <iframe
              key={`${game.id}-${retryNonce}`}
              src={game.externalUrl}
              title={game.title}
              width={frameBox.width}
              height={frameBox.height}
              onLoad={() => {
                iframeLoadedRef.current = true;
                setEmbedStatus((prev) => (prev === 'blocked' ? 'blocked' : 'loaded'));
              }}
              onError={() => {
                setEmbedStatus('blocked');
              }}
              className={`block border-0 origin-top-left transition-transform duration-150 bg-white ${frameBox.cssScaleClass}`}
              allow="fullscreen; autoplay"
              sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      </div>

      {!isFullscreen && !isBlocked && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            Khung hiện tại: <strong className="font-mono text-ink">{frameBox.width}×{frameBox.height}</strong> · Nếu trang web chặn hiển thị nhúng hoặc tải không lên, bạn có thể mở trực tiếp trên tab mới.
          </span>
          <a
            href={game.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onOpenExternal}
            className="inline-flex items-center gap-1 font-semibold text-accent hover:text-accent-hover whitespace-nowrap"
          >
            Mở {game.sourceLabel || 'trang game'}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
