import {useEffect, useMemo, useState} from 'react';
import {ArrowLeft, Check, ChevronDown, Copy, ExternalLink, Mail} from 'lucide-react';
import {DMCA_CONTACT_EMAIL, getSitePageDefinition, type CatalogSummaryStats} from '../data/sitePages';
import {buildAppUrl, SITE_ROUTES, type SitePageId} from '../utils/siteRoutes';

interface SiteInfoPageProps {
  pageId: SitePageId;
  stats: CatalogSummaryStats;
  baseUrl?: string;
  onNavigatePage: (pageId: SitePageId) => void;
  onBackHome: () => void;
}

export function SiteInfoPage({
  pageId,
  stats,
  baseUrl = '/',
  onNavigatePage,
  onBackHome,
}: SiteInfoPageProps) {
  const page = useMemo(
    () => getSitePageDefinition(pageId, stats),
    [pageId, stats.totalGames, stats.localGames, stats.externalGames],
  );
  const [copiedDmca, setCopiedDmca] = useState(false);

  const allFaqIds = useMemo(
    () => page.sections.flatMap((section) => (section.faqs ?? []).map((item) => item.id)),
    [page],
  );
  const defaultOpenFaqIds = useMemo(() => {
    return page.sections
      .map((section) => section.faqs?.[0]?.id)
      .filter((id): id is string => Boolean(id));
  }, [page]);
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(() => new Set(defaultOpenFaqIds));

  useEffect(() => {
    setCopiedDmca(false);
    setOpenFaqIds(new Set(defaultOpenFaqIds));
    // Only reset accordion expansion when switching pageId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  const toggleFaq = (faqId: string) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(faqId)) {
        next.delete(faqId);
      } else {
        next.add(faqId);
      }
      return next;
    });
  };

  const allFaqsExpanded = allFaqIds.length > 0 && allFaqIds.every((id) => openFaqIds.has(id));

  const handleToggleAllFaqs = () => {
    if (allFaqsExpanded) {
      setOpenFaqIds(new Set());
    } else {
      setOpenFaqIds(new Set(allFaqIds));
    }
  };

  const handleCopyDmca = async () => {
    if (!page.dmcaTemplate) return;
    try {
      await navigator.clipboard.writeText(page.dmcaTemplate);
      setCopiedDmca(true);
      window.setTimeout(() => setCopiedDmca(false), 2400);
    } catch {
      setCopiedDmca(false);
    }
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
          <span className="text-ink font-medium">{page.title}</span>
        </nav>
      </div>

      {/* Mobile & tablet switcher across all info pages */}
      <div className="lg:hidden flex items-center gap-1 p-1 bg-surface-muted rounded-lg w-fit max-w-full overflow-x-auto mb-8">
        {SITE_ROUTES.map((route) => {
          const active = route.id === pageId;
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
                active
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {route.label}
            </a>
          );
        })}
      </div>

      {/* Asymmetric Reading Canvas (70% prose / 30% sticky index) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <article className="lg:col-span-8 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted mb-3">
            <span>{page.kicker}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Cập nhật {page.updatedAt}</span>
          </div>

          <h1 className="font-display font-bold text-ink tracking-tight leading-[1.12] text-[clamp(2rem,3.6vw,3rem)] text-balance mb-5">
            {page.title}
          </h1>

          <p className="text-base sm:text-lg text-ink-muted leading-relaxed mb-8">
            {page.summary}
          </p>

          {allFaqIds.length > 0 && (
            <div className="flex items-center justify-between gap-4 pb-5 text-xs text-ink-muted">
              <span className="tabular-nums">{allFaqIds.length} câu hỏi phổ biến</span>
              <button
                type="button"
                onClick={handleToggleAllFaqs}
                className="px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:border-accent/50 hover:text-accent font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                {allFaqsExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
              </button>
            </div>
          )}

          {page.highlights && page.highlights.length > 0 && (
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-5 border-y border-hairline mb-10 text-sm">
              {page.highlights.map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-ink-muted mb-1">{item.label}</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="divide-y divide-hairline border-t border-hairline">
            {page.sections.map((section) => (
              <section key={section.id} id={section.id} className="py-8 scroll-mt-24">
                <div className="flex items-baseline gap-3 mb-3.5">
                  <span className="font-mono text-xs font-semibold text-accent tabular-nums shrink-0">
                    {section.index}.
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                    {section.heading}
                  </h2>
                </div>

                <div className="space-y-3.5 text-[15px] sm:text-base text-ink/90 leading-[1.75]">
                  {section.paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2.5 pt-1 text-ink-muted">
                      {section.bullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span aria-hidden="true" className="text-accent font-semibold mt-0.5">
                            —
                          </span>
                          <span className="text-ink/90">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {section.links && section.links.length > 0 && (
                    <ul className="space-y-2.5 pt-1">
                      {section.links.map((item) => (
                        <li key={item.url}>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-hairline bg-surface hover:border-accent/50 hover:text-accent font-mono text-sm font-medium text-ink transition-colors break-all"
                          >
                            <span>{item.label}</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  {section.faqs && section.faqs.length > 0 && (
                    <div className="divide-y divide-hairline border-y border-hairline mt-2">
                      {section.faqs.map((faq) => {
                        const isOpen = openFaqIds.has(faq.id);
                        return (
                          <div key={faq.id} className="py-1">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={`faq-panel-${faq.id}`}
                              onClick={() => toggleFaq(faq.id)}
                              className="w-full py-3.5 flex items-start justify-between gap-4 text-left text-[15px] sm:text-base font-semibold text-ink hover:text-accent transition-colors cursor-pointer"
                            >
                              <span>{faq.question}</span>
                              <ChevronDown
                                className={`w-4 h-4 shrink-0 mt-1 text-ink-muted transition-transform duration-150 ${
                                  isOpen ? 'rotate-180 text-accent' : ''
                                }`}
                              />
                            </button>
                            {isOpen && (
                              <div
                                id={`faq-panel-${faq.id}`}
                                className="pb-4 pr-6 text-[15px] text-ink-muted leading-relaxed"
                              >
                                {faq.answer}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>

          {page.dmcaTemplate && (
            <section className="mt-4 pt-8 border-t border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-lg font-bold text-ink">
                  Mẫu thông báo DMCA / Yêu cầu gỡ bỏ nội dung
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyDmca}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedDmca ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-sage" />
                        <span>Đã sao chép mẫu</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Sao chép mẫu yêu cầu DMCA</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`mailto:${DMCA_CONTACT_EMAIL}?subject=${encodeURIComponent(
                      'Yêu cầu gỡ bỏ nội dung bản quyền (DMCA) - Game Vô Tri',
                    )}&body=${encodeURIComponent(page.dmcaTemplate)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Gửi email gỡ bỏ nội dung</span>
                  </a>
                </div>
              </div>
              <pre className="p-4 sm:p-5 rounded-xl border border-hairline bg-surface text-xs sm:text-sm font-mono text-ink/90 leading-relaxed whitespace-pre-wrap break-words">
                {page.dmcaTemplate}
              </pre>
            </section>
          )}
        </article>

        {/* Right Margin Navigation */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-8">
          <div className="p-6 rounded-2xl border border-hairline bg-surface">
            <h2 className="font-display text-sm font-bold text-ink mb-3">
              Mục lục trang này
            </h2>
            <nav aria-label="Mục lục trang" className="space-y-2.5 text-sm">
              {page.sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="flex items-baseline gap-2.5 text-ink-muted hover:text-ink transition-colors"
                >
                  <span className="font-mono text-xs text-accent tabular-nums shrink-0">
                    {section.index}
                  </span>
                  <span>{section.heading}</span>
                </a>
              ))}
            </nav>
          </div>

          <div className="p-6 rounded-2xl border border-hairline bg-surface">
            <h2 className="font-display text-sm font-bold text-ink mb-3">
              Tài liệu & Thông tin
            </h2>
            <nav aria-label="Danh mục trang thông tin" className="space-y-1.5 text-sm">
              {SITE_ROUTES.map((route) => {
                const active = route.id === pageId;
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
