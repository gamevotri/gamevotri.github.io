import {Flame, Play, RefreshCw, ThumbsUp, Trophy} from 'lucide-react';
import {GameCoverMedia} from './GameIllustrations';
import type {GameMeta, GameStatEntry, RankingMode} from '../types';
import {formatCompactCount} from '../utils/gameRanking';
import {buildAppUrl} from '../utils/siteRoutes';

interface LeaderboardEntry {
  game: GameMeta;
  stat: GameStatEntry;
  rank: number;
}

interface FeaturedLeaderboardProps {
  entries: LeaderboardEntry[];
  mode: RankingMode;
  baseUrl?: string;
  compact?: boolean;
  likedGames: string[];
  loading: boolean;
  pendingLikes: Record<string, boolean>;
  onModeChange: (mode: RankingMode) => void;
  onRefresh: () => void;
  onPlayGame: (gameId: string) => void;
  onToggleLike: (gameId: string) => void;
}

const RANKING_TABS: Array<{id: RankingMode; label: string}> = [
  {id: 'score', label: 'Tổng hợp'},
  {id: 'plays', label: 'Chơi nhiều'},
  {id: 'likes', label: 'Thích nhiều'},
];

function getRankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-accent text-white';
  if (rank === 2) return 'bg-ink text-paper';
  if (rank === 3) return 'bg-[#0f766e] text-white';
  return 'bg-surface-muted text-ink-muted';
}

export function FeaturedLeaderboard({
  entries,
  mode,
  baseUrl = '/',
  compact = false,
  likedGames,
  loading,
  pendingLikes,
  onModeChange,
  onRefresh,
  onPlayGame,
  onToggleLike,
}: FeaturedLeaderboardProps) {
  if (compact) {
    return (
      <section
        aria-labelledby="home-leaderboard-heading"
        className="w-full rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 flex flex-col"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-hairline mb-2">
          <div className="min-w-0 flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-accent/12 text-accent flex items-center justify-center shrink-0">
              <Trophy className="w-3.5 h-3.5" />
            </span>
            <h2
              id="home-leaderboard-heading"
              className="font-display text-sm sm:text-base font-bold text-ink truncate"
            >
              Bảng xếp hạng
            </h2>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Làm mới bảng xếp hạng"
            title="Làm mới bảng xếp hạng"
            className="w-8 h-8 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-surface-muted rounded-lg mb-2.5">
          {RANKING_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onModeChange(tab.id)}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-ink text-paper shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading && entries.length === 0 ? (
          <div className="py-10 text-center text-xs text-ink-muted">
            Đang tải bảng xếp hạng...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-8 px-3 text-center rounded-xl border border-dashed border-hairline bg-paper/60">
            <Flame className="w-6 h-6 text-accent/70 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-ink mb-0.5">
              Chưa có lượt chơi xếp hạng
            </p>
            <p className="text-[11px] text-ink-muted">
              Chơi thử hoặc Like game để đưa lên top.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-hairline">
            {entries.map(({game, stat, rank}) => {
              const liked = likedGames.includes(game.id);
              const busy = Boolean(pendingLikes[game.id]);
              return (
                <li
                  key={game.id}
                  className="flex items-center gap-2.5 py-2 first:pt-0.5 last:pb-0.5"
                >
                  <span
                    className={`w-6 h-6 rounded-md font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(rank)}`}
                    aria-label={`Hạng ${rank}`}
                  >
                    {rank}
                  </span>

                  <a
                    href={buildAppUrl(`/${game.id}`, baseUrl)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                        e.preventDefault();
                        onPlayGame(game.id);
                      }
                    }}
                    className="w-11 h-8 rounded-md overflow-hidden border border-hairline shrink-0 cursor-pointer block"
                    style={{backgroundColor: game.bgTone}}
                    aria-label={`Chơi ${game.title}`}
                  >
                    <GameCoverMedia
                      gameId={game.id}
                      coverImage={game.coverImage}
                      title={game.title}
                      className="w-full h-full object-cover"
                    />
                  </a>

                  <div className="min-w-0 flex-1">
                    <a
                      href={buildAppUrl(`/${game.id}`, baseUrl)}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          onPlayGame(game.id);
                        }
                      }}
                      className="font-display text-xs sm:text-[13px] font-bold text-ink hover:text-accent transition-colors truncate block"
                    >
                      {game.title}
                    </a>
                    <div className="flex items-center gap-1.5 text-[11px] text-ink-muted tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <Play className="w-2.5 h-2.5" />
                        {formatCompactCount(stat.plays)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-ink/85">
                        {formatCompactCount(stat.score)}đ
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleLike(game.id)}
                    disabled={busy}
                    aria-pressed={liked}
                    aria-label={liked ? `Bỏ like ${game.title}` : `Like ${game.title}`}
                    className={`min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
                      liked
                        ? 'border-accent/40 bg-accent/12 text-accent'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <ThumbsUp className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{formatCompactCount(stat.likes)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="featured-leaderboard-heading"
      className="rounded-2xl border border-hairline bg-surface p-4 sm:p-7 mb-8 sm:mb-12"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 sm:pb-5 border-b border-hairline mb-4 sm:mb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-1.5">
            <Trophy className="w-3.5 h-3.5" />
            <span>Bảng xếp hạng cộng đồng</span>
          </p>
          <h2
            id="featured-leaderboard-heading"
            className="font-display text-xl sm:text-3xl font-bold text-ink tracking-tight"
          >
            Top trò chơi được yêu thích nhất
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Điểm xếp hạng = Lượt chơi + (Lượt thích × 3). Tự động cập nhật theo dữ liệu người chơi thực.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg overflow-x-auto no-scrollbar max-w-full">
            {RANKING_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onModeChange(tab.id)}
                  className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Làm mới bảng xếp hạng"
            title="Làm mới bảng xếp hạng"
            className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-muted">
          Đang tải bảng xếp hạng...
        </div>
      ) : entries.length === 0 ? (
        <div className="py-10 px-4 text-center rounded-xl border border-dashed border-hairline bg-paper/60">
          <Flame className="w-8 h-8 text-accent/70 mx-auto mb-2.5" />
          <p className="font-display text-base font-bold text-ink mb-1">
            Bảng xếp hạng đang chờ những lượt chơi đầu tiên
          </p>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            Chơi thử bất kỳ trò nào hoặc bấm nút Like trên thẻ game để đưa trò chơi yêu thích của bạn lên top.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-hairline">
          {entries.map(({game, stat, rank}) => {
            const liked = likedGames.includes(game.id);
            const busy = Boolean(pendingLikes[game.id]);
            return (
              <li
                key={game.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 py-3 sm:py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(rank)}`}
                    aria-label={`Hạng ${rank}`}
                  >
                    {rank}
                  </span>

                  <a
                    href={buildAppUrl(`/${game.id}`, baseUrl)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                        e.preventDefault();
                        onPlayGame(game.id);
                      }
                    }}
                    className="w-16 h-11 rounded-lg overflow-hidden border border-hairline shrink-0 cursor-pointer block"
                    style={{backgroundColor: game.bgTone}}
                    aria-label={`Chơi ${game.title}`}
                  >
                    <GameCoverMedia
                      gameId={game.id}
                      coverImage={game.coverImage}
                      title={game.title}
                      className="w-full h-full object-cover"
                    />
                  </a>

                  <div className="min-w-0 flex-1">
                    <a
                      href={buildAppUrl(`/${game.id}`, baseUrl)}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          onPlayGame(game.id);
                        }
                      }}
                      className="font-display text-sm sm:text-base font-bold text-ink hover:text-accent transition-colors text-left truncate block max-w-full cursor-pointer"
                    >
                      {game.title}
                    </a>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                      <span>{game.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Play className="w-3 h-3" />
                        {formatCompactCount(stat.plays)} lượt chơi
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {formatCompactCount(stat.score)} điểm
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 sm:shrink-0 pl-0">
                  <button
                    type="button"
                    onClick={() => onToggleLike(game.id)}
                    disabled={busy}
                    aria-pressed={liked}
                    aria-label={liked ? `Bỏ like ${game.title}` : `Like ${game.title}`}
                    className={`min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                      liked
                        ? 'border-accent/40 bg-accent/12 text-accent'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{formatCompactCount(stat.likes)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPlayGame(game.id)}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 sm:px-3.5 py-1.5 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <span>Chơi ngay</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
