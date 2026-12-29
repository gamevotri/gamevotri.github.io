import {useCallback, useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {
  Brain,
  Dices,
  Disc3,
  ExternalLink,
  Flag,
  Gamepad2,
  GraduationCap,
  Headphones,
  Heart,
  LayoutGrid,
  Search,
  Settings,
  Shuffle,
  Smile,
  Sparkles,
  ThumbsUp,
  Trophy,
  Users,
  UsersRound,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {BrandLogo} from './components/BrandLogo';
import {CustomCursor} from './components/CustomCursor';
import {FeaturedLeaderboard} from './components/FeaturedLeaderboard';
import {FestiveEffectsOverlay} from './components/FestiveEffectsOverlay';
import {GameCoverMedia} from './components/GameIllustrations';
import {GameStage} from './components/GameStage';
import {HiddenGameListPage} from './components/HiddenGameListPage';
import {MobileBottomNav} from './components/MobileBottomNav';
import {MobileSearchSheet} from './components/MobileSearchSheet';
import {NavbarSearch, rankSearchResults} from './components/NavbarSearch';
import {SettingsModal} from './components/SettingsModal';
import {SiteInfoPage} from './components/SiteInfoPage';
import {SitemapPage} from './components/SitemapPage';
import {ToolsHubPage} from './components/ToolsHubPage';
import {TournamentView} from './components/TournamentView';
import {UpdateNoticeBanner} from './components/UpdateNoticeBanner';
import {CLASSROOM_GAMES, CLASSROOM_GROUPS} from './data/externalClassroomGames';
import {GAME_TAG_SUGGESTIONS} from './data/gameTags';
import {formatScore, GAMES} from './data/games';
import {testFirestoreConnection} from './lib/firebase';
import {
  fetchAllGameStatsPaginated,
  fetchSingleGameStat,
  fetchTopGameStats,
  recordGlobalPlay,
  toggleGlobalLike,
} from './lib/gameStats';
import {loadProgress, resetProgress, saveProgress} from './lib/storage';
import type {GameProgress} from './lib/storage';
import type {ClassroomGroupId, FilterKey, GameMeta, GameStatEntry, RankingMode, SortKey} from './types';
import {buildLeaderboardEntries, computeRankingScore, formatCompactCount} from './utils/gameRanking';
import {
  clearDataBucket,
  clearProgressSection,
  removeFavoriteForGame,
  removeHighScoreForGame,
  type DataBucketKey,
  type ProgressSectionKey,
} from './utils/dataManager';
import {getRelatedGames} from './utils/relatedGames';
import {
  dismissUpdateVersion,
  fetchLatestBuildVersion,
  getCurrentBuildId,
  getDismissedUpdateVersion,
  reloadAppForUpdate,
  shouldNotifyAppUpdate,
} from './utils/appUpdate';
import {filterGamesBySearchQuery, getMatchedTags, prepareSearchQuery} from './utils/search';
import {
  applyUiSettingsToDocument,
  getGridColumnsClass,
  loadUiSettings,
  resetUiSettings,
  saveUiSettings,
  type UiSettings,
} from './utils/uiSettings';
import {resolveEffectiveHolidayTheme} from './utils/holidaySchedule';
import {
  APP_NAV_ROUTES,
  buildAppUrl,
  getAppRouteConfig,
  getDocumentTitleForAppPage,
  getDocumentTitleForGame,
  getDocumentTitleForPage,
  getRouteConfig,
  HIDDEN_GAME_LIST_TITLE,
  isHiddenGameListRoute,
  resolveAppPageFromLocation,
  resolveGameIdFromLocation,
  resolveRuntimeBaseUrl,
  resolveSitePageFromLocation,
  SITE_ROUTES,
  type AppPageId,
  type SitePageId,
} from './utils/siteRoutes';

const VALID_GAME_IDS = new Set(GAMES.map((g) => g.id));

const BASE_URL =
  typeof window !== 'undefined'
    ? resolveRuntimeBaseUrl(import.meta.env.BASE_URL || '/', window.location.pathname)
    : import.meta.env.BASE_URL || '/';

const CLASSROOM_GROUP_ICONS: Record<ClassroomGroupId, LucideIcon> = {
  'bai-hoc': GraduationCap,
  'dua-thu': Flag,
  'vong-quay': Disc3,
  'hoat-hinh': Sparkles,
  'tuong-tac': Gamepad2,
};

const FILTER_TABS: Array<{key: FilterKey; label: string; icon: LucideIcon}> = [
  {key: 'all', label: 'Tất cả', icon: LayoutGrid},
  {key: 'lop-hoc', label: 'Cho lớp học', icon: GraduationCap},
  {key: 'asmr', label: 'ASMR', icon: Headphones},
  {key: 'hai-nguoi', label: '2 người', icon: Users},
  {key: 'bon-nguoi', label: '4 người', icon: UsersRound},
  {key: 'vo-tri', label: 'Vô tri', icon: Smile},
  {key: 'phan-xa', label: 'Phản xạ', icon: Zap},
  {key: 'xep-hinh', label: 'Trí tuệ', icon: Brain},
  {key: 'may-rui', label: 'May rủi', icon: Dices},
  {key: 'favorites', label: 'Yêu thích', icon: Heart},
];

function shuffleGames<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [shuffledGames] = useState<GameMeta[]>(() => shuffleGames(GAMES));
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress());
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [navbarQuery, setNavbarQuery] = useState('');
  const [searchResultsQuery, setSearchResultsQuery] = useState<string | null>(null);
  const deferredSearchResultsQuery = useDeferredValue(searchResultsQuery);
  const [classroomUiMode, setClassroomUiMode] = useState<'classroom' | 'game'>('classroom');
  const [uiSettings, setUiSettings] = useState<UiSettings>(() => loadUiSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'ui' | 'data'>('ui');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(() => loadUiSettings().pageSize);
  const [activeGameId, setActiveGameId] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? resolveGameIdFromLocation(window.location.pathname, window.location.hash, BASE_URL, VALID_GAME_IDS)
      : null,
  );
  const [activeAppPage, setActiveAppPage] = useState<AppPageId>(() =>
    typeof window !== 'undefined'
      ? resolveAppPageFromLocation(window.location.pathname, window.location.hash, BASE_URL)
      : 'home',
  );
  const [activePage, setActivePage] = useState<SitePageId | null>(() =>
    typeof window !== 'undefined'
      ? resolveSitePageFromLocation(window.location.pathname, window.location.hash, BASE_URL)
      : null,
  );
  const [showHiddenGameList, setShowHiddenGameList] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isHiddenGameListRoute(window.location.pathname, window.location.hash, BASE_URL)
      : false,
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [globalStats, setGlobalStats] = useState<Record<string, GameStatEntry>>({});
  const [rankingMode, setRankingMode] = useState<RankingMode>('score');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({});
  const [availableUpdateVersion, setAvailableUpdateVersion] = useState<string | null>(null);
  const [isRefreshingForUpdate, setIsRefreshingForUpdate] = useState(false);
  const lastUpdateCheckAtRef = useRef(0);
  const recordedPlaySessionRef = useRef<string | null>(null);
  const lastListPageRef = useRef<AppPageId>('home');

  const activeGameMeta = activeGameId ? GAMES.find((g) => g.id === activeGameId) : undefined;
  const gridColumnsClass = useMemo(
    () => getGridColumnsClass(uiSettings.gridColumns),
    [uiSettings.gridColumns],
  );
  const pageSize = uiSettings.pageSize;

  const [holidayTick, setHolidayTick] = useState(0);
  useEffect(() => {
    applyUiSettingsToDocument(uiSettings);
    saveUiSettings(uiSettings);
  }, [uiSettings, holidayTick]);

  useEffect(() => {
    const refresh = () => setHolidayTick((v) => v + 1);
    const id = window.setInterval(refresh, 3_600_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const effectiveHolidayTheme = useMemo(
    () => resolveEffectiveHolidayTheme(uiSettings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uiSettings.holidayTheme, uiSettings.autoHolidayTheme, holidayTick],
  );

  useEffect(() => {
    document.title = activeGameMeta
      ? getDocumentTitleForGame(activeGameMeta.title)
      : showHiddenGameList
        ? HIDDEN_GAME_LIST_TITLE
        : activePage
          ? getDocumentTitleForPage(activePage)
          : searchResultsQuery !== null
            ? searchResultsQuery
              ? `Tìm kiếm: ${searchResultsQuery} — Game Vô Tri`
              : 'Tìm kiếm trò chơi — Game Vô Tri'
            : getDocumentTitleForAppPage(activeAppPage);
  }, [activeGameMeta, showHiddenGameList, activePage, activeAppPage, searchResultsQuery]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const existing = document.querySelector('meta[name="robots"]');
    if (showHiddenGameList) {
      if (existing) {
        existing.setAttribute('data-prev-content', existing.getAttribute('content') || '');
        existing.setAttribute('content', 'noindex, nofollow');
      } else {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow';
        meta.setAttribute('data-hidden-route-meta', 'true');
        document.head.appendChild(meta);
      }
      return () => {
        const el = document.querySelector('meta[name="robots"]');
        if (!el) return;
        if (el.getAttribute('data-hidden-route-meta') === 'true') {
          el.remove();
        } else if (el.hasAttribute('data-prev-content')) {
          const prev = el.getAttribute('data-prev-content') || '';
          el.removeAttribute('data-prev-content');
          if (prev) el.setAttribute('content', prev);
          else el.removeAttribute('content');
        }
      };
    }
    return undefined;
  }, [showHiddenGameList]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const currentBuildId = getCurrentBuildId();
    if (!currentBuildId) return undefined;

    let cancelled = false;

    const checkForUpdates = async (force = false) => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (!force && now - lastUpdateCheckAtRef.current < 20_000) return;
      lastUpdateCheckAtRef.current = now;

      const remoteVersion = await fetchLatestBuildVersion(BASE_URL);
      if (cancelled || !remoteVersion) return;

      const dismissed = getDismissedUpdateVersion();
      if (shouldNotifyAppUpdate(currentBuildId, remoteVersion, dismissed)) {
        setAvailableUpdateVersion(remoteVersion);
      }
    };

    const initialTimer = window.setTimeout(() => {
      void checkForUpdates(true);
    }, 12_000);

    const pollInterval = window.setInterval(() => {
      void checkForUpdates(false);
    }, 60_000);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates(false);
      }
    };

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, []);

  const handleRefreshForUpdate = useCallback(() => {
    setIsRefreshingForUpdate(true);
    void reloadAppForUpdate();
  }, []);

  const handleDismissUpdateNotice = useCallback(() => {
    if (availableUpdateVersion) {
      dismissUpdateVersion(availableUpdateVersion);
    }
    setAvailableUpdateVersion(null);
  }, [availableUpdateVersion]);

  useEffect(() => {
    const handlePopState = () => {
      const nextGameId = resolveGameIdFromLocation(
        window.location.pathname,
        window.location.hash,
        BASE_URL,
        VALID_GAME_IDS,
      );
      setActiveGameId(nextGameId);
      setActiveAppPage(
        resolveAppPageFromLocation(window.location.pathname, window.location.hash, BASE_URL),
      );
      setActivePage(
        resolveSitePageFromLocation(window.location.pathname, window.location.hash, BASE_URL),
      );
      setShowHiddenGameList(
        isHiddenGameListRoute(window.location.pathname, window.location.hash, BASE_URL),
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updateProgress = useCallback((updater: (prev: GameProgress) => GameProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleScore = useCallback(
    (gameId: string, score: number, direction: 'higher' | 'lower' = 'higher') => {
      if (score <= 0) return;
      updateProgress((prev) => {
        const current = prev.highScores[gameId];
        const isBetter =
          current === undefined ||
          current <= 0 ||
          (direction === 'higher' ? score > current : score < current);
        if (!isBetter) return prev;
        return {
          ...prev,
          highScores: {...prev.highScores, [gameId]: score},
        };
      });
    },
    [updateProgress],
  );

  const refreshGlobalStats = useCallback(async (mode: RankingMode) => {
    setLeaderboardLoading(true);
    try {
      const next = await fetchTopGameStats(mode, 50);
      setGlobalStats((prev) => ({...prev, ...next}));
    } catch {
      // Keep local optimistic state if Firestore is temporarily unreachable
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    let cancelled = false;
    setLeaderboardLoading(true);
    void fetchAllGameStatsPaginated()
      .then((all) => {
        if (!cancelled) {
          setGlobalStats((prev) => ({...prev, ...all}));
        }
      })
      .catch(() => {
        // Fallback to top 50 if paginated load fails
        if (!cancelled) {
          void refreshGlobalStats('score');
        }
      })
      .finally(() => {
        if (!cancelled) setLeaderboardLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshGlobalStats]);

  useEffect(() => {
    if (!activeGameId) return;
    let cancelled = false;
    void fetchSingleGameStat(activeGameId)
      .then((entry) => {
        if (!cancelled && entry) {
          setGlobalStats((prev) => ({...prev, [entry.gameId]: entry}));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeGameId]);

  useEffect(() => {
    if (activeAppPage === 'home' && !activePage) {
      void refreshGlobalStats(rankingMode);
    }
  }, [activeAppPage, activePage, rankingMode, refreshGlobalStats]);

  const handlePlayStart = useCallback(
    (gameId: string) => {
      if (recordedPlaySessionRef.current === gameId) return;
      recordedPlaySessionRef.current = gameId;

      updateProgress((prev) => ({
        ...prev,
        playCounts: {
          ...prev.playCounts,
          [gameId]: (prev.playCounts[gameId] || 0) + 1,
        },
      }));

      setGlobalStats((prev) => {
        const existing = prev[gameId] ?? {gameId, plays: 0, likes: 0, score: 0};
        const plays = existing.plays + 1;
        return {
          ...prev,
          [gameId]: {
            ...existing,
            plays,
            score: computeRankingScore(plays, existing.likes),
          },
        };
      });

      void recordGlobalPlay(gameId)
        .then((saved) => {
          if (saved) {
            setGlobalStats((prev) => ({...prev, [gameId]: saved}));
          }
        })
        .catch(() => {
          // Optimistic play count remains visible locally
        });
    },
    [updateProgress],
  );

  useEffect(() => {
    if (!activeGameId) {
      recordedPlaySessionRef.current = null;
      return;
    }
    if (recordedPlaySessionRef.current !== activeGameId) {
      handlePlayStart(activeGameId);
    }
  }, [activeGameId, handlePlayStart]);

  const handleToggleLike = useCallback(
    (gameId: string) => {
      if (pendingLikes[gameId]) return;
      const wasLiked = progress.likedGames.includes(gameId);
      const shouldLike = !wasLiked;

      setPendingLikes((prev) => ({...prev, [gameId]: true}));
      updateProgress((prev) => ({
        ...prev,
        likedGames: shouldLike
          ? prev.likedGames.includes(gameId)
            ? prev.likedGames
            : [...prev.likedGames, gameId]
          : prev.likedGames.filter((id) => id !== gameId),
      }));

      setGlobalStats((prev) => {
        const existing = prev[gameId] ?? {gameId, plays: 0, likes: 0, score: 0};
        const likes = shouldLike ? existing.likes + 1 : Math.max(0, existing.likes - 1);
        return {
          ...prev,
          [gameId]: {
            ...existing,
            likes,
            score: computeRankingScore(existing.plays, likes),
          },
        };
      });

      void toggleGlobalLike(gameId, shouldLike)
        .then((saved) => {
          if (saved) {
            setGlobalStats((prev) => ({...prev, [gameId]: saved}));
          }
        })
        .catch(() => {
          // Keep local like state if offline or request failed
        })
        .finally(() => {
          setPendingLikes((prev) => {
            const next = {...prev};
            delete next[gameId];
            return next;
          });
        });
    },
    [pendingLikes, progress.likedGames, updateProgress],
  );

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
      updateProgress((prev) => {
        const exists = prev.favorites.includes(gameId);
        return {
          ...prev,
          favorites: exists
            ? prev.favorites.filter((id) => id !== gameId)
            : [...prev.favorites, gameId],
        };
      });
    },
    [updateProgress],
  );

  const handleToggleMute = useCallback(() => {
    updateProgress((prev) => ({...prev, muted: !prev.muted}));
  }, [updateProgress]);

  const handleToggleBgmMute = useCallback(() => {
    updateProgress((prev) => {
      if (prev.muted) {
        return {...prev, muted: false, bgmMuted: false};
      }
      return {...prev, bgmMuted: !prev.bgmMuted};
    });
  }, [updateProgress]);

  const openGamePage = useCallback(
    (gameId: string, options?: {uiMode?: 'classroom' | 'game'}) => {
      const fromClassroomMenu =
        !activeGameId &&
        !activePage &&
        searchResultsQuery === null &&
        (activeAppPage === 'classroom' || (activeAppPage === 'home' && filter === 'lop-hoc'));
      const nextUiMode: 'classroom' | 'game' =
        options?.uiMode ??
        (uiSettings.classroomDefaultMode === 'auto'
          ? fromClassroomMenu
            ? 'classroom'
            : 'game'
          : uiSettings.classroomDefaultMode);

      if (!activeGameId && !activePage) {
        lastListPageRef.current = activeAppPage;
      }
      setClassroomUiMode(nextUiMode);
      setActivePage(null);
      setShowHiddenGameList(false);
      setActiveGameId(gameId);
      if (typeof window !== 'undefined') {
        const targetUrl = buildAppUrl(`/${gameId}`, BASE_URL);
        if (window.location.pathname !== targetUrl || window.location.hash) {
          window.history.pushState({gameId}, '', targetUrl);
        }
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    },
    [activeGameId, activePage, activeAppPage, filter, searchResultsQuery, uiSettings.classroomDefaultMode],
  );

  const handleSelectGameInGameMode = useCallback(
    (id: string) => openGamePage(id, {uiMode: 'game'}),
    [openGamePage],
  );

  const handleCloseMobileSearch = useCallback(() => {
    setMobileSearchOpen(false);
  }, []);

  const handlePickRandom = useCallback(
    (excludeId?: string | null) => {
      const pool = GAMES.filter((g) => g.id !== excludeId);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
      openGamePage(chosen.id, {uiMode: 'game'});
    },
    [openGamePage],
  );

  const handleResetAll = () => {
    setProgress(resetProgress());
    setConfirmReset(false);
  };

  const openSettingsModal = useCallback((tab: 'ui' | 'data' = 'ui') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const handleChangeUiSettings = useCallback((next: UiSettings) => {
    setUiSettings((prev) => {
      if (prev.pageSize !== next.pageSize) {
        setVisibleCount(next.pageSize);
      }
      return next;
    });
  }, []);

  const handleResetUiSettings = useCallback(() => {
    const defaults = resetUiSettings();
    setUiSettings(defaults);
    setVisibleCount(defaults.pageSize);
  }, []);

  const handleClearProgressSection = useCallback(
    (section: ProgressSectionKey) => {
      updateProgress((prev) => clearProgressSection(prev, section));
    },
    [updateProgress],
  );

  const handleRemoveHighScore = useCallback(
    (gameId: string) => {
      updateProgress((prev) => removeHighScoreForGame(prev, gameId));
    },
    [updateProgress],
  );

  const handleRemoveFavorite = useCallback(
    (gameId: string) => {
      updateProgress((prev) => removeFavoriteForGame(prev, gameId));
    },
    [updateProgress],
  );

  const handleClearDataBucket = useCallback((bucket: DataBucketKey) => {
    clearDataBucket(bucket);
    if (bucket === 'all') {
      setProgress(loadProgress());
      const defaults = loadUiSettings();
      setUiSettings(defaults);
      setVisibleCount(defaults.pageSize);
    }
  }, []);

  const handleReloadImportedData = useCallback(() => {
    setProgress(loadProgress());
    const nextUi = loadUiSettings();
    setUiSettings(nextUi);
    setVisibleCount(nextUi.pageSize);
  }, []);

  const openSearchResults = useCallback((rawQuery: string) => {
    const q = rawQuery.trim();
    setNavbarQuery(rawQuery);
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(q);
    setVisibleCount(pageSize);
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl('/', BASE_URL);
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState({search: q}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, [pageSize]);

  const navigateToAppPage = useCallback((pageId: AppPageId) => {
    const route = getAppRouteConfig(pageId);
    lastListPageRef.current = pageId;
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActiveAppPage(pageId);
    setSearchQuery('');
    setVisibleCount(pageSize);
    if (pageId === 'home') {
      setFilter('all');
    }
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl(route.path, BASE_URL);
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState({appPage: pageId}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, [pageSize]);

  const closeGamePage = useCallback(() => {
    if (searchResultsQuery !== null) {
      setActiveGameId(null);
      setActivePage(null);
      if (typeof window !== 'undefined') {
        const route = getAppRouteConfig(lastListPageRef.current || 'home');
        const targetUrl = buildAppUrl(route.path, BASE_URL);
        if (window.location.pathname !== targetUrl || window.location.hash) {
          window.history.pushState({search: searchResultsQuery}, '', targetUrl);
        }
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
      return;
    }
    navigateToAppPage(lastListPageRef.current || 'home');
  }, [searchResultsQuery, navigateToAppPage]);

  const navigateToTournament = useCallback(() => {
    navigateToAppPage('tournament');
  }, [navigateToAppPage]);

  const navigateToPage = useCallback((pageId: SitePageId) => {
    const route = getRouteConfig(pageId);
    setActiveGameId(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActivePage(pageId);
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl(route.path, BASE_URL);
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({pageId}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const navigateToHome = useCallback((targetHash?: string) => {
    lastListPageRef.current = 'home';
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActiveAppPage('home');
    setFilter('all');
    if (typeof window !== 'undefined') {
      const homeUrl = buildAppUrl('/', BASE_URL);
      const nextUrl = targetHash ? `${homeUrl}${targetHash}` : homeUrl;
      if (window.location.pathname !== homeUrl || window.location.hash !== (targetHash || '')) {
        window.history.pushState({appPage: 'home'}, '', nextUrl);
      }
      if (!targetHash) {
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    }
  }, []);

  const featuredGame = GAMES[0];

  const getDisplayPlays = useCallback(
    (gameId: string) =>
      Math.max(globalStats[gameId]?.plays ?? 0, progress.playCounts[gameId] ?? 0),
    [globalStats, progress.playCounts],
  );

  const getDisplayLikes = useCallback(
    (gameId: string) => globalStats[gameId]?.likes ?? 0,
    [globalStats],
  );

  const combinedStats = useMemo(() => {
    const merged: Record<string, GameStatEntry> = {...globalStats};
    for (const [gameId, localPlays] of Object.entries(progress.playCounts)) {
      const existing = merged[gameId];
      const plays = Math.max(existing?.plays ?? 0, localPlays);
      const likes = existing?.likes ?? 0;
      merged[gameId] = {
        gameId,
        plays,
        likes,
        score: computeRankingScore(plays, likes),
      };
    }
    return merged;
  }, [globalStats, progress.playCounts]);

  const sortGameList = useCallback(
    (list: GameMeta[]) => {
      if (sortBy === 'most-played') {
        return [...list].sort(
          (a, b) => getDisplayPlays(b.id) - getDisplayPlays(a.id),
        );
      }
      if (sortBy === 'most-liked') {
        return [...list].sort(
          (a, b) => getDisplayLikes(b.id) - getDisplayLikes(a.id),
        );
      }
      if (sortBy === 'title') {
        return [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      }
      return list;
    },
    [sortBy, getDisplayPlays, getDisplayLikes],
  );

  const applySearchAndSort = useCallback(
    (list: GameMeta[], rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return sortGameList(list);
      if (sortBy === 'featured') {
        return rankSearchResults(list, trimmed);
      }
      return sortGameList(filterGamesBySearchQuery(list, trimmed));
    },
    [sortBy, sortGameList],
  );

  const visibleGames = useMemo(() => {
    const categoryList = shuffledGames.filter((game) => {
      if (filter === 'favorites' && !progress.favorites.includes(game.id)) return false;
      if (filter === 'hai-nguoi' && game.category !== 'hai-nguoi' && !game.supports2P) return false;
      if (filter === 'bon-nguoi' && !game.supports4P) return false;
      if (
        filter !== 'all' &&
        filter !== 'favorites' &&
        filter !== 'hai-nguoi' &&
        filter !== 'bon-nguoi' &&
        game.category !== filter
      ) {
        return false;
      }
      return true;
    });
    return applySearchAndSort(categoryList, deferredSearchQuery);
  }, [shuffledGames, filter, progress.favorites, applySearchAndSort, deferredSearchQuery]);

  const featuredLeaderboardEntries = useMemo(
    () => buildLeaderboardEntries(GAMES, combinedStats, rankingMode, 5),
    [combinedStats, rankingMode],
  );

  const favoriteGamesList = useMemo(() => {
    const favs = GAMES.filter((game) => progress.favorites.includes(game.id));
    return applySearchAndSort(favs, deferredSearchQuery);
  }, [progress.favorites, applySearchAndSort, deferredSearchQuery]);

  const classroomGamesCatalog = useMemo(
    () => GAMES.filter((game) => game.category === 'lop-hoc'),
    [],
  );

  const classroomFilteredGames = useMemo(() => {
    const trimmedSearch = deferredSearchQuery.trim();
    return trimmedSearch
      ? rankSearchResults(classroomGamesCatalog, trimmedSearch)
      : classroomGamesCatalog;
  }, [classroomGamesCatalog, deferredSearchQuery]);

  const activeDeferredSearchResults =
    searchResultsQuery === null ? null : (deferredSearchResultsQuery ?? searchResultsQuery);

  const searchResultsGamesList = useMemo(() => {
    if (activeDeferredSearchResults === null) return [];
    const trimmed = activeDeferredSearchResults.trim();
    if (!trimmed) {
      return sortBy === 'featured' ? shuffledGames : sortGameList(shuffledGames);
    }
    const base = rankSearchResults(GAMES, trimmed);
    return sortBy === 'featured' ? base : sortGameList(base);
  }, [activeDeferredSearchResults, shuffledGames, sortBy, sortGameList]);

  const preparedSearchResultsQuery = useMemo(() => {
    const trimmed = activeDeferredSearchResults?.trim() ?? '';
    return trimmed ? prepareSearchQuery(trimmed) : undefined;
  }, [activeDeferredSearchResults]);

  const activeGame: GameMeta | undefined = activeGameMeta;

  const relatedGamesForActive = useMemo(
    () => getRelatedGames(activeGame, GAMES, {limit: 24}),
    [activeGame],
  );

  const totalPlays = Object.values(progress.playCounts).reduce((sum, n) => sum + n, 0);
  const localGamesCount = GAMES.filter((g) => !g.externalUrl).length;
  const externalGamesCount = GAMES.length - localGamesCount;
  const gamesWithScore = Object.keys(progress.highScores).length;

  const renderGameCard = (game: GameMeta) => {
    const best = progress.highScores[game.id];
    const plays = getDisplayPlays(game.id);
    const likes = getDisplayLikes(game.id);
    const isFav = progress.favorites.includes(game.id);
    const isLiked = progress.likedGames.includes(game.id);
    const likeBusy = Boolean(pendingLikes[game.id]);

    return (
      <article key={game.id} className="group flex flex-col">
        <div
          className="relative rounded-xl overflow-hidden border border-hairline mb-2 sm:mb-3.5 card-3d-hover"
          style={{backgroundColor: game.bgTone}}
        >
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className="block w-full aspect-[360/250] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
            aria-label={`Mở ${game.title}`}
          >
            <GameCoverMedia
              gameId={game.id}
              coverImage={game.coverImage}
              title={game.title}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </a>

          <button
            type="button"
            onClick={() => handleToggleFavorite(game.id)}
            aria-label={isFav ? `Bỏ thích ${game.title}` : `Yêu thích ${game.title}`}
            className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-9 h-9 rounded-full flex items-center justify-center border border-hairline transition-colors cursor-pointer ${
              isFav
                ? 'bg-surface text-accent'
                : 'bg-surface/90 text-ink-muted hover:text-ink'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-ink-muted mb-0.5 sm:mb-1 truncate">
          <span className="truncate">{game.categoryLabel}</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{game.externalUrl ? game.sourceLabel : game.duration}</span>
          {plays > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{formatCompactCount(plays)} lượt</span>
            </>
          )}
        </div>

        <h3 className="font-display text-[15px] leading-snug sm:text-xl font-bold text-ink tracking-tight mb-1.5 sm:mb-1.5 line-clamp-2 sm:line-clamp-none">
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {game.title}
          </a>
        </h3>

        {game.unofficialNotice && (
          <p className="text-[11px] font-medium text-ink-muted mb-1.5 truncate" title={game.unofficialNotice}>
            {game.unofficialNotice}
          </p>
        )}

        <p className="hidden sm:block text-sm text-ink-muted leading-relaxed mb-4 flex-1">
          {game.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-1.5 sm:gap-2 pt-2 sm:pt-3 border-t border-hairline text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => handleToggleLike(game.id)}
              disabled={likeBusy}
              aria-pressed={isLiked}
              aria-label={isLiked ? `Bỏ like ${game.title}` : `Like ${game.title}`}
              className={`inline-flex items-center gap-1 px-2 py-1 min-h-[34px] sm:min-h-0 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
                isLiked
                  ? 'border-accent/40 bg-[#fdece8] dark:bg-accent/15 text-accent'
                  : 'border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <ThumbsUp className={`w-3 h-3 ${isLiked ? 'fill-current' : ''}`} />
              <span className="tabular-nums">{formatCompactCount(likes)}</span>
            </button>
            <span className="hidden sm:inline text-ink-muted tabular-nums truncate">
              {game.externalUrl
                ? game.collectionCredit
                  ? `Nguồn: ${game.collectionCredit}`
                  : 'Web ngoài'
                : best !== undefined && best > 0
                  ? `Kỷ lục: ${formatScore(best, game.scoreUnit)}`
                  : 'Chưa có kỷ lục'}
            </span>
          </div>
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className={`inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              game.category === 'lop-hoc'
                ? 'text-[#0f766e] hover:text-[#0d625c]'
                : 'text-accent hover:text-accent-hover'
            }`}
          >
            {game.externalUrl ? (
              <>
                <span className="sm:hidden">{game.category === 'lop-hoc' ? 'Mở tool' : 'Mở game'}</span>
                <span className="hidden sm:inline">{game.category === 'lop-hoc' ? 'Mở công cụ' : 'Mở game'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </>
            ) : game.category === 'lop-hoc' ? (
              <>
                <span className="sm:hidden">Mở tool</span>
                <span className="hidden sm:inline">Mở toàn màn hình</span>
              </>
            ) : (
              'Chơi ngay'
            )}
          </a>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink relative">
      <FestiveEffectsOverlay
        holidayTheme={effectiveHolidayTheme}
        reduceMotion={uiSettings.reduceMotion}
      />
      <CustomCursor
        enabled={uiSettings.customCursor ?? true}
        uiStyle={uiSettings.uiStyle ?? 'modern'}
        reduceMotion={uiSettings.reduceMotion}
        cursorScale={uiSettings.cursorScale ?? 1}
      />
      {/* Top Bar — Pinned fixed single-row on mobile (< lg); sticky nav + inline search on desktop */}
      <header className="fixed top-0 left-0 right-0 z-30 lg:sticky bg-paper/95 backdrop-blur-sm border-b border-hairline">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-2 xl:gap-3">
          <a
            href={buildAppUrl('/', BASE_URL)}
            onClick={(e) => {
              e.preventDefault();
              navigateToHome();
            }}
            className="order-1 group inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper rounded-lg"
            aria-label="Game Vô Tri — Trang chủ"
          >
            <BrandLogo size="header" />
          </a>

          <nav aria-label="Điều hướng chính" className="hidden lg:flex order-2 items-center gap-2 xl:gap-3 text-xs xl:text-[13px] 2xl:text-sm font-medium text-ink-muted shrink-0">
            {APP_NAV_ROUTES.map((route) => {
              const active = !activePage && !showHiddenGameList && searchResultsQuery === null && activeAppPage === route.id;
              return (
                <a
                  key={route.id}
                  href={buildAppUrl(route.path, BASE_URL)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppPage(route.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1 hover:text-ink transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-ink font-semibold underline underline-offset-8 decoration-accent decoration-2'
                      : ''
                  }`}
                >
                  {route.id === 'classroom' && <GraduationCap className="w-3.5 h-3.5 text-accent" />}
                  {route.id === 'tournament' && <Trophy className="w-3.5 h-3.5 text-accent" />}
                  {route.id === 'tools' && <Wrench className="w-3.5 h-3.5 text-accent" />}
                  <span>{route.label}</span>
                  {route.id === 'favorites' && progress.favorites.length > 0 && (
                    <span className="font-mono text-[11px] text-accent tabular-nums">
                      ({progress.favorites.length})
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <NavbarSearch
            games={GAMES}
            value={navbarQuery}
            onChange={setNavbarQuery}
            onSubmitSearch={openSearchResults}
            onSelectGame={handleSelectGameInGameMode}
            onSelectTag={openSearchResults}
            className="hidden lg:block order-3 flex-1 min-w-[130px] max-w-[190px]"
          />

          <div className="order-2 lg:order-4 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              aria-label="Tìm kiếm trò chơi"
              title="Tìm kiếm trò chơi"
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-hairline bg-surface hover:bg-surface-muted text-ink transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4 text-ink-muted" />
            </button>

            <button
              type="button"
              onClick={() => openSettingsModal('ui')}
              aria-label="Cài đặt giao diện và dữ liệu"
              title="Cài đặt giao diện và dữ liệu"
              className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 inline-flex items-center justify-center gap-1.5 lg:px-2.5 lg:py-2 rounded-xl lg:rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink text-xs xl:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-ink-muted" />
              <span className="hidden 2xl:inline">Cài đặt</span>
            </button>

            <button
              type="button"
              onClick={() => handlePickRandom(activeGameId)}
              aria-label="Chơi ngẫu nhiên"
              title="Chơi ngẫu nhiên"
              className="min-w-[44px] min-h-[44px] sm:min-w-0 lg:min-h-0 inline-flex items-center justify-center gap-1.5 sm:px-3 xl:px-3.5 sm:py-2 rounded-xl lg:rounded-lg bg-accent hover:bg-accent-hover text-white text-xs xl:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-4 h-4" />
              <span className="hidden sm:inline lg:hidden xl:inline">Chơi ngẫu nhiên</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 pt-14 lg:pt-0">
        {activeGame ? (
          <GameStage
            game={activeGame}
            baseUrl={BASE_URL}
            relatedGames={relatedGamesForActive}
            highScore={progress.highScores[activeGame.id]}
            isFavorite={progress.favorites.includes(activeGame.id)}
            isLiked={progress.likedGames.includes(activeGame.id)}
            likeCount={getDisplayLikes(activeGame.id)}
            playCount={getDisplayPlays(activeGame.id)}
            muted={progress.muted}
            bgmMuted={Boolean(progress.bgmMuted)}
            classroomUiMode={classroomUiMode}
            onSwitchClassroomUiMode={setClassroomUiMode}
            onClose={closeGamePage}
            onToggleFavorite={handleToggleFavorite}
            onToggleLike={handleToggleLike}
            onToggleMute={handleToggleMute}
            onToggleBgmMute={handleToggleBgmMute}
            onScore={handleScore}
            onPlayStart={handlePlayStart}
            onPickAnother={() => handlePickRandom(activeGame.id)}
            onSelectGame={(nextId) => openGamePage(nextId, {uiMode: 'game'})}
            onSelectTag={(tag) => openSearchResults(tag)}
            onSelectClassroomTool={(nextId) => openGamePage(nextId, {uiMode: 'classroom'})}
            onNavigatePage={navigateToPage}
          />
        ) : showHiddenGameList ? (
          <HiddenGameListPage
            games={GAMES}
            baseUrl={BASE_URL}
            onSelectGame={(nextId) => openGamePage(nextId, {uiMode: 'game'})}
            onBackHome={() => navigateToHome()}
          />
        ) : activePage === 'sitemap' ? (
          <SitemapPage
            games={GAMES}
            baseUrl={BASE_URL}
            stats={{
              totalGames: GAMES.length,
              localGames: localGamesCount,
              externalGames: externalGamesCount,
            }}
            onNavigateAppPage={navigateToAppPage}
            onNavigatePage={navigateToPage}
            onSelectGame={(nextId) => openGamePage(nextId, {uiMode: 'game'})}
            onBackHome={() => navigateToHome()}
          />
        ) : activePage ? (
          <SiteInfoPage
            pageId={activePage}
            baseUrl={BASE_URL}
            stats={{
              totalGames: GAMES.length,
              localGames: localGamesCount,
              externalGames: externalGamesCount,
            }}
            onNavigatePage={navigateToPage}
            onBackHome={() => navigateToHome()}
          />
        ) : searchResultsQuery !== null ? (
          <section aria-label="Kết quả tìm kiếm trò chơi" className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-12 sm:pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-hairline mb-5 sm:mb-6">
              <div>
                <p className="text-xs font-semibold text-accent mb-1.5 sm:mb-2">Tìm kiếm toàn bộ kho {GAMES.length} trò chơi</p>
                <h1 className="font-display font-bold text-ink tracking-tight text-2xl sm:text-4xl">
                  {searchResultsQuery.trim()
                    ? `Kết quả cho "${searchResultsQuery.trim()}"`
                    : 'Tìm kiếm theo tên, ID hoặc tag'}
                </h1>
                <p className="text-sm text-ink-muted mt-1.5">
                  Tìm thấy <strong className="text-ink tabular-nums">{searchResultsGamesList.length}</strong> trò chơi phù hợp (hỗ trợ không dấu, mã ID như <code className="font-mono text-ink">vn02</code>, <code className="font-mono text-ink">m007</code> và tag).
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToHome()}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer self-start md:self-auto whitespace-nowrap"
              >
                <span>Quay lại Trang chủ</span>
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5">
              <div className="relative flex-1 min-w-0 max-w-lg">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchResultsQuery}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchResultsQuery(next);
                    setNavbarQuery(next);
                    setVisibleCount(24);
                  }}
                  placeholder="Tên, không dấu, ID, tag..."
                  aria-label="Lọc lại kết quả tìm kiếm"
                  className="w-full min-h-[44px] pl-9 pr-9 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                />
                {searchResultsQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchResultsQuery('');
                      setNavbarQuery('');
                    }}
                    aria-label="Xóa từ khóa kết quả"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sắp xếp kết quả tìm kiếm"
                className="min-h-[44px] max-w-[140px] sm:max-w-none shrink-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
              >
                <option value="featured">Liên quan nhất</option>
                <option value="most-played">Chơi nhiều</option>
                <option value="most-liked">Thích nhiều</option>
                <option value="title">Tên A–Z</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mb-8">
              <span className="text-xs text-ink-muted mr-1">Gợi ý nhanh:</span>
              {GAME_TAG_SUGGESTIONS.slice(0, 14).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => openSearchResults(tag)}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                    searchResultsQuery.trim().toLowerCase() === tag.toLowerCase()
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:border-ink/30'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {searchResultsGamesList.length === 0 ? (
              <div className="py-16 text-center border-y border-hairline space-y-3">
                <p className="font-display text-lg font-semibold text-ink">
                  Không tìm thấy trò chơi khớp "{searchResultsQuery}"
                </p>
                <p className="text-sm text-ink-muted">
                  Thử gõ không dấu (vd: lua va nuoc, khoi vuong, vit) hoặc nhấn một tag gợi ý ở trên.
                </p>
                <button
                  type="button"
                  onClick={() => openSearchResults('')}
                  className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                >
                  Xem toàn bộ trò chơi
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColumnsClass}`}>
                  {searchResultsGamesList.slice(0, visibleCount).map((game) => {
                    const activeTrimmed = activeDeferredSearchResults?.trim() ?? '';
                    const matchedTags = activeTrimmed
                      ? getMatchedTags(activeTrimmed, game.tags, preparedSearchResultsQuery).slice(0, 2)
                      : [];
                    return (
                      <div key={game.id} className="flex flex-col">
                        {renderGameCard(game)}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <code className="font-mono px-1.5 py-0.5 rounded bg-surface-muted text-ink-muted">
                            {game.id}
                          </code>
                          {matchedTags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded bg-[#fdece8] dark:bg-accent/15 text-accent font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {searchResultsGamesList.length > visibleCount && (
                  <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + pageSize)}
                      className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Xem thêm ({searchResultsGamesList.length - visibleCount} trò còn lại)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : activeAppPage === 'tools' ? (
          <ToolsHubPage />
        ) : activeAppPage === 'tournament' ? (
          <TournamentView
            muted={progress.muted}
            bgmMuted={Boolean(progress.bgmMuted)}
            onToggleMute={handleToggleMute}
            onToggleBgmMute={handleToggleBgmMute}
            onScore={handleScore}
            onPlayStart={handlePlayStart}
            onBackHome={() => navigateToHome()}
          />
        ) : activeAppPage === 'classroom' ? (
          <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-12 sm:pb-20">
            <div className="classroom-studio rounded-2xl border border-hairline p-4 sm:p-8 space-y-8 sm:space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-hairline">
                <div className="space-y-1.5 sm:space-y-2">
                  <p className="text-xs font-semibold text-accent">
                    Không gian giáo dục · Trình chiếu toàn màn hình
                  </p>
                  <h1 className="font-display text-2xl sm:text-4xl font-bold text-ink tracking-tight">
                    Bộ công cụ dành cho lớp học
                  </h1>
                  <p className="text-sm sm:text-base text-ink-muted max-w-2xl leading-relaxed">
                    {CLASSROOM_GAMES.length} công cụ giảng dạy và hoạt động tương tác được chia thành {CLASSROOM_GROUPS.length} nhóm rõ ràng. Danh sách học sinh lưu chung và trình chiếu toàn màn hình không xao nhãng.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-flashcards')}
                    className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Mở Thẻ Ghi Nhớ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-random-drawer')}
                    className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mở Bảng Random</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 -mt-3 sm:-mt-6">
                <p className="text-sm text-ink-muted">
                  Có <strong className="text-ink tabular-nums">{classroomFilteredGames.length}</strong> công cụ lớp học
                </p>
                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm công cụ lớp học..."
                    className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Xóa tìm kiếm"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {classroomFilteredGames.length === 0 ? (
                <div className="py-12 text-center border-y border-hairline">
                  <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy công cụ phù hợp</p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                  >
                    Hiện tất cả công cụ
                  </button>
                </div>
              ) : (
                CLASSROOM_GROUPS.map((group) => {
                  const GroupIcon = CLASSROOM_GROUP_ICONS[group.id];
                  const groupGames = classroomFilteredGames.filter((g) => g.classroomGroup === group.id);
                  if (groupGames.length === 0) return null;
                  return (
                    <section key={group.id} aria-labelledby={`classroom-group-${group.id}`}>
                      <div className="flex items-start justify-between gap-4 mb-6 pb-3 border-b border-hairline">
                        <div className="flex items-start gap-3">
                          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface border border-hairline text-accent shrink-0 mt-0.5">
                            <GroupIcon className="w-4 h-4" />
                          </span>
                          <div>
                            <h2
                              id={`classroom-group-${group.id}`}
                              className="font-display text-xl font-bold text-ink tracking-tight"
                            >
                              {group.order}. {group.title}
                            </h2>
                            <p className="text-sm text-ink-muted mt-0.5">{group.description}</p>
                          </div>
                        </div>
                        <span className="hidden sm:inline text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0 mt-1">
                          {groupGames.length} công cụ
                        </span>
                      </div>
                      <div className={`grid ${gridColumnsClass}`}>
                        {groupGames.map((game) => renderGameCard(game))}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </section>
        ) : activeAppPage === 'favorites' ? (
          <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-12 sm:pb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-5 pb-6 sm:pb-8 border-b border-hairline mb-6 sm:mb-10">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-2">
                  <Heart className="w-4 h-4 fill-current" />
                  <span>Bộ sưu tập cá nhân</span>
                </p>
                <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(1.75rem,4.5vw,3.1rem)] mb-2">
                  Trò chơi yêu thích
                </h1>
                <p className="text-sm sm:text-base text-ink-muted">
                  {progress.favorites.length > 0
                    ? `Bạn đã lưu ${progress.favorites.length} trò chơi ngay trên trình duyệt này.`
                    : 'Nhấn biểu tượng trái tim trên bất kỳ trò nào để lưu vào đây.'}
                </p>
              </div>
              {progress.favorites.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const pool = favoriteGamesList.length > 0 ? favoriteGamesList : GAMES.filter((g) => progress.favorites.includes(g.id));
                    const picked = pool[Math.floor(Math.random() * pool.length)];
                    if (picked) openGamePage(picked.id);
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Chọn ngẫu nhiên từ Yêu thích</span>
                </button>
              )}
            </div>

            {progress.favorites.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline bg-surface px-5 sm:px-6 py-12 sm:py-16 text-center">
                <Heart className="w-10 h-10 text-ink-muted/50 mx-auto mb-3" />
                <h2 className="font-display text-xl font-bold text-ink mb-2">Chưa có trò chơi nào được lưu</h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto mb-6">
                  Khi lướt kho trò chơi, bấm vào nút trái tim ở góc thẻ game để thêm vào danh sách Yêu thích và mở lại bất cứ lúc nào.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateToHome()}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                  >
                    Khám phá trò chơi ở Trang chủ
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 sm:gap-4 mb-6 sm:mb-7">
                  <div className="relative flex-1 min-w-0 sm:flex-none sm:w-64">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm trong yêu thích..."
                      className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Xóa tìm kiếm"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    aria-label="Sắp xếp yêu thích"
                    className="min-h-[44px] sm:min-h-0 max-w-[136px] sm:max-w-none shrink-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
                  >
                    <option value="featured">Thứ tự lưu</option>
                    <option value="most-played">Chơi nhiều nhất</option>
                    <option value="most-liked">Thích nhiều nhất</option>
                    <option value="title">Tên A–Z</option>
                  </select>
                </div>
                {favoriteGamesList.length === 0 ? (
                  <div className="py-16 text-center border-y border-hairline">
                    <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy trò yêu thích phù hợp</p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                    >
                      Xóa từ khóa tìm kiếm
                    </button>
                  </div>
                ) : (
                  <div className={`grid ${gridColumnsClass}`}>
                    {favoriteGamesList.map((game) => renderGameCard(game))}
                  </div>
                )}
              </>
            )}
          </section>
        ) : (
          <>
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-5 sm:pt-14 pb-8 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs sm:text-sm text-ink-muted mb-2 sm:mb-3">
                Tuyển tập mini-game chơi ngay trên trình duyệt
              </p>
              <h1
                className="font-display font-bold text-ink tracking-tight leading-[1.08] mb-3 sm:mb-5"
                style={{fontSize: 'clamp(1.75rem, 5.2vw, 3.65rem)', textWrap: 'balance'}}
              >
                Rảnh quá chưa biết làm gì? Vào chơi game vô tri.
              </h1>
              <p className="text-sm sm:text-lg text-ink-muted max-w-xl leading-relaxed mb-5 sm:mb-8">
                Tổng hợp {GAMES.length} trò chơi nhẹ nhàng, hài hước và hơi mất thời gian một cách xứng đáng. Không cần cài đặt, không đăng nhập, điểm cao tự lưu trên máy bạn.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => openGamePage(featuredGame.id)}
                  className="flex-1 sm:flex-none min-h-[44px] px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-ink hover:opacity-90 text-paper text-sm sm:text-base font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                >
                  Chơi {featuredGame.title}
                </button>
                <button
                  type="button"
                  onClick={navigateToTournament}
                  className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink text-sm sm:text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4 text-accent" />
                  <span>Giải đấu 2–4P</span>
                </button>
                <a
                  href="#danh-sach-game"
                  className="w-full sm:w-auto text-center sm:text-left py-1 text-sm font-semibold text-ink hover:text-accent underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  Xem tất cả trò chơi
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center">
              <FeaturedLeaderboard
                entries={featuredLeaderboardEntries}
                mode={rankingMode}
                baseUrl={BASE_URL}
                compact
                likedGames={progress.likedGames}
                loading={leaderboardLoading}
                pendingLikes={pendingLikes}
                onModeChange={setRankingMode}
                onRefresh={() => void refreshGlobalStats(rankingMode)}
                onPlayGame={(gameId) => openGamePage(gameId)}
                onToggleLike={handleToggleLike}
              />
            </div>
          </div>

          {/* Full-width quiet summary strip */}
          <div className="mt-7 sm:mt-10 pt-5 sm:pt-6 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-6 text-xs sm:text-sm">
            <div className="p-3 rounded-xl border border-hairline bg-surface sm:p-0 sm:rounded-none sm:border-0 sm:bg-transparent">
              <span className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums block">
                {GAMES.length}
              </span>
              <span className="text-ink-muted">Trò chơi sẵn sàng</span>
            </div>
            <div className="p-3 rounded-xl border border-hairline bg-surface sm:p-0 sm:rounded-none sm:border-0 sm:bg-transparent">
              <span className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums block">
                {totalPlays.toLocaleString('vi-VN')}
              </span>
              <span className="text-ink-muted">Lượt bạn đã chơi</span>
            </div>
            <div className="p-3 rounded-xl border border-hairline bg-surface sm:p-0 sm:rounded-none sm:border-0 sm:bg-transparent">
              <span className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums block">
                {gamesWithScore}/{localGamesCount}
              </span>
              <span className="text-ink-muted">Trò nội bộ đã ghi điểm</span>
            </div>
            <div className="p-3 rounded-xl border border-hairline bg-surface sm:p-0 sm:rounded-none sm:border-0 sm:bg-transparent">
              <span className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums block">
                {externalGamesCount}
              </span>
              <span className="text-ink-muted">Trò tuyển chọn web ngoài</span>
            </div>
          </div>

          {/* Dedicated page portal strip on Home */}
          <div className="mt-6 sm:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {[
              {id: 'classroom' as const, label: 'Cho lớp học', meta: `${CLASSROOM_GAMES.length} công cụ`, icon: GraduationCap},
              {id: 'favorites' as const, label: 'Yêu thích', meta: `${progress.favorites.length} đã lưu`, icon: Heart},
              {id: 'tournament' as const, label: 'Giải đấu', meta: '2–4 người', icon: Trophy},
              {id: 'tools' as const, label: 'Tools Vô Tri', meta: '3 công cụ', icon: Wrench},
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.id}
                  href={buildAppUrl(getAppRouteConfig(item.id).path, BASE_URL)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppPage(item.id);
                  }}
                  className="group min-h-[52px] rounded-xl border border-hairline bg-surface hover:border-accent/50 px-3 py-2.5 sm:px-4 sm:py-3.5 transition-colors flex flex-row sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1"
                >
                  <Icon className="w-4 h-4 text-accent shrink-0 sm:mb-1" />
                  <div className="min-w-0">
                    <span className="font-display text-[13px] sm:text-sm font-bold text-ink group-hover:text-accent transition-colors block truncate">
                      {item.label}
                    </span>
                    <span className="text-[11px] sm:text-xs text-ink-muted tabular-nums block truncate">{item.meta}</span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* Game Catalog Section */}
        <section id="danh-sach-game" className="max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-12 sm:pb-20 scroll-mt-16 sm:scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-5 mb-4 sm:mb-7">
            <div>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-ink tracking-tight">
                Kho trò chơi
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5 sm:mt-1">
                Chọn một trò bên dưới để mở bàn chơi ngay.
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative flex-1 min-w-0 sm:flex-none sm:w-56">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(pageSize);
                  }}
                  placeholder="Tìm trò chơi..."
                  className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-8 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibleCount(pageSize);
                    }}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sắp xếp trò chơi"
                className="min-h-[44px] sm:min-h-0 max-w-[136px] sm:max-w-none shrink-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
              >
                <option value="featured">Ngẫu nhiên</option>
                <option value="most-played">Chơi nhiều nhất</option>
                <option value="most-liked">Thích nhiều nhất</option>
                <option value="title">Tên A–Z</option>
              </select>
            </div>
          </div>

          {/* Interactive Filter Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg w-full sm:w-fit max-w-full overflow-x-auto no-scrollbar mb-6 sm:mb-8">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilter(tab.key);
                    setVisibleCount(pageSize);
                  }}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active
                        ? tab.key === 'favorites'
                          ? 'text-accent fill-current'
                          : 'text-accent'
                        : ''
                    }`}
                  />
                  <span>{tab.label}</span>
                  {tab.key === 'favorites' && progress.favorites.length > 0
                    ? ` (${progress.favorites.length})`
                    : ''}
                </button>
              );
            })}
          </div>

          {/* Games Grid */}
          {visibleGames.length === 0 ? (
            <div className="py-16 text-center border-t border-b border-hairline">
              <p className="font-display text-lg font-semibold text-ink mb-2">
                {filter === 'favorites'
                  ? 'Bạn chưa lưu trò nào vào mục Yêu thích'
                  : 'Không tìm thấy trò chơi phù hợp'}
              </p>
              <p className="text-sm text-ink-muted mb-5">
                {filter === 'favorites'
                  ? 'Nhấn biểu tượng trái tim trên bất kỳ thẻ trò chơi nào để lưu lại.'
                  : 'Thử đổi từ khóa tìm kiếm hoặc quay về xem tất cả.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
              >
                Xem tất cả trò chơi
              </button>
            </div>
          ) : filter === 'lop-hoc' && !deferredSearchQuery.trim() && sortBy === 'featured' ? (
            <div className="classroom-studio rounded-2xl border border-hairline p-5 sm:p-8 space-y-12">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-hairline">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-accent">
                    Không gian giáo dục · Trình chiếu toàn màn hình
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                    Bộ công cụ dành cho lớp học
                  </h3>
                  <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
                    {CLASSROOM_GAMES.length} công cụ giảng dạy và hoạt động tương tác được chia thành {CLASSROOM_GROUPS.length} nhóm rõ ràng. Mọi công cụ đều mở toàn màn hình, hỗ trợ danh sách lớp lưu chung và trình chiếu không xao nhãng.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-flashcards')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Mở Thẻ Ghi Nhớ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-random-drawer')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mở Bảng Random</span>
                  </button>
                </div>
              </div>

              {CLASSROOM_GROUPS.map((group) => {
                const GroupIcon = CLASSROOM_GROUP_ICONS[group.id];
                const groupGames = CLASSROOM_GAMES.filter((g) => g.classroomGroup === group.id);
                return (
                  <section key={group.id} aria-labelledby={`classroom-group-${group.id}`}>
                    <div className="flex items-start justify-between gap-4 mb-6 pb-3 border-b border-hairline">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface border border-hairline text-accent shrink-0 mt-0.5">
                          <GroupIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <h4
                            id={`classroom-group-${group.id}`}
                            className="font-display text-xl font-bold text-ink tracking-tight"
                          >
                            {group.order}. {group.title}
                          </h4>
                          <p className="text-sm text-ink-muted mt-0.5">{group.description}</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0 mt-1">
                        {groupGames.length} công cụ
                      </span>
                    </div>
                    <div className={`grid ${gridColumnsClass}`}>
                      {groupGames.map((game) => renderGameCard(game))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <>
            <div className={`grid ${gridColumnsClass}`}>
              {visibleGames.slice(0, visibleCount).map((game) => renderGameCard(game))}
            </div>
            {visibleGames.length > visibleCount && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + pageSize)}
                  className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                >
                  Xem thêm ({visibleGames.length - visibleCount} trò còn lại)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(visibleGames.length)}
                  className="text-sm font-medium text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  Hiện tất cả {visibleGames.length} trò
                </button>
              </div>
            )}
            </>
          )}
        </section>
          </>
        )}
      </main>

      {/* Quiet Footer (bottom padding clears mobile tab bar) */}
      <footer className="border-t border-hairline bg-surface pb-20 lg:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6 text-sm text-ink-muted">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
            <nav aria-label="Thông tin và chính sách" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              {SITE_ROUTES.map((route) => {
                const active = activePage === route.id;
                return (
                  <a
                    key={route.id}
                    href={buildAppUrl(route.path, BASE_URL)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToPage(route.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`transition-colors whitespace-nowrap ${
                      active
                        ? 'text-accent font-semibold underline underline-offset-4'
                        : 'text-ink font-medium hover:text-accent hover:underline underline-offset-4'
                    }`}
                  >
                    {route.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => openSettingsModal('data')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-accent underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Cài đặt & Quản lý dữ liệu</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-ink font-medium">Xóa toàn bộ kỷ lục?</span>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="font-semibold text-accent hover:underline cursor-pointer"
                  >
                    Xóa ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Đặt lại kỷ lục đã lưu
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a
                href={buildAppUrl('/', BASE_URL)}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToHome();
                }}
                className="inline-flex items-center hover:opacity-85 transition-opacity"
              >
                <BrandLogo size="footer" />
              </a>
              <span>Điểm số và danh sách yêu thích được lưu trực tiếp trên trình duyệt của bạn.</span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              <strong className="font-semibold text-ink">Miễn trừ trách nhiệm bản quyền: </strong>
              Đối với các game được trích dẫn hoặc nhúng từ website bên ngoài, mọi bản quyền và nhãn hiệu thuộc về tác giả / nhà xuất bản gốc — chúng tôi chỉ nhúng liên kết công khai để chia sẻ, hoàn toàn không sao chép và vẫn tiếp nhận yêu cầu gỡ bỏ nội dung tại mục{' '}
              <a
                href={buildAppUrl('/ban-quyen-dmca', BASE_URL)}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPage('dmca');
                }}
                className="text-ink font-medium underline underline-offset-2 hover:text-accent transition-colors"
              >
                Miễn trừ bản quyền &amp; DMCA
              </a>
              . Các game mã nguồn mở bổ sung được tuyển chọn từ{' '}
              <a
                href="https://github.com/leereilly/games"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                github.com/leereilly/games
              </a>
              ,{' '}
              <a
                href="https://github.com/CoolDude2349/Offline-HTML-Games-Pack"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                github.com/CoolDude2349/Offline-HTML-Games-Pack
              </a>
              ,{' '}
              <a
                href="https://www.y8.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                y8.com
              </a>
              ,{' '}
              <a
                href="https://playpager.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                playpager.com
              </a>
              ,{' '}
              <a
                href="https://www.onlinegames.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                onlinegames.io
              </a>
              {' '}và{' '}
              <a
                href="https://www.madkidgames.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                madkidgames.com
              </a>
              . Âm thanh ASMR thu âm thực (CC0 / CC BY 4.0 / Pixabay) từ{' '}
              <a
                href="https://github.com/RezAIT00/rezsfx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Rez SFX
              </a>
              ,{' '}
              <a
                href="https://github.com/Robj1925/free-sfx-library"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                free-sfx-library
              </a>
              ,{' '}
              <a
                href="https://github.com/hainguyents13/mechvibes"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Mechvibes
              </a>
              {' '}và{' '}
              <a
                href="https://github.com/remvze/moodist"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Moodist
              </a>
              .
            </p>
          </div>
        </div>
      </footer>

      <MobileBottomNav
        baseUrl={BASE_URL}
        activeAppPage={activeAppPage}
        hasSecondaryRouteActive={Boolean(
          activeGameId || activePage || showHiddenGameList || searchResultsQuery !== null,
        )}
        favoritesCount={progress.favorites.length}
        classroomCount={CLASSROOM_GAMES.length}
        gamesCount={GAMES.length}
        onNavigateAppPage={navigateToAppPage}
        onNavigateSitePage={navigateToPage}
        onPickRandom={() => handlePickRandom(activeGameId)}
        onOpenSettings={(tab) => openSettingsModal(tab ?? 'ui')}
      />

      <MobileSearchSheet
        open={mobileSearchOpen}
        games={GAMES}
        value={navbarQuery}
        onChange={setNavbarQuery}
        onClose={handleCloseMobileSearch}
        onSubmitSearch={openSearchResults}
        onSelectGame={handleSelectGameInGameMode}
        onSelectTag={openSearchResults}
      />

      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        uiSettings={uiSettings}
        progress={progress}
        games={GAMES}
        onClose={() => setSettingsOpen(false)}
        onChangeUiSettings={handleChangeUiSettings}
        onResetUiSettings={handleResetUiSettings}
        onToggleMute={handleToggleMute}
        onToggleBgmMute={handleToggleBgmMute}
        onClearProgressSection={handleClearProgressSection}
        onRemoveHighScore={handleRemoveHighScore}
        onRemoveFavorite={handleRemoveFavorite}
        onClearDataBucket={handleClearDataBucket}
        onReloadImportedData={handleReloadImportedData}
      />

      <UpdateNoticeBanner
        open={Boolean(availableUpdateVersion)}
        refreshing={isRefreshingForUpdate}
        onRefresh={handleRefreshForUpdate}
        onDismiss={handleDismissUpdateNotice}
      />
    </div>
  );
}
