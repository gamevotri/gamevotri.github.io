import {ArrowRight, Search, Tag, X} from 'lucide-react';
import {memo, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {GAME_TAG_SUGGESTIONS} from '../data/gameTags';
import type {GameMeta} from '../types';
import {getMatchedTags, prepareSearchQuery} from '../utils/search';
import {rankSearchResults} from './NavbarSearch';

interface MobileSearchSheetProps {
  open: boolean;
  games: readonly GameMeta[];
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmitSearch: (query: string) => void;
  onSelectGame: (gameId: string) => void;
  onSelectTag: (tag: string) => void;
}

export const MobileSearchSheet = memo(function MobileSearchSheet({
  open,
  games,
  value,
  onChange,
  onClose,
  onSubmitSearch,
  onSelectGame,
  onSelectTag,
}: MobileSearchSheetProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
  }, [value]);

  useEffect(() => {
    if (!open || draftValue === value) return;
    const timer = window.setTimeout(() => {
      onChange(draftValue);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, draftValue, value, onChange]);

  const trimmed = draftValue.trim();
  const deferredQuery = useDeferredValue(trimmed);
  const deferredPreparedQuery = useMemo(
    () => (open && deferredQuery ? prepareSearchQuery(deferredQuery) : undefined),
    [open, deferredQuery],
  );

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const allAvailableTags = useMemo(() => {
    if (!open) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    const add = (tag: string) => {
      const k = tag.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      list.push(tag);
    };
    for (const tag of GAME_TAG_SUGGESTIONS) add(tag);
    for (const game of games) {
      for (const tag of game.tags ?? []) add(tag);
    }
    return list;
  }, [open, games]);

  const suggestedTags = useMemo(() => {
    if (!open) return [];
    if (!deferredQuery) return GAME_TAG_SUGGESTIONS.slice(0, 12);
    return getMatchedTags(deferredQuery, allAvailableTags, deferredPreparedQuery).slice(0, 8);
  }, [open, deferredQuery, allAvailableTags, deferredPreparedQuery]);

  const matchedGames = useMemo(() => {
    if (!open || !deferredQuery) return [];
    return rankSearchResults(games, deferredQuery);
  }, [open, games, deferredQuery]);

  const topSuggestions = useMemo(() => matchedGames.slice(0, 8), [matchedGames]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onChange(draftValue);
    onClose();
    onSubmitSearch(draftValue);
  };

  return (
    <div
      className="lg:hidden fixed inset-0 z-50 flex flex-col bg-paper text-ink"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm trò chơi trên điện thoại"
    >
      {/* Top Search Header */}
      <div className="px-4 py-3 border-b border-hairline bg-surface flex items-center gap-2 shrink-0">
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Tìm kiếm trên điện thoại"
          className="relative flex-1 min-w-0"
        >
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            value={draftValue}
            onChange={(e) => setDraftValue(e.target.value)}
            placeholder="Tìm tên game, không dấu, ID, tag..."
            aria-label="Từ khóa tìm kiếm trò chơi"
            className="w-full h-11 pl-9 pr-10 text-sm rounded-xl border border-hairline bg-paper text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          {draftValue && (
            <button
              type="button"
              onClick={() => {
                setDraftValue('');
                onChange('');
                inputRef.current?.focus();
              }}
              aria-label="Xóa từ khóa"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
        <button
          type="button"
          onClick={() => {
            if (draftValue !== value) onChange(draftValue);
            onClose();
          }}
          className="min-h-[44px] px-3 text-sm font-semibold text-ink-muted hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          Đóng
        </button>
      </div>

      {/* Scrollable Results */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        {suggestedTags.length > 0 && (
          <section className="space-y-2.5">
            <p className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-accent" />
              <span>{trimmed ? 'Tag phù hợp' : 'Chủ đề phổ biến'}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTag(tag);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:border-accent/50 hover:text-accent text-xs font-medium text-ink transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </section>
        )}

        {trimmed && (
          <section className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted tabular-nums">
              {topSuggestions.length > 0
                ? `Kết quả nhanh (${matchedGames.length})`
                : 'Không có trò khớp trực tiếp'}
            </p>

            {topSuggestions.length === 0 ? (
              <div className="p-5 rounded-2xl border border-hairline bg-surface text-center text-xs text-ink-muted">
                Không có trò chơi khớp "{deferredQuery || trimmed}". Thử gõ không dấu hoặc mã ID như{' '}
                <code className="font-mono text-ink">vn02</code>,{' '}
                <code className="font-mono text-ink">m007</code>.
              </div>
            ) : (
              <div className="divide-y divide-hairline rounded-2xl border border-hairline bg-surface overflow-hidden">
                {topSuggestions.map((game) => {
                  const matchedTag = deferredQuery
                    ? getMatchedTags(deferredQuery, game.tags, deferredPreparedQuery)[0]
                    : undefined;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectGame(game.id);
                      }}
                      className="w-full min-h-[56px] px-4 py-2.5 text-left hover:bg-paper transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{game.title}</p>
                        <p className="text-xs text-ink-muted truncate mt-0.5">
                          <span className="font-mono">{game.id}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{game.categoryLabel}</span>
                          {matchedTag ? ` · ${matchedTag}` : ''}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onChange(trimmed);
                onClose();
                onSubmitSearch(trimmed);
              }}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-ink hover:opacity-90 text-paper text-sm font-semibold flex items-center justify-between cursor-pointer transition-opacity"
            >
              <span>
                {matchedGames.length > 0
                  ? `Xem tất cả ${matchedGames.length} kết quả`
                  : `Tìm kiếm "${trimmed}"`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        )}
      </div>
    </div>
  );
});
