import {useEffect, useMemo, useRef, useState} from 'react';
import {ExternalLink, Play, Search, Shuffle, Square, Volume2, VolumeX, X} from 'lucide-react';
import {
  SOUND_CATEGORIES,
  SOUND_CREDITS,
  SOUND_LIBRARY_ENTRIES,
  type SoundCategoryKey,
  type SoundCreditId,
  type SoundEntry,
} from '../data/soundLibrary';
import {
  playSpecificAsmrSample,
  preloadAsmrAudio,
  stopSoundLibraryPreview,
} from '../lib/asmrAudio';
import {previewBgmTheme, stopGameBgm} from '../lib/bgm';
import {playComboNote, playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

const CREDIT_LIST = Object.values(SOUND_CREDITS);

export function SoundLibraryGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [selectedCategory, setSelectedCategory] = useState<SoundCategoryKey>('all');
  const [selectedCredit, setSelectedCredit] = useState<SoundCreditId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [activeLoopId, setActiveLoopId] = useState<string | null>(null);
  const [lastPlayedId, setLastPlayedId] = useState<string | null>(null);
  const [playCount, setPlayCount] = useState(0);

  const startedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const comboStepRef = useRef(0);

  useEffect(() => {
    preloadAsmrAudio();
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      stopSoundLibraryPreview();
      stopGameBgm();
    };
  }, []);

  useEffect(() => {
    if (muted) {
      stopSoundLibraryPreview();
      stopGameBgm();
      setActiveLoopId(null);
    }
  }, [muted]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {all: SOUND_LIBRARY_ENTRIES.length};
    for (const entry of SOUND_LIBRARY_ENTRIES) {
      counts[entry.category] = (counts[entry.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SOUND_LIBRARY_ENTRIES.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (selectedCredit !== 'all' && entry.creditId !== selectedCredit) return false;
      if (!q) return true;
      const credit = SOUND_CREDITS[entry.creditId];
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.codeLabel.toLowerCase().includes(q) ||
        entry.categoryLabel.toLowerCase().includes(q) ||
        credit.label.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, selectedCredit]);

  const handleStopAll = () => {
    stopSoundLibraryPreview();
    stopGameBgm();
    setActiveLoopId(null);
    setLastPlayedId(null);
  };

  const handlePlayEntry = async (entry: SoundEntry) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }

    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }

    if (entry.kind === 'ambient') {
      stopGameBgm();
      const started = await playSpecificAsmrSample(entry.sampleKey, muted);
      setActiveLoopId(started ? entry.id : null);
      if (started) {
        setLastPlayedId(entry.id);
        const nextCount = playCount + 1;
        setPlayCount(nextCount);
        onScore(nextCount, 'higher');
      }
      return;
    }

    if (entry.kind === 'bgm') {
      stopSoundLibraryPreview();
      const started = previewBgmTheme(entry.bgmTheme, muted);
      setActiveLoopId(started ? entry.id : null);
      if (started) {
        setLastPlayedId(entry.id);
        const nextCount = playCount + 1;
        setPlayCount(nextCount);
        onScore(nextCount, 'higher');
      }
      return;
    }

    if (entry.kind === 'asmr') {
      if (activeLoopId?.startsWith('mp3-amb')) {
        stopSoundLibraryPreview();
        setActiveLoopId(null);
      }
      await playSpecificAsmrSample(entry.sampleKey, muted);
    } else if (entry.kind === 'sfx') {
      if (entry.sfxEffect === 'combo-note') {
        playComboNote(comboStepRef.current, muted);
        comboStepRef.current = (comboStepRef.current + 1) % 11;
      } else {
        playSound(entry.sfxEffect, muted);
      }
    }

    setLastPlayedId(entry.id);
    flashTimerRef.current = window.setTimeout(() => {
      setLastPlayedId((cur) => (cur === entry.id ? null : cur));
    }, 900);

    const nextCount = playCount + 1;
    setPlayCount(nextCount);
    onScore(nextCount, 'higher');
  };

  const handlePlayRandom = () => {
    const pool = filteredEntries.length > 0 ? filteredEntries : SOUND_LIBRARY_ENTRIES;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      void handlePlayEntry(pick);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-5">
      {/* Top summary & quick actions bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-hairline">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
          <span className="font-semibold text-ink tabular-nums">
            {SOUND_LIBRARY_ENTRIES.length} âm thanh trong kho
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Đang hiển thị {filteredEntries.length}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Đã phát phiên này: {playCount}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePlayRandom}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold bg-accent text-white hover:opacity-90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            Phát ngẫu nhiên
          </button>

          {activeLoopId && (
            <button
              type="button"
              onClick={handleStopAll}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border border-hairline bg-surface text-ink hover:bg-surface-muted transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              Dừng âm đang lặp
            </button>
          )}
        </div>
      </div>

      {muted && (
        <div
          role="status"
          className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-hairline bg-surface-muted text-sm text-ink"
        >
          <VolumeX className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          <span>Âm thanh chung của trang đang tắt — hãy bật lại nút loa ở thanh điều khiển phía trên để nghe tiếng.</span>
        </div>
      )}

      {/* Search + Credit filter */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên âm thanh, tệp .mp3 hoặc nguồn credit..."
            aria-label="Tìm kiếm âm thanh trong kho"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa từ khóa tìm âm thanh"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo nguồn thư viện">
          <button
            type="button"
            onClick={() => setSelectedCredit('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCredit === 'all'
                ? 'bg-ink text-surface border-ink'
                : 'bg-surface border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            Mọi nguồn
          </button>
          {CREDIT_LIST.map((credit) => (
            <button
              key={credit.id}
              type="button"
              onClick={() => setSelectedCredit(credit.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCredit === credit.id
                  ? 'bg-ink text-surface border-ink'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              {credit.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-surface-muted border border-hairline"
        role="tablist"
        aria-label="Phân loại âm thanh"
      >
        {SOUND_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.key;
          const count = categoryCounts[cat.key] ?? 0;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                active
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Sound cards grid */}
      {filteredEntries.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl border border-hairline bg-surface">
          <p className="text-sm font-semibold text-ink">Không tìm thấy âm thanh phù hợp.</p>
          <p className="text-xs text-ink-muted mt-1">
            Thử xóa bộ lọc hoặc tìm bằng tên khác (ví dụ: phím cơ, mưa, mèo, click, bgm).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredEntries.map((entry) => {
            const credit = SOUND_CREDITS[entry.creditId];
            const isLooping = activeLoopId === entry.id;
            const isJustPlayed = lastPlayedId === entry.id;
            const isHighlighted = isLooping || isJustPlayed;

            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                  isHighlighted
                    ? 'border-accent bg-surface-muted'
                    : 'border-hairline bg-surface hover:border-ink/25'
                }`}
              >
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <h3 className="text-sm font-semibold text-ink leading-snug truncate" title={entry.name}>
                    {entry.name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted truncate">
                    <span className="truncate">{entry.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono truncate">{entry.codeLabel}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted truncate">
                    <span>Credit:</span>
                    {credit.url ? (
                      <a
                        href={credit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-ink underline underline-offset-2 hover:text-accent transition-colors truncate"
                      >
                        <span className="truncate">{credit.label}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="font-medium text-ink truncate">{credit.label}</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{credit.license}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handlePlayEntry(entry);
                  }}
                  aria-label={`${isLooping ? 'Dừng' : 'Phát'} ${entry.name}`}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition active:scale-95 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
                    isLooping
                      ? 'bg-accent text-white'
                      : isJustPlayed
                        ? 'bg-ink text-surface'
                        : 'border border-hairline bg-surface-muted text-ink hover:bg-ink hover:text-surface hover:border-ink'
                  }`}
                >
                  {isLooping ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      Dừng
                    </>
                  ) : isJustPlayed ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Đang phát
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      Phát
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Library credits footer card */}
      <div className="pt-4 border-t border-hairline text-xs text-ink-muted flex flex-col gap-1.5">
        <p className="font-semibold text-ink">Nguồn thư viện âm thanh & giấy phép mở</p>
        <p className="leading-relaxed">
          Toàn bộ {SOUND_LIBRARY_ENTRIES.length} âm thanh bao gồm 96 tệp thu âm thực CC0 / CC BY 4.0 / MIT từ{' '}
          <a
            href={SOUND_CREDITS.rezsfx.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink underline underline-offset-2 hover:text-accent"
          >
            Rez SFX
          </a>
          ,{' '}
          <a
            href={SOUND_CREDITS['free-sfx'].url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink underline underline-offset-2 hover:text-accent"
          >
            free-sfx-library
          </a>
          ,{' '}
          <a
            href={SOUND_CREDITS.mechvibes.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink underline underline-offset-2 hover:text-accent"
          >
            Mechvibes
          </a>{' '}
          và{' '}
          <a
            href={SOUND_CREDITS.moodist.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink underline underline-offset-2 hover:text-accent"
          >
            Moodist
          </a>
          , cùng 18 hiệu ứng và 8 bản nhạc nền Web Audio nội bộ của Game Vô Tri.
        </p>
      </div>
    </div>
  );
}
