import {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import type {GameCategory, GameMeta} from '../types';
import type {CatalogSummaryStats} from '../data/sitePages';
import {matchesSearchQuery} from '../utils/search';
import {
  APP_NAV_ROUTES,
  SITE_ROUTES,
  buildAppUrl,
  type AppPageId,
  type SitePageId,
} from '../utils/siteRoutes';
import {
  SITEMAP_DOMAIN_PRESETS,
  buildSitemapXml,
  groupGamesForSitemap,
  type SitemapDomainPreset,
} from '../utils/sitemap';

interface SitemapPageProps {
  games: readonly GameMeta[];
  stats: CatalogSummaryStats;
  baseUrl?: string;
  onNavigateAppPage: (pageId: AppPageId) => void;
  onNavigatePage: (pageId: SitePageId) => void;
  onSelectGame: (gameId: string) => void;
  onBackHome: () => void;
}

export function SitemapPage({
  games,
  stats,
  baseUrl = '/',
  onNavigateAppPage,
  onNavigatePage,
  onSelectGame,
  onBackHome,
}: SitemapPageProps) {
  const [query, setQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<GameCategory>>(
    () => new Set(['vo-tri']),
  );
  const [copiedUrls, setCopiedUrls] = useState(false);
  const [copiedXml, setCopiedXml] = useState(false);
  const [copiedGscUrl, setCopiedGscUrl] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<SitemapDomainPreset['id']>(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      if (host.includes('workers.dev')) return 'workers';
      if (host.endsWith('github.io') && !window.location.pathname.startsWith('/GameVoTri')) {
        return 'gh-root';
      }
    }
    return 'gh-subpath';
  });

  const trimmedQuery = query.trim();

  const filteredAppRoutes = useMemo(() => {
    if (!trimmedQuery) return APP_NAV_ROUTES;
    return APP_NAV_ROUTES.filter((route) =>
      matchesSearchQuery(trimmedQuery, [route.label, route.path, route.documentTitle]),
    );
  }, [trimmedQuery]);

  const filteredSiteRoutes = useMemo(() => {
    if (!trimmedQuery) return SITE_ROUTES;
    return SITE_ROUTES.filter((route) =>
      matchesSearchQuery(trimmedQuery, [route.label, route.path, route.documentTitle]),
    );
  }, [trimmedQuery]);

  const categoryGroups = useMemo(() => {
    const groups = groupGamesForSitemap(games);
    if (!trimmedQuery) return groups;
    return groups
      .map((group) => ({
        ...group,
        games: group.games.filter((game) =>
          matchesSearchQuery(trimmedQuery, [
            game.title,
            game.id,
            game.categoryLabel,
            game.sourceLabel,
          ]),
        ),
      }))
      .filter((group) => group.games.length > 0);
  }, [games, trimmedQuery]);

  const filteredGamesCount = useMemo(
    () => categoryGroups.reduce((sum, group) => sum + group.games.length, 0),
    [categoryGroups],
  );

  const totalVisibleEntries =
    filteredAppRoutes.length + filteredSiteRoutes.length + filteredGamesCount;

  const allExpanded =
    categoryGroups.length > 0 &&
    categoryGroups.every((group) => expandedCategories.has(group.category));

  const toggleCategory = (cat: GameCategory) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const handleToggleAllCategories = () => {
    if (allExpanded) {
      setExpandedCategories(new Set());
    } else {
      setExpandedCategories(new Set(categoryGroups.map((group) => group.category)));
    }
  };

  const handleCopyAllUrls = async () => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://gamevotri.github.io';
    const urls = [
      ...filteredAppRoutes.map((r) => `${origin}${buildAppUrl(r.path, baseUrl)}`),
      ...filteredSiteRoutes.map((r) => `${origin}${buildAppUrl(r.path, baseUrl)}`),
      ...categoryGroups.flatMap((group) =>
        group.games.map((g) => `${origin}${buildAppUrl(`/${g.id}`, baseUrl)}`),
      ),
    ];
    try {
      await navigator.clipboard.writeText(urls.join('\n'));
      setCopiedUrls(true);
      window.setTimeout(() => setCopiedUrls(false), 2400);
    } catch {
      setCopiedUrls(false);
    }
  };

  const selectedPreset = useMemo(
    () =>
      SITEMAP_DOMAIN_PRESETS.find((preset) => preset.id === selectedPresetId) ??
      SITEMAP_DOMAIN_PRESETS[0],
    [selectedPresetId],
  );

  const generatedXml = useMemo(
    () => buildSitemapXml(games, selectedPreset.origin),
    [games, selectedPreset.origin],
  );

  const gscSubmitUrl = `${selectedPreset.origin.replace(/\/+$/, '')}/${selectedPreset.fileName}`;
  const activeXmlHref = buildAppUrl(`/${selectedPreset.fileName}`, baseUrl);
  const sitemapXmlHref = buildAppUrl('/sitemap.xml', baseUrl);

  const handleCopyGscUrl = async () => {
    try {
      await navigator.clipboard.writeText(gscSubmitUrl);
      setCopiedGscUrl(true);
      window.setTimeout(() => setCopiedGscUrl(false), 2400);
    } catch {
      setCopiedGscUrl(false);
    }
  };

  const handleCopyXml = async () => {
    try {
      await navigator.clipboard.writeText(generatedXml);
      setCopiedXml(true);
      window.setTimeout(() => setCopiedXml(false), 2400);
    } catch {
      setCopiedXml(false);
    }
  };

  const handleDownloadXml = () => {
    const blob = new Blob([generatedXml], {type: 'application/xml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sitemap.xml';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20">
      {/* Top breadcrumb & back affordance */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-hairline mb-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại kho trò chơi</span>
        </button>

        <nav aria-label="Đường dẫn trang" className="flex items-center gap-2 text-xs text-ink-muted">
          <a
            href={buildAppUrl('/', baseUrl)}
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            className="hover:text-ink underline-offset-4 hover:underline transition-colors"
          >
            Trang chủ
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink font-medium">Sơ đồ trang (Sitemap)</span>
        </nav>
      </div>

      {/* Mobile & tablet switcher across all info pages */}
      <div className="lg:hidden flex items-center gap-1 p-1 bg-surface-muted rounded-lg w-fit max-w-full overflow-x-auto mb-8">
        {SITE_ROUTES.map((route) => {
          const active = route.id === 'sitemap';
          return (
            <a
              key={route.id}
              href={buildAppUrl(route.path, baseUrl)}
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage(route.id);
              }}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {route.label}
            </a>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-8 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted mb-3">
            <span>Cấu trúc toàn trang</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {APP_NAV_ROUTES.length + SITE_ROUTES.length + stats.totalGames} đường dẫn
            </span>
          </div>

          <h1 className="font-display font-bold text-ink tracking-tight leading-[1.12] text-[clamp(2rem,3.6vw,3rem)] text-balance mb-4">
            Sơ đồ trang (Sitemap)
          </h1>

          <p className="text-base sm:text-lg text-ink-muted leading-relaxed mb-7">
            Tổng hợp toàn bộ trang tính năng, tài liệu chính sách và danh mục {stats.totalGames} trò chơi trên Game Vô Tri để bạn tra cứu hoặc mở nhanh bất kỳ mục nào.
          </p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-5 border-y border-hairline mb-7 text-sm">
            <div>
              <dt className="text-xs text-ink-muted mb-1">Trang tính năng</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">
                {APP_NAV_ROUTES.length} trang
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Thông tin &amp; chính sách</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">
                {SITE_ROUTES.length} trang
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Kho trò chơi</dt>
              <dd className="font-mono font-semibold text-ink tabular-nums">
                {stats.totalGames} trò
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted mb-1">Tệp máy tìm kiếm</dt>
              <dd className="font-mono font-semibold text-ink">
                <a
                  href={sitemapXmlHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-accent hover:underline underline-offset-4"
                >
                  <span>sitemap.xml</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </dd>
            </div>
          </dl>

          {/* Google Search Console XML Sitemap Card */}
          <section
            aria-label="Google Search Console XML Sitemap"
            className="mb-8 p-5 rounded-2xl border border-hairline bg-surface space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-ink">
                  XML Sitemap chuẩn Google Search Console
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                  Chọn đúng tên miền bạn đã xác minh trong Google Search Console để lấy đường dẫn nộp trực tiếp hoặc tải tệp <code className="font-mono text-ink">sitemap.xml</code> chuẩn UTF-8 (<span className="tabular-nums">{APP_NAV_ROUTES.length + SITE_ROUTES.length + stats.totalGames}</span> URL).
                </p>
              </div>
              <a
                href={activeXmlHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent text-xs font-semibold text-ink transition-colors whitespace-nowrap"
              >
                <span>Mở {selectedPreset.fileName}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {SITEMAP_DOMAIN_PRESETS.map((preset) => {
                const active = preset.id === selectedPreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-accent bg-accent/10 text-ink font-semibold'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:border-ink/30'
                    }`}
                  >
                    <div className="text-xs truncate">{preset.label}</div>
                    <div className="font-mono text-[11px] opacity-80 truncate">
                      /{preset.fileName}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-paper font-mono text-xs text-ink truncate">
                {gscSubmitUrl}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyGscUrl}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedGscUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-sage" />
                      <span>Đã sao chép link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Chép link nộp GSC</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyXml}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedXml ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-sage" />
                      <span>Đã sao chép XML</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Chép mã XML</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadXml}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải sitemap.xml</span>
                </button>
              </div>
            </div>
          </section>

          {/* Filter & Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 mb-8">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc nhanh tên trang, tên game hoặc đường dẫn (/...)..."
                aria-label="Lọc danh sách sitemap"
                className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-hairline bg-surface text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/35"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa lọc"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyAllUrls}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedUrls ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-sage" />
                    <span>Đã sao chép {totalVisibleEntries} URL</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép danh sách URL</span>
                  </>
                )}
              </button>

              <a
                href={sitemapXmlHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity whitespace-nowrap"
              >
                <span>Mở sitemap.xml</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {totalVisibleEntries === 0 ? (
            <div className="p-8 rounded-2xl border border-hairline bg-surface text-center space-y-3">
              <p className="text-sm text-ink-muted">
                Không tìm thấy đường dẫn nào khớp với &ldquo;{trimmedQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-4 py-2 rounded-lg bg-ink text-paper text-xs font-semibold cursor-pointer"
              >
                Hiện lại toàn bộ sitemap
              </button>
            </div>
          ) : (
            <div className="divide-y divide-hairline border-t border-hairline">
              {/* Section 01: Main App Pages */}
              {filteredAppRoutes.length > 0 && (
                <section id="trang-chinh" className="py-8 scroll-mt-24">
                  <div className="flex items-baseline justify-between gap-3 mb-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums shrink-0">
                        01.
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                        Trang chính &amp; Tính năng
                      </h2>
                    </div>
                    <span className="text-xs text-ink-muted font-mono tabular-nums">
                      {filteredAppRoutes.length} mục
                    </span>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredAppRoutes.map((route) => (
                      <li key={route.id}>
                        <a
                          href={buildAppUrl(route.path, baseUrl)}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                              e.preventDefault();
                              onNavigateAppPage(route.id);
                            }
                          }}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-hairline bg-surface hover:border-accent/50 hover:text-accent transition-colors group"
                        >
                          <span className="text-sm font-medium text-ink group-hover:text-accent truncate">
                            {route.label}
                          </span>
                          <code className="font-mono text-xs text-ink-muted shrink-0">
                            {route.path}
                          </code>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Section 02: Info & Policy Pages */}
              {filteredSiteRoutes.length > 0 && (
                <section id="tai-lieu-chinh-sach" className="py-8 scroll-mt-24">
                  <div className="flex items-baseline justify-between gap-3 mb-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums shrink-0">
                        02.
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                        Tài liệu, Chính sách &amp; Thông tin
                      </h2>
                    </div>
                    <span className="text-xs text-ink-muted font-mono tabular-nums">
                      {filteredSiteRoutes.length} mục
                    </span>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredSiteRoutes.map((route) => (
                      <li key={route.id}>
                        <a
                          href={buildAppUrl(route.path, baseUrl)}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                              e.preventDefault();
                              onNavigatePage(route.id);
                            }
                          }}
                          aria-current={route.id === 'sitemap' ? 'page' : undefined}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-hairline bg-surface hover:border-accent/50 hover:text-accent transition-colors group"
                        >
                          <span className="text-sm font-medium text-ink group-hover:text-accent truncate">
                            {route.label}
                          </span>
                          <code className="font-mono text-xs text-ink-muted shrink-0">
                            {route.path}
                          </code>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Section 03: Categorized Game Directory */}
              {categoryGroups.length > 0 && (
                <section id="danh-muc-tro-choi" className="py-8 scroll-mt-24">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-accent tabular-nums shrink-0">
                        03.
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                        Danh sách trò chơi theo thể loại
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-ink-muted font-mono tabular-nums">
                        {filteredGamesCount} trò
                      </span>
                      {!trimmedQuery && (
                        <button
                          type="button"
                          onClick={handleToggleAllCategories}
                          className="px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:border-accent/50 hover:text-accent text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {categoryGroups.map((group) => {
                      const isOpen =
                        Boolean(trimmedQuery) || expandedCategories.has(group.category);
                      return (
                        <div
                          key={group.category}
                          id={`sitemap-cat-${group.category}`}
                          className="rounded-xl border border-hairline bg-surface overflow-hidden scroll-mt-24"
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => toggleCategory(group.category)}
                            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-paper transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-display font-bold text-base text-ink">
                                {group.label}
                              </span>
                              <span className="font-mono text-xs text-ink-muted tabular-nums">
                                ({group.games.length} trò)
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-150 ${
                                isOpen ? 'rotate-180 text-accent' : ''
                              }`}
                            />
                          </button>

                          {isOpen && (
                            <ul className="border-t border-hairline divide-y divide-hairline sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-hairline">
                              {group.games.map((game) => (
                                <li key={game.id} className="bg-surface">
                                  <a
                                    href={buildAppUrl(`/${game.id}`, baseUrl)}
                                    onClick={(e) => {
                                      if (
                                        !e.metaKey &&
                                        !e.ctrlKey &&
                                        !e.shiftKey &&
                                        !e.altKey &&
                                        e.button === 0
                                      ) {
                                        e.preventDefault();
                                        onSelectGame(game.id);
                                      }
                                    }}
                                    className="flex items-center justify-between gap-2 px-3.5 py-2 hover:bg-paper transition-colors group"
                                  >
                                    <span className="text-sm text-ink group-hover:text-accent truncate">
                                      {game.title}
                                    </span>
                                    <code className="font-mono text-[11px] text-ink-muted shrink-0">
                                      /{game.id}
                                    </code>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* Right Margin Navigation */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-8">
          <div className="p-6 rounded-2xl border border-hairline bg-surface">
            <h2 className="font-display text-sm font-bold text-ink mb-3">Mục lục trang này</h2>
            <nav aria-label="Mục lục sitemap" className="space-y-2.5 text-sm">
              <a
                href="#trang-chinh"
                className="flex items-baseline gap-2.5 text-ink-muted hover:text-ink transition-colors"
              >
                <span className="font-mono text-xs text-accent tabular-nums shrink-0">01</span>
                <span>Trang chính &amp; Tính năng</span>
              </a>
              <a
                href="#tai-lieu-chinh-sach"
                className="flex items-baseline gap-2.5 text-ink-muted hover:text-ink transition-colors"
              >
                <span className="font-mono text-xs text-accent tabular-nums shrink-0">02</span>
                <span>Tài liệu &amp; Chính sách</span>
              </a>
              <a
                href="#danh-muc-tro-choi"
                className="flex items-baseline gap-2.5 text-ink-muted hover:text-ink transition-colors"
              >
                <span className="font-mono text-xs text-accent tabular-nums shrink-0">03</span>
                <span>Kho {stats.totalGames} trò chơi</span>
              </a>
            </nav>

            {categoryGroups.length > 0 && (
              <div className="mt-4 pt-4 border-t border-hairline space-y-1.5">
                <p className="text-xs font-medium text-ink-muted mb-2">Nhảy nhanh thể loại</p>
                {categoryGroups.map((group) => (
                  <a
                    key={group.category}
                    href={`#sitemap-cat-${group.category}`}
                    onClick={() => {
                      setExpandedCategories((prev) => {
                        const next = new Set(prev);
                        next.add(group.category);
                        return next;
                      });
                    }}
                    className="flex items-center justify-between text-xs text-ink-muted hover:text-accent py-1 transition-colors"
                  >
                    <span>{group.label}</span>
                    <span className="font-mono tabular-nums">{group.games.length}</span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl border border-hairline bg-surface">
            <h2 className="font-display text-sm font-bold text-ink mb-3">Tài liệu &amp; Thông tin</h2>
            <nav aria-label="Danh mục trang thông tin" className="space-y-1.5 text-sm">
              {SITE_ROUTES.map((route) => {
                const active = route.id === 'sitemap';
                return (
                  <a
                    key={route.id}
                    href={buildAppUrl(route.path, baseUrl)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePage(route.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`block px-3 py-2 rounded-lg transition-colors ${
                      active
                        ? 'bg-surface-muted font-semibold text-ink'
                        : 'text-ink-muted hover:text-ink hover:bg-paper'
                    }`}
                  >
                    {route.label}
                  </a>
                );
              })}
            </nav>
            <div className="mt-5 pt-4 border-t border-hairline">
              <button
                type="button"
                onClick={onBackHome}
                className="w-full px-4 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
              >
                Khám phá {stats.totalGames} trò chơi
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
