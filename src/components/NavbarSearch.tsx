import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {ArrowRight, Search, Tag, X} from 'lucide-react';
import {GAME_TAG_SUGGESTIONS} from '../data/gameTags';
import type {GameMeta} from '../types';
import {
  compactIdText,
  computeSearchMatchScore,
  getMatchedTags,
  normalizeSearchText,
  SEARCH_SIMILARITY_THRESHOLD,
} from '../utils/search';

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
  const trimmed = query.trim();
  if (!trimmed) return [];
  const normQ = normalizeSearchText(trimmed);
  const compactQ = normQ.replace(/\s+/g, '');
  const idQ = compactIdText(trimmed);
  const idLooksLikeCode = idQ.length > 0 && (/\d/.test(idQ) || idQ.length >= 5);

  const scored: Array<{game: GameMeta; rank: number; score: number}> = [];
  for (const game of games) {
    const fields = getSearchFields(game);
    const score = computeSearchMatchScore(trimmed, fields);
    if (score < SEARCH_SIMILARITY_THRESHOLD) continue;

    const normId = compactIdText(game.id);
    const normTitle = normalizeSearchText(game.title);
    const titleScore = computeSearchMatchScore(trimmed, [game.title]);
    const descScore = computeSearchMatchScore(trimmed, [game.description]);
    const matchedTags = getMatchedTags(trimmed, game.tags);

    let rank = 9;
    if (idQ && normId === idQ) rank = 0;
    else if (idQ && normId.startsWith(idQ) && (!/\s/.test(normQ) || idLooksLikeCode)) rank = 1;
    else if (idLooksLikeCode && normId.includes(idQ)) rank = 2;
    else if (normTitle === normQ) rank = 3;
    else if (normTitle.startsWith(normQ)) rank = 4;
    else if (
      normTitle.includes(normQ) ||
      (compactQ.length >= 5 && normTitle.replace(/\s+/g, '').includes(compactQ))
    ) {
      rank = 5;
    } else if (titleScore >= SEARCH_SIMILARITY_THRESHOLD) {
      rank = 6;
    } else if (descScore >= SEARCH_SIMILARITY_THRESHOLD) {
      rank = 7;
    } else if (matchedTags.length > 0) {
      rank = 8;
    }

    const relevance = Math.max(score, titleScore, descScore);
    scored.push({game, rank, score: relevance});
  }

  scored.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.score - a.score ||
      a.game.title.localeCompare(b.game.title, 'vi'),
  );
  return scored.map((entry) => entry.game);
}

export function NavbarSearch({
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

  const trimmed = value.trim();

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
    if (!trimmed) return GAME_TAG_SUGGESTIONS.slice(0, 10);
    const matched = getMatchedTags(trimmed, allAvailableTags);
    return matched.slice(0, 8);
  }, [trimmed, allAvailableTags]);

  const matchedGames = useMemo(() => rankSearchResults(games, trimmed), [games, trimmed]);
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
    onSubmitSearch(value);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} role="search" aria-label="Tìm kiếm nhanh trên thanh điều hướng">
        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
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
          className={`w-full pl-8 ${value ? 'pr-14' : 'pr-9'} py-1.5 text-sm rounded-lg border border-hairline bg-surface text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/35`}
        />
        {value ? (
          <button
            type="button"
            onClick={() => {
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
                  Không có trò chơi khớp "{trimmed}". Thử không dấu hoặc nhập mã ID như <code className="font-mono text-ink">vn02</code>, <code className="font-mono text-ink">m007</code>.
                </div>
              ) : (
              <div className="py-1.5">
                <p className="px-3 py-1 text-[11px] font-semibold text-ink-muted uppercase tracking-wider">
                  Kết quả nhanh ({matchedGames.length})
                </p>
                {topSuggestions.map((game) => {
                  const matchedTag = getMatchedTags(trimmed, game.tags)[0];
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
}
