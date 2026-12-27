import {
  ChevronRight,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  Settings,
  Shuffle,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {GameMeta} from '../types';
import {buildAppUrl, getAppRouteConfig, SITE_ROUTES, type AppPageId, type SitePageId} from '../utils/siteRoutes';

interface MobileBottomNavProps {
  baseUrl: string;
  activeAppPage: AppPageId;
  hasSecondaryRouteActive: boolean;
  favoritesCount: number;
  classroomCount: number;
  gamesCount: number;
  onNavigateAppPage: (page: AppPageId) => void;
  onNavigateSitePage: (page: SitePageId) => void;
  onPickRandom: () => void;
  onOpenSettings: (tab?: 'ui' | 'data') => void;
  games?: readonly GameMeta[];
}

export function MobileBottomNav({
  baseUrl,
  activeAppPage,
  hasSecondaryRouteActive,
  favoritesCount,
  classroomCount,
  gamesCount,
  onNavigateAppPage,
  onNavigateSitePage,
  onPickRandom,
  onOpenSettings,
}: MobileBottomNavProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const primaryTabs: Array<{
    id: AppPageId;
    label: string;
    icon: typeof Home;
  }> = [
    {id: 'home', label: 'Trang chủ', icon: Home},
    {id: 'classroom', label: 'Lớp học', icon: GraduationCap},
    {id: 'tournament', label: 'Giải đấu', icon: Trophy},
    {id: 'tools', label: 'Tools', icon: Wrench},
  ];

  const isMoreHighlighted = !hasSecondaryRouteActive && activeAppPage === 'favorites';

  return (
    <>
      {/* Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Điều hướng chính trên điện thoại"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-hairline pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = !hasSecondaryRouteActive && activeAppPage === tab.id;
            return (
              <a
                key={tab.id}
                href={buildAppUrl(getAppRouteConfig(tab.id).path, baseUrl)}
                onClick={(e) => {
                  e.preventDefault();
                  setSheetOpen(false);
                  onNavigateAppPage(tab.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[48px] px-1 rounded-xl transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 w-6 h-0.5 rounded-full bg-accent"
                  />
                )}
                <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.4 : 1.9} />
                <span
                  className={`text-[11px] tracking-tight mt-1 whitespace-nowrap truncate max-w-full ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {tab.label}
                </span>
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => setSheetOpen((v) => !v)}
            aria-expanded={sheetOpen}
            aria-label="Mở menu mục khác và tiện ích"
            className={`relative flex flex-col items-center justify-center min-h-[48px] px-1 rounded-xl transition-colors cursor-pointer ${
              sheetOpen || isMoreHighlighted
                ? 'text-accent'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {isMoreHighlighted && !sheetOpen && (
              <span
                aria-hidden="true"
                className="absolute top-1 w-6 h-0.5 rounded-full bg-accent"
              />
            )}
            <LayoutGrid
              className="w-5 h-5 shrink-0"
              strokeWidth={sheetOpen || isMoreHighlighted ? 2.4 : 1.9}
            />
            <span
              className={`text-[11px] tracking-tight mt-1 whitespace-nowrap ${
                sheetOpen || isMoreHighlighted ? 'font-bold' : 'font-medium'
              }`}
            >
              Thêm
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet Drawer ("Thêm") */}
      {sheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu danh mục và tiện ích"
            className="w-full rounded-t-3xl border-t border-hairline bg-surface text-ink shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
          >
            <div className="pt-2.5 pb-1 shrink-0">
              <div
                aria-hidden="true"
                className="w-10 h-1.5 rounded-full bg-ink-muted/25 mx-auto"
              />
            </div>

            <div className="px-5 py-2.5 flex items-center justify-between border-b border-hairline shrink-0">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  Khám phá thêm
                </h2>
                <p className="text-xs text-ink-muted tabular-nums">
                  {gamesCount.toLocaleString('vi-VN')} trò chơi & công cụ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Đóng menu"
                className="min-w-[44px] min-h-[44px] rounded-xl border border-hairline bg-paper text-ink-muted hover:text-ink flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
              {/* Interactive Tap List Rows */}
              <div className="divide-y divide-hairline rounded-2xl border border-hairline bg-paper overflow-hidden">
                <a
                  href={buildAppUrl('/tools', baseUrl)}
                  onClick={(e) => {
                    e.preventDefault();
                    setSheetOpen(false);
                    onNavigateAppPage('tools');
                  }}
                  className="flex items-center gap-3.5 px-4 min-h-[60px] hover:bg-surface-muted/70 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5 text-accent" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Tools Vô Tri</p>
                    <p className="text-xs text-ink-muted">
                      Đổi định dạng tệp, chấm màu & xóa nền trên máy
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                </a>

                <a
                  href={buildAppUrl('/cho-lop-hoc', baseUrl)}
                  onClick={(e) => {
                    e.preventDefault();
                    setSheetOpen(false);
                    onNavigateAppPage('classroom');
                  }}
                  className="flex items-center gap-3.5 px-4 min-h-[60px] hover:bg-surface-muted/70 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-accent" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Cho lớp học</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {classroomCount} công cụ giảng dạy & gọi tên
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                </a>

                <a
                  href={buildAppUrl('/yeu-thich', baseUrl)}
                  onClick={(e) => {
                    e.preventDefault();
                    setSheetOpen(false);
                    onNavigateAppPage('favorites');
                  }}
                  className="flex items-center gap-3.5 px-4 min-h-[60px] hover:bg-surface-muted/70 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Heart
                      className={`w-5 h-5 text-accent ${
                        favoritesCount > 0 ? 'fill-current' : ''
                      }`}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Trò chơi yêu thích</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {favoritesCount} trò đã lưu trên máy
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                </a>

                <a
                  href={buildAppUrl('/giai-dau', baseUrl)}
                  onClick={(e) => {
                    e.preventDefault();
                    setSheetOpen(false);
                    onNavigateAppPage('tournament');
                  }}
                  className="flex items-center gap-3.5 px-4 min-h-[60px] hover:bg-surface-muted/70 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5 text-accent" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">Giải đấu 2–4 người</p>
                    <p className="text-xs text-ink-muted">
                      Đua nhiều vòng tích điểm cùng bạn bè
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
                </a>
              </div>

              {/* Quick Thumb Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onPickRandom();
                  }}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Shuffle className="w-4 h-4 shrink-0" />
                  <span>Chơi ngẫu nhiên</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onOpenSettings('ui');
                  }}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-hairline bg-paper hover:bg-surface-muted text-ink text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Settings className="w-4 h-4 text-accent shrink-0" />
                  <span>Cài đặt</span>
                </button>
              </div>

              {/* Quiet Info Links */}
              <div className="pt-2 border-t border-hairline">
                <p className="text-xs font-semibold text-ink-muted mb-2.5">
                  Thông tin & Chính sách
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-muted">
                  {SITE_ROUTES.map((route) => (
                    <a
                      key={route.id}
                      href={buildAppUrl(route.path, baseUrl)}
                      onClick={(e) => {
                        e.preventDefault();
                        setSheetOpen(false);
                        onNavigateSitePage(route.id);
                      }}
                      className="py-1.5 hover:text-ink underline underline-offset-4"
                    >
                      {route.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
