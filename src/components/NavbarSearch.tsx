import {memo, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {ArrowRight, Search, Tag, X} from 'lucide-react';
import {GAME_TAG_SUGGESTIONS} from '../data/gameTags';
import type {GameMeta} from '../types';
import {getMatchedTags, prepareSearchQuery, rankGamesBySearchQuery} from '../utils/search';

interface NavbarSearchProps {
  games: readonly GameMeta[];
  value: string;
  onChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  onSelectGame: (gameId: string) => void;
  onSelectTag: (tag: string) => void;
  className?: string;
}

export function getSearchFields(game: GameMeta): string[] {
  return [
    game.id,
    game.title,
    game.description,
    game.categoryLabel,
    game.sourceLabel ?? '',
    ...(game.tags ?? []),
  ];
}

export function rankSearchResults(games: readonly GameMeta[], query: string): GameMeta[] {
  return rankGamesBySearchQuery(games, query);
}

export const NavbarSearch = memo(function NavbarSearch({
  games,
  value,
  onChange,
  onSubmitSearch,
  onSelectGame,
  onSelectTag,
  className = '',
}: NavbarSearchProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
  }, [value]);

  // Sync draftValue up to parent only after typing settles so App never re-renders mid-keystroke.
  useEffect(() => {
    if (draftValue === value) return;
    const timer = window.setTimeout(() => {
      onChange(draftValue);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [draftValue, value, onChange]);

  const trimmed = draftValue.trim();
  const deferredQuery = useDeferredValue(trimmed);
  const deferredPreparedQuery = useMemo(
    () => (open && deferredQuery ? prepareSearchQuery(deferredQuery) : undefined),
    [open, deferredQuery],
  );

  const allAvailableTags = useMemo(() => {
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
  }, [games]);

  const suggestedTags = useMemo(() => {
    if (!open) return [];
    if (!deferredQuery) return GAME_TAG_SUGGESTIONS.slice(0, 10);
    const matched = getMatchedTags(deferredQuery, allAvailableTags, deferredPreparedQuery);
    return matched.slice(0, 8);
  }, [open, deferredQuery, allAvailableTags, deferredPreparedQuery]);

  const matchedGames = useMemo(() => {
    if (!open || !deferredQuery) return [];
    return rankSearchResults(games, deferredQuery);
  }, [open, games, deferredQuery]);

  const topSuggestions = useMemo(() => matchedGames.slice(0, 6), [matchedGames]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOpen(false);
    inputRef.current?.blur();
    onChange(draftValue);
    onSubmitSearch(draftValue);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} role="search" aria-label="Tìm kiếm nhanh trên thanh điều hướng">
        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={draftValue}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setDraftValue(e.target.value);
            if (!open) setOpen(true);
          }}
          onBlur={() => {
            if (draftValue !== value) onChange(draftValue);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Tìm kiếm trò chơi"
          aria-label="Tìm kiếm trò chơi"
          aria-expanded={open}
          aria-autocomplete="list"
          className={`w-full pl-8 ${draftValue ? 'pr-14' : 'pr-9'} py-1.5 text-sm rounded-lg border border-hairline bg-surface text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/35`}
        />
        {draftValue ? (
          <button
            type="button"
            onClick={() => {
              setDraftValue('');
              onChange('');
              inputRef.current?.focus();
            }}
            aria-label="Xóa từ khóa thanh tìm kiếm"
            className="absolute right-8 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : null}
        <button
          type="submit"
          aria-label="Tìm kiếm"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-ink-muted hover:text-accent hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      {open && (trimmed || suggestedTags.length > 0) && (
        <div
          role="region"
          aria-label="Gợi ý tìm kiếm"
          className="absolute left-0 right-0 md:left-auto md:right-0 mt-2 w-full md:w-[390px] rounded-xl border border-hairline bg-surface shadow-xl z-50 overflow-hidden"
        >
          <div className="max-h-[72vh] overflow-y-auto custom-scrollbar divide-y divide-hairline">
            {suggestedTags.length > 0 && (
              <div className="p-3 space-y-2">
                {trimmed && (
                  <p className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="w-3 h-3 text-accent" />
                    <span>Tag phù hợp</span>
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {suggestedTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectTag(tag);
                      }}
                      className="px-2.5 py-1 rounded-md border border-hairline bg-paper hover:border-accent/50 hover:text-accent text-xs font-medium text-ink transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {trimmed &&
              (topSuggestions.length === 0 ? (
                <div className="p-4 text-center text-xs text-ink-muted">
                  Không có trò chơi khớp "{deferredQuery || trimmed}". Thử không dấu hoặc nhập mã ID như <code className="font-mono text-ink">vn02</code>, <code className="font-mono text-ink">m007</code>.
                </div>
              ) : (
              <div className="py-1.5">
                <p className="px-3 py-1 text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
                  Kết quả nhanh ({matchedGames.length})
                </p>
                {topSuggestions.map((game) => {
                  const matchedTag = deferredQuery
                    ? getMatchedTags(deferredQuery, game.tags, deferredPreparedQuery)[0]
                    : undefined;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectGame(game.id);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-paper transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{game.title}</p>
                        <p className="text-[11px] text-ink-muted truncate flex items-center gap-1.5">
                          <code className="font-mono text-[10px] px-1 py-0.5 rounded bg-surface-muted text-ink">
                            {game.id}
                          </code>
                          <span>·</span>
                          <span>{game.categoryLabel}</span>
                        </p>
                      </div>
                      {matchedTag && (
                        <span className="shrink-0 px-2 py-0.5 rounded bg-[#fdece8] text-accent text-[10px] font-semibold whitespace-nowrap">
                          {matchedTag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              ))}

            {trimmed && (
              <div className="p-2 bg-paper/70">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onChange(trimmed);
                    onSubmitSearch(trimmed);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold flex items-center justify-between cursor-pointer transition-opacity"
                >
                  <span>
                    {matchedGames.length > 0
                      ? `Xem tất cả ${matchedGames.length} kết quả tìm kiếm`
                      : `Mở trang tìm kiếm cho "${trimmed}"`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
